from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.db.mongodb import get_async_db
from app.models.collections import CART_ITEMS_COLLECTION
from app.schemas.chat import ChatRequest, ChatResponse
from app.agent.graph import run_agent_turn

router = APIRouter(tags=["AI Travel Concierge"])


@router.post("/chat", response_model=ChatResponse)
async def chat_with_agent(payload: ChatRequest, db: AsyncIOMotorDatabase = Depends(get_async_db)):
    try:
        session_id = payload.session_id or payload.thread_id or "default_user"
        thread_id = payload.thread_id or session_id
        reply, ui_payload, cart_action = run_agent_turn(payload.message, thread_id=thread_id, session_id=session_id)
        cart_count = await db[CART_ITEMS_COLLECTION].count_documents({"session_id": session_id})
        return ChatResponse(
            reply=reply,
            thread_id=thread_id,
            cart_items_count=cart_count,
            cart_action=cart_action,
            ui_payload=ui_payload,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(exc)}")
