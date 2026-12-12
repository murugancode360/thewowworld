import random
from datetime import datetime
from typing import Dict, Any, Optional
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.models.collections import (
    ATTRACTIONS_COLLECTION,
    GLOBAL_SPOTS_COLLECTION,
    PACKAGES_COLLECTION,
    CART_ITEMS_COLLECTION,
    BOOKINGS_COLLECTION,
)
from app.schemas.cart import CartItemCreate, CartItemUpdate

TIER_PRICES = {
    "free": 0.0,
    "budget": 1499.0,
    "moderate": 3999.0,
    "luxury": 12999.0,
}


def _serialize_cart_doc(doc: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "session_id": doc["session_id"],
        "item_type": doc["item_type"],
        "reference_id": doc["reference_id"],
        "title": doc["title"],
        "unit_price": float(doc["unit_price"]),
        "quantity": int(doc["quantity"]),
        "selected_date": doc["selected_date"],
        "time_slot": doc.get("time_slot"),
        "image_url": doc.get("image_url"),
        "total_price": float(doc["total_price"]),
        "created_at": doc.get("created_at"),
    }


async def resolve_catalog_item(
    db: AsyncIOMotorDatabase,
    reference_id: str,
    item_type: str,
    fallback_title: Optional[str],
    fallback_price: Optional[float],
) -> Dict[str, Any]:
    """Resolve canonical title and price from MongoDB catalogs."""
    clean_ref = reference_id.strip().lower()

    pkg = await db[PACKAGES_COLLECTION].find_one({"id": clean_ref}, {"_id": 0})
    if pkg:
        return {
            "reference_id": pkg["id"],
            "title": pkg["title"],
            "item_type": "package",
            "unit_price": float(pkg.get("pricePerPerson", 49999.0)),
        }

    attr = await db[ATTRACTIONS_COLLECTION].find_one({"id": clean_ref}, {"_id": 0})
    if attr:
        tier = (attr.get("priceLevel") or "moderate").lower()
        price = fallback_price if fallback_price and fallback_price > 0 else TIER_PRICES.get(tier, 3999.0)
        return {
            "reference_id": attr["id"],
            "title": attr["title"],
            "item_type": "attraction",
            "unit_price": float(price),
        }

    spot = await db[GLOBAL_SPOTS_COLLECTION].find_one({"id": clean_ref}, {"_id": 0})
    if spot:
        price = fallback_price if fallback_price and fallback_price > 0 else 2999.0
        return {
            "reference_id": spot["id"],
            "title": spot["name"],
            "item_type": "attraction",
            "unit_price": float(price),
        }

    default_price = 49999.0 if item_type == "package" else 3999.0
    return {
        "reference_id": reference_id,
        "title": fallback_title or reference_id,
        "item_type": item_type,
        "unit_price": float(fallback_price if fallback_price and fallback_price > 0 else default_price),
    }


async def get_cart_summary(db: AsyncIOMotorDatabase, session_id: str) -> Dict[str, Any]:
    cursor = db[CART_ITEMS_COLLECTION].find({"session_id": session_id})
    docs = await cursor.to_list(length=100)
    items = [_serialize_cart_doc(d) for d in docs]
    return {
        "session_id": session_id,
        "items_count": len(items),
        "total_travelers": sum(i["quantity"] for i in items),
        "subtotal": sum(i["total_price"] for i in items),
        "taxes_included": True,
        "items": items,
    }


