from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.db.mongodb import get_async_db
from app.core.config import get_settings

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health_check(db: AsyncIOMotorDatabase = Depends(get_async_db)):
    settings = get_settings()
    await db.command("ping")
    return {
        "status": "healthy",
        "database": settings.MONGODB_DB_NAME,
        "mongodb": "connected",
    }
