from fastapi import APIRouter, Depends, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.db.mongodb import get_async_db
from app.schemas.cart import (
    CartItemCreate,
    CartItemUpdate,
    CartItemOut,
    CartSummaryOut,
    CheckoutRequest,
    BookingOut,
)
from app.services import cart_service

router = APIRouter(prefix="/cart", tags=["Cart & Checkout"])


@router.get("/", response_model=CartSummaryOut)
async def get_cart(session_id: str = Query("default_user"), db: AsyncIOMotorDatabase = Depends(get_async_db)):
    return await cart_service.get_cart_summary(db, session_id)


@router.post("/add", response_model=CartItemOut)
async def add_to_cart(payload: CartItemCreate, db: AsyncIOMotorDatabase = Depends(get_async_db)):
    return await cart_service.add_cart_item(db, payload)


@router.put("/update")
async def update_cart_item(payload: CartItemUpdate, db: AsyncIOMotorDatabase = Depends(get_async_db)):
    result = await cart_service.update_cart_item(db, payload)
    if not result:
        raise HTTPException(status_code=404, detail="Cart item not found")
    return result


@router.delete("/item/{cart_item_id}")
async def remove_from_cart(cart_item_id: str, db: AsyncIOMotorDatabase = Depends(get_async_db)):
    deleted = await cart_service.remove_cart_item(db, cart_item_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Cart item not found")
    return {"status": "deleted", "id": cart_item_id}


@router.delete("/clear")
async def clear_cart(session_id: str = Query("default_user"), db: AsyncIOMotorDatabase = Depends(get_async_db)):
    count = await cart_service.clear_session_cart(db, session_id)
    return {"status": "cleared", "deleted_count": count}


@router.post("/checkout", response_model=BookingOut)
async def checkout(payload: CheckoutRequest, db: AsyncIOMotorDatabase = Depends(get_async_db)):
    booking = await cart_service.checkout_session_cart(
        db,
        session_id=payload.session_id,
        customer_name=payload.customer_name,
        customer_email=payload.customer_email,
        customer_phone=payload.customer_phone,
    )
    if not booking:
        raise HTTPException(status_code=400, detail="Cart is empty")
    return booking
