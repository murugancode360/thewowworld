import json
import random
from datetime import datetime
from typing import Optional, Dict, Any, List
from langchain_core.tools import tool
from app.db.mongodb import get_sync_db
from app.models.collections import (
    ATTRACTIONS_COLLECTION,
    GLOBAL_SPOTS_COLLECTION,
    PACKAGES_COLLECTION,
    CART_ITEMS_COLLECTION,
    BOOKINGS_COLLECTION,
)

CURRENT_SESSION_ID = "default_user"

TIER_PRICES = {
    "free": 0.0,
    "budget": 1499.0,
    "moderate": 3999.0,
    "luxury": 12999.0,
}

# In-memory cache for static MongoDB catalogs (avoids network roundtrips on every tool call)
_CATALOG_CACHE: Dict[str, List[Dict[str, Any]]] = {}


def _get_catalog(collection_name: str) -> List[Dict[str, Any]]:
    if collection_name not in _CATALOG_CACHE:
        db = get_sync_db()
        _CATALOG_CACHE[collection_name] = list(db[collection_name].find({}, {"_id": 0}))
    return _CATALOG_CACHE[collection_name]


@tool
def get_attraction_categories() -> str:
    """List all Dubai attraction categories."""
    items = _get_catalog(ATTRACTIONS_COLLECTION)
    cats = sorted(list({x.get("category") for x in items if x.get("category")}))
    return json.dumps(cats)


@tool
def filter_attractions(
    category: Optional[str] = None,
    price_level: Optional[str] = None,
    query: Optional[str] = None,
    min_rating: Optional[float] = None,
    limit: int = 5,
) -> str:
    """Search Dubai attractions by category, price_level, min_rating, or keyword."""
    results = _get_catalog(ATTRACTIONS_COLLECTION)
    if category and category.lower() != "all":
        c = category.lower()
        results = [x for x in results if str(x.get("category", "")).lower() == c]
    if price_level and price_level.lower() != "all":
        p = price_level.lower()
        results = [x for x in results if str(x.get("priceLevel", "")).lower() == p]
    if min_rating is not None:
        results = [x for x in results if float(x.get("rating", 0)) >= min_rating]
    if query:
        q = query.lower().strip()
        results = [
            x for x in results
            if q in str(x.get("title", "")).lower()
            or q in str(x.get("highlight", "")).lower()
            or q in str(x.get("category", "")).lower()
            or q in str(x.get("location", "")).lower()
        ]
    compact = [
        {
            "id": x.get("id"),
            "title": x.get("title"),
            "category": x.get("category"),
            "priceLevel": x.get("priceLevel"),
            "rating": x.get("rating"),
            "duration": x.get("duration"),
        }
        for x in results[:limit]
    ]
    return json.dumps(compact)


@tool
def filter_global_spots(
    region: Optional[str] = None,
    vibe: Optional[str] = None,
    query: Optional[str] = None,
    limit: int = 6,
) -> str:
    """Search worldwide tourism destinations by region, vibe, or keyword."""
    results = _get_catalog(GLOBAL_SPOTS_COLLECTION)
    if region and region.lower() != "all":
        r = region.lower()
        results = [x for x in results if str(x.get("region", "")).lower() == r]
    if vibe and vibe.lower() != "all":
        v = vibe.lower()
        results = [x for x in results if str(x.get("vibe", "")).lower() == v]
    if query:
        q = query.lower().strip()
        results = [
            x for x in results
            if q in str(x.get("name", "")).lower()
            or q in str(x.get("city", "")).lower()
            or q in str(x.get("country", "")).lower()
        ]
    compact = [
        {
            "id": x.get("id"),
            "name": x.get("name"),
            "city": x.get("city"),
            "country": x.get("country"),
            "vibe": x.get("vibe"),
            "rating": x.get("rating"),
        }
        for x in results[:limit]
    ]
    return json.dumps(compact)


@tool
def get_attraction_details(attraction_id: str) -> str:
    """Fetch details for any Dubai attraction, global hotspot, or package."""
    target = attraction_id.lower().strip()

    for x in _get_catalog(ATTRACTIONS_COLLECTION):
        if str(x.get("id", "")).lower() == target or target in str(x.get("title", "")).lower():
            return json.dumps({
                "id": x.get("id"),
                "title": x.get("title"),
                "category": x.get("category"),
                "priceLevel": x.get("priceLevel"),
                "rating": x.get("rating"),
                "duration": x.get("duration"),
                "bestTime": x.get("bestTime"),
                "highlight": x.get("highlight"),
                "description": x.get("description"),
            })

    for s in _get_catalog(GLOBAL_SPOTS_COLLECTION):
        if str(s.get("id", "")).lower() == target or target in str(s.get("name", "")).lower():
            return json.dumps(s)

    for p in _get_catalog(PACKAGES_COLLECTION):
        if str(p.get("id", "")).lower() == target or target in str(p.get("title", "")).lower():
            return json.dumps({
                "id": p.get("id"),
                "title": p.get("title"),
                "location": p.get("location"),
                "duration": p.get("duration"),
                "pricePerPerson": p.get("pricePerPerson"),
                "rating": p.get("rating"),
                "coverImage": p.get("coverImage"),
                "highlights": p.get("highlights", [])[:4],
            })

    return json.dumps({"error": f"'{attraction_id}' not found."})


