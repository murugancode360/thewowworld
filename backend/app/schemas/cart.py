from typing import Optional, List, Literal
from pydantic import BaseModel, Field


class CartItemCreate(BaseModel):
    session_id: str = "default_user"
    item_type: Literal["package", "attraction"] = "attraction"
    reference_id: str
    title: Optional[str] = None
    unit_price: Optional[float] = None
    quantity: int = Field(default=1, ge=1)
    selected_date: str = "2026-12-20"
    time_slot: Optional[str] = None
    image_url: Optional[str] = None


class CartItemUpdate(BaseModel):
    cart_item_id: str
    quantity: Optional[int] = Field(default=None, ge=0)
    selected_date: Optional[str] = None
    time_slot: Optional[str] = None


class CartItemOut(BaseModel):
    id: str
    session_id: str
    item_type: str
    reference_id: str
    title: str
    unit_price: float
    quantity: int
    selected_date: str
    time_slot: Optional[str] = None
    image_url: Optional[str] = None
    total_price: float
    created_at: Optional[str] = None


class CartSummaryOut(BaseModel):
    session_id: str
    items_count: int
    total_travelers: int
    subtotal: float
    taxes_included: bool = True
    items: List[CartItemOut]


class CheckoutRequest(BaseModel):
    session_id: str = "default_user"
    customer_name: str
    customer_email: str
    customer_phone: Optional[str] = None


class BookingOut(BaseModel):
    booking_reference: str
    session_id: str
    total_amount: float
    status: str
    customer_name: str
    customer_email: str
    customer_phone: Optional[str] = None
    items: List[dict]
    created_at: str
