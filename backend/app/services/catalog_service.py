from typing import Optional, List, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.models.collections import (
    ATTRACTIONS_COLLECTION,
    GLOBAL_SPOTS_COLLECTION,
    PACKAGES_COLLECTION,
)


async def list_attraction_categories(db: AsyncIOMotorDatabase) -> List[str]:
    cats = await db[ATTRACTIONS_COLLECTION].distinct("category")
    return sorted([c for c in cats if c])


async def filter_dubai_attractions(
    db: AsyncIOMotorDatabase,
    category: Optional[str] = None,
    price_level: Optional[str] = None,
    query: Optional[str] = None,
    min_rating: Optional[float] = None,
    limit: int = 20,
) -> List[Dict[str, Any]]:
    mongo_filter: Dict[str, Any] = {}
    if category and category.lower() != "all":
        mongo_filter["category"] = {"$regex": f"^{category}$", "$options": "i"}
    if price_level and price_level.lower() != "all":
        mongo_filter["priceLevel"] = {"$regex": f"^{price_level}$", "$options": "i"}
    if min_rating is not None:
        mongo_filter["rating"] = {"$gte": min_rating}
    if query:
        q = query.strip()
        mongo_filter["$or"] = [
            {"title": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
            {"highlight": {"$regex": q, "$options": "i"}},
            {"location": {"$regex": q, "$options": "i"}},
            {"tag": {"$regex": q, "$options": "i"}},
        ]

    cursor = db[ATTRACTIONS_COLLECTION].find(mongo_filter, {"_id": 0}).limit(limit)
    return await cursor.to_list(length=limit)


async def get_dubai_attraction_by_id(db: AsyncIOMotorDatabase, attraction_id: str) -> Optional[Dict[str, Any]]:
    return await db[ATTRACTIONS_COLLECTION].find_one({"id": attraction_id}, {"_id": 0})


async def filter_global_spots(
    db: AsyncIOMotorDatabase,
    region: Optional[str] = None,
    vibe: Optional[str] = None,
    query: Optional[str] = None,
    limit: int = 20,
) -> List[Dict[str, Any]]:
    mongo_filter: Dict[str, Any] = {}
    if region and region.lower() != "all":
        mongo_filter["region"] = {"$regex": f"^{region}$", "$options": "i"}
    if vibe and vibe.lower() != "all":
        mongo_filter["vibe"] = {"$regex": f"^{vibe}$", "$options": "i"}
    if query:
        q = query.strip()
        mongo_filter["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"city": {"$regex": q, "$options": "i"}},
            {"country": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]

    cursor = db[GLOBAL_SPOTS_COLLECTION].find(mongo_filter, {"_id": 0}).limit(limit)
    return await cursor.to_list(length=limit)


async def list_packages(db: AsyncIOMotorDatabase) -> List[Dict[str, Any]]:
    cursor = db[PACKAGES_COLLECTION].find({}, {"_id": 0})
    return await cursor.to_list(length=50)


async def get_package_by_id(db: AsyncIOMotorDatabase, package_id: str) -> Optional[Dict[str, Any]]:
    return await db[PACKAGES_COLLECTION].find_one({"id": package_id}, {"_id": 0})