@tool
def get_all_packages() -> str:
    """List all curated vacation tour packages."""
    pkgs = _get_catalog(PACKAGES_COLLECTION)
    compact = [
        {
            "id": p.get("id"),
            "title": p.get("title"),
            "duration": p.get("duration"),
            "location": p.get("location"),
            "pricePerPerson": p.get("pricePerPerson"),
            "rating": p.get("rating"),
            "coverImage": p.get("coverImage"),
        }
        for p in pkgs
    ]
    return json.dumps(compact)


@tool
def get_package_details(package_id: str) -> str:
    """Get itinerary, inclusions, and pricing for a tour package."""
    target = package_id.strip().lower()
    for p in _get_catalog(PACKAGES_COLLECTION):
        if str(p.get("id", "")).lower() == target or target in str(p.get("title", "")).lower():
            return json.dumps({
                "id": p.get("id"),
                "title": p.get("title"),
                "subtitle": p.get("subtitle"),
                "location": p.get("location"),
                "duration": p.get("duration"),
                "pricePerPerson": p.get("pricePerPerson"),
                "rating": p.get("rating"),
                "coverImage": p.get("coverImage"),
                "highlights": p.get("highlights", [])[:4],
                "itinerary": [
                    f"Day {d.get('day', i+1)}: {d.get('title', '')}"
                    for i, d in enumerate(p.get("itinerary", []))
                ],
                "inclusions": p.get("inclusions", [])[:5],
            })
    return json.dumps({"error": f"Package '{package_id}' not found."})


def _match_catalog_item(reference_id: str, title: Optional[str], item_type: str):
    ref = reference_id.strip().lower()
    t = (title or "").strip().lower()

    for p in _get_catalog(PACKAGES_COLLECTION):
        pid = str(p.get("id", "")).lower()
        ptitle = str(p.get("title", "")).lower()
        if pid == ref or (ref and ref in pid) or (t and t in ptitle) or (ref and ref in ptitle):
            return pid, p["title"], "package", float(p.get("pricePerPerson", 49999.0))

    for a in _get_catalog(ATTRACTIONS_COLLECTION):
        aid = str(a.get("id", "")).lower()
        atitle = str(a.get("title", "")).lower()
        if aid == ref or (ref and (ref in aid or ref in atitle)) or (t and t in atitle):
            price = TIER_PRICES.get(str(a.get("priceLevel") or "moderate").lower(), 3999.0)
            return aid, a["title"], "attraction", price

    # Fuzzy word match on attractions/packages if user had a slight typo
    ref_words = [w for w in ref.replace("-", " ").split() if len(w) > 3]
    if ref_words:
        for a in _get_catalog(ATTRACTIONS_COLLECTION):
            atitle = str(a.get("title", "")).lower()
            if all(w in atitle for w in ref_words[:2]):
                price = TIER_PRICES.get(str(a.get("priceLevel") or "moderate").lower(), 3999.0)
                return str(a.get("id")).lower(), a["title"], "attraction", price

    for s in _get_catalog(GLOBAL_SPOTS_COLLECTION):
        sid = str(s.get("id", "")).lower()
        sname = str(s.get("name", "")).lower()
        if sid == ref or (ref and (ref in sid or ref in sname)) or (t and t in sname):
            return sid, s["name"], "attraction", 2999.0

    return ref, (title or reference_id), item_type, (49999.0 if item_type == "package" else 3999.0)


