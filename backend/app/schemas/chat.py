from typing import Optional, Dict, Any
from pydantic import BaseModel


class ChatRequest(BaseModel):
    message: str
    thread_id: Optional[str] = None
    session_id: Optional[str] = "default_user"


class ChatResponse(BaseModel):
    reply: str
    thread_id: str
    cart_items_count: int = 0
    cart_action: bool = False
    ui_payload: Optional[Dict[str, Any]] = None