async def add_cart_item(db: AsyncIOMotorDatabase, payload: CartItemCreate) -> Dict[str, Any]:
    resolved = await resolve_catalog_item(
        db,
        payload.reference_id,
        payload.item_type,
        payload.title,
        payload.unit_price,
    )

    existing = await db[CART_ITEMS_COLLECTION].find_one({
        "session_id": payload.session_id,
        "reference_id": resolved["reference_id"],
        "selected_date": payload.selected_date,
    })

    if existing:
        new_qty = int(existing["quantity"]) + payload.quantity
        new_total = float(resolved["unit_price"]) * new_qty
        await db[CART_ITEMS_COLLECTION].update_one(
            {"_id": existing["_id"]},
            {"$set": {
                "quantity": new_qty,
                "unit_price": resolved["unit_price"],
                "total_price": new_total,
                "updated_at": datetime.utcnow().isoformat(),
            }},
        )
        updated = await db[CART_ITEMS_COLLECTION].find_one({"_id": existing["_id"]})
        return _serialize_cart_doc(updated)

    now = datetime.utcnow().isoformat()
    doc = {
        "session_id": payload.session_id,
        "item_type": resolved["item_type"],
        "reference_id": resolved["reference_id"],
        "title": resolved["title"],
        "unit_price": resolved["unit_price"],
        "quantity": payload.quantity,
        "selected_date": payload.selected_date,
        "time_slot": payload.time_slot,
        "image_url": payload.image_url,
        "total_price": float(resolved["unit_price"]) * payload.quantity,
        "created_at": now,
        "updated_at": now,
    }
    res = await db[CART_ITEMS_COLLECTION].insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_cart_doc(doc)


async def update_cart_item(db: AsyncIOMotorDatabase, payload: CartItemUpdate) -> Optional[Dict[str, Any]]:
    if not ObjectId.is_valid(payload.cart_item_id):
        return None
    oid = ObjectId(payload.cart_item_id)
    existing = await db[CART_ITEMS_COLLECTION].find_one({"_id": oid})
    if not existing:
        return None

    if payload.quantity is not None and payload.quantity <= 0:
        await db[CART_ITEMS_COLLECTION].delete_one({"_id": oid})
        return {"deleted": True, "id": payload.cart_item_id}

    updates: Dict[str, Any] = {"updated_at": datetime.utcnow().isoformat()}
    new_qty = payload.quantity if payload.quantity is not None else existing["quantity"]
    if payload.quantity is not None:
        updates["quantity"] = new_qty
        updates["total_price"] = float(existing["unit_price"]) * int(new_qty)
    if payload.selected_date:
        updates["selected_date"] = payload.selected_date
    if payload.time_slot is not None:
        updates["time_slot"] = payload.time_slot

    await db[CART_ITEMS_COLLECTION].update_one({"_id": oid}, {"$set": updates})
    updated = await db[CART_ITEMS_COLLECTION].find_one({"_id": oid})
    return _serialize_cart_doc(updated)


async def remove_cart_item(db: AsyncIOMotorDatabase, cart_item_id: str) -> bool:
    if not ObjectId.is_valid(cart_item_id):
        return False
    res = await db[CART_ITEMS_COLLECTION].delete_one({"_id": ObjectId(cart_item_id)})
    return res.deleted_count > 0


async def clear_session_cart(db: AsyncIOMotorDatabase, session_id: str) -> int:
    res = await db[CART_ITEMS_COLLECTION].delete_many({"session_id": session_id})
    return res.deleted_count


async def checkout_session_cart(
    db: AsyncIOMotorDatabase,
    session_id: str,
    customer_name: str,
    customer_email: str,
    customer_phone: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    docs = await db[CART_ITEMS_COLLECTION].find({"session_id": session_id}).to_list(length=100)
    if not docs:
        return None

    items = [_serialize_cart_doc(d) for d in docs]
    total_amount = sum(i["total_price"] for i in items)
    booking_ref = f"WOW-{random.randint(10000, 99999)}"
    now = datetime.utcnow().isoformat()

    booking_doc = {
        "booking_reference": booking_ref,
        "session_id": session_id,
        "total_amount": total_amount,
        "status": "confirmed",
        "customer_name": customer_name,
        "customer_email": customer_email,
        "customer_phone": customer_phone,
        "items": items,
        "created_at": now,
    }
    await db[BOOKINGS_COLLECTION].insert_one(booking_doc)
    await db[CART_ITEMS_COLLECTION].delete_many({"session_id": session_id})
    booking_doc.pop("_id", None)
    return booking_doc
