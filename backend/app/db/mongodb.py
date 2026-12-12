from typing import Optional
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo import MongoClient, ASCENDING
from pymongo.database import Database
from app.core.config import get_settings
from app.models.collections import (
    ATTRACTIONS_COLLECTION,
    GLOBAL_SPOTS_COLLECTION,
    PACKAGES_COLLECTION,
    CART_ITEMS_COLLECTION,
    BOOKINGS_COLLECTION,
    USERS_COLLECTION,
)

_async_client: Optional[AsyncIOMotorClient] = None
_sync_client: Optional[MongoClient] = None


async def connect_to_mongo() -> AsyncIOMotorDatabase:
    """Initialize async Motor client and ensure indexes on the wowworld database."""
    global _async_client
    settings = get_settings()
    if _async_client is None:
        _async_client = AsyncIOMotorClient(settings.MONGODB_URI, serverSelectionTimeoutMS=10000)
    db = _async_client[settings.MONGODB_DB_NAME]
    await db.command("ping")
    await ensure_indexes(db)
    return db


async def close_mongo_connection() -> None:
    """Close async Motor and sync PyMongo clients on shutdown."""
    global _async_client, _sync_client
    if _async_client is not None:
        _async_client.close()
        _async_client = None
    if _sync_client is not None:
        _sync_client.close()
        _sync_client = None


def get_async_db() -> AsyncIOMotorDatabase:
    """FastAPI dependency returning the async Motor database handle."""
    global _async_client
    settings = get_settings()
    if _async_client is None:
        _async_client = AsyncIOMotorClient(settings.MONGODB_URI, serverSelectionTimeoutMS=10000)
    return _async_client[settings.MONGODB_DB_NAME]


def get_sync_db() -> Database:
    """Sync PyMongo database handle for synchronous LangGraph tools and seed scripts."""
    global _sync_client
    settings = get_settings()
    if _sync_client is None:
        _sync_client = MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=10000)
    return _sync_client[settings.MONGODB_DB_NAME]


async def ensure_indexes(db: AsyncIOMotorDatabase) -> None:
    """Create indexes for fast catalog queries, session carts, and booking lookups."""
    await db[ATTRACTIONS_COLLECTION].create_index([("id", ASCENDING)], unique=True)
    await db[ATTRACTIONS_COLLECTION].create_index([("category", ASCENDING)])
    await db[GLOBAL_SPOTS_COLLECTION].create_index([("id", ASCENDING)], unique=True)
    await db[GLOBAL_SPOTS_COLLECTION].create_index([("region", ASCENDING), ("vibe", ASCENDING)])
    await db[PACKAGES_COLLECTION].create_index([("id", ASCENDING)], unique=True)
    await db[CART_ITEMS_COLLECTION].create_index([("session_id", ASCENDING)])
    await db[BOOKINGS_COLLECTION].create_index([("booking_reference", ASCENDING)], unique=True)
    await db[BOOKINGS_COLLECTION].create_index([("session_id", ASCENDING)])
    await db[USERS_COLLECTION].create_index([("email", ASCENDING)], unique=True)