@tool
def manage_cart(
    action: str,
    reference_id: Optional[str] = None,
    item_type: str = "attraction",
    title: Optional[str] = None,
    quantity: int = 1,
    selected_date: str = "2026-12-20",
    session_id: str = "default_user",
) -> str:
    """Add, update, remove, or clear items in the MongoDB shopping cart."""
    target_session = session_id if session_id and session_id != "default_user" else CURRENT_SESSION_ID
    db = get_sync_db()

    if action == "clear":
        res = db[CART_ITEMS_COLLECTION].delete_many({"session_id": target_session})
        return json.dumps({"status": "cleared", "deleted_count": res.deleted_count})

    if action == "add" and (reference_id or title):
        ref, resolved_title, resolved_type, unit_price = _match_catalog_item(
            reference_id or title or "", title, item_type
        )
        qty = max(1, int(quantity))
        existing = db[CART_ITEMS_COLLECTION].find_one({
            "session_id": target_session,
            "reference_id": ref,
            "selected_date": selected_date,
        })
        if existing:
            new_qty = int(existing["quantity"]) + qty
            new_total = unit_price * new_qty
            db[CART_ITEMS_COLLECTION].update_one(
                {"_id": existing["_id"]},
                {"$set": {"quantity": new_qty, "unit_price": unit_price, "total_price": new_total}},
            )
            return json.dumps({
                "status": "updated_existing",
                "title": resolved_title,
                "travelers": new_qty,
                "unit_price": f"₹{unit_price:,.0f}",
                "total_price": f"₹{new_total:,.0f}",
            })

        now = datetime.utcnow().isoformat()
        total = unit_price * qty
        db[CART_ITEMS_COLLECTION].insert_one({
            "session_id": target_session,
            "item_type": resolved_type,
            "reference_id": ref,
            "title": resolved_title,
            "unit_price": unit_price,
            "quantity": qty,
            "selected_date": selected_date,
            "total_price": total,
            "created_at": now,
            "updated_at": now,
        })
        return json.dumps({
            "status": "added",
            "title": resolved_title,
            "travelers": qty,
            "date": selected_date,
            "unit_price": f"₹{unit_price:,.0f}",
            "total_price": f"₹{total:,.0f}",
        })

    if action == "update" and reference_id:
        ref = reference_id.strip().lower()
        existing = db[CART_ITEMS_COLLECTION].find_one({"session_id": target_session, "reference_id": ref})
        if not existing:
            return json.dumps({"error": f"Cart item '{reference_id}' not found."})
        qty = max(1, int(quantity))
        new_total = float(existing["unit_price"]) * qty
        db[CART_ITEMS_COLLECTION].update_one(
            {"_id": existing["_id"]},
            {"$set": {"quantity": qty, "total_price": new_total, "updated_at": datetime.utcnow().isoformat()}},
        )
        return json.dumps({
            "status": "updated",
            "title": existing["title"],
            "travelers": qty,
            "total_price": f"₹{new_total:,.0f}",
        })

    if action == "remove" and reference_id:
        res = db[CART_ITEMS_COLLECTION].delete_one({"session_id": target_session, "reference_id": reference_id.strip().lower()})
        return json.dumps({"status": "removed", "deleted_count": res.deleted_count})

    return json.dumps({"error": f"Unsupported action: {action}"})


@tool
def view_cart(session_id: str = "default_user") -> str:
    """View active cart items and subtotal from MongoDB."""
    target_session = session_id if session_id and session_id != "default_user" else CURRENT_SESSION_ID
    db = get_sync_db()
    items = list(db[CART_ITEMS_COLLECTION].find({"session_id": target_session}, {"_id": 0}))
    subtotal = sum(float(i["total_price"]) for i in items)
    return json.dumps({
        "items_count": len(items),
        "subtotal": f"₹{subtotal:,.0f}",
        "items": [
            {"title": i.get("title"), "quantity": i.get("quantity"), "date": i.get("selected_date"), "total_price": i.get("total_price")}
            for i in items
        ],
    })


@tool
def checkout_cart(
    customer_name: str,
    customer_email: str,
    customer_phone: Optional[str] = None,
    session_id: str = "default_user",
) -> str:
    """Finalize the MongoDB cart and create a confirmed booking."""
    target_session = session_id if session_id and session_id != "default_user" else CURRENT_SESSION_ID
    db = get_sync_db()
    items = list(db[CART_ITEMS_COLLECTION].find({"session_id": target_session}, {"_id": 0}))
    if not items:
        return json.dumps({"error": "Cart is empty."})

    total = sum(float(i["total_price"]) for i in items)
    ref_code = f"WOW-{random.randint(10000, 99999)}"
    db[BOOKINGS_COLLECTION].insert_one({
        "booking_reference": ref_code,
        "session_id": target_session,
        "total_amount": total,
        "status": "confirmed",
        "customer_name": customer_name,
        "customer_email": customer_email,
        "customer_phone": customer_phone,
        "items": items,
        "created_at": datetime.utcnow().isoformat(),
    })
    db[CART_ITEMS_COLLECTION].delete_many({"session_id": target_session})
    return json.dumps({
        "status": "confirmed",
        "booking_reference": ref_code,
        "total_amount": f"₹{total:,.0f}",
    })
