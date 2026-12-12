from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.db.mongodb import get_async_db
from app.services import catalog_service
from app.schemas.attraction import AttractionListResponse, GlobalSpotListResponse

router = APIRouter(prefix="/attractions", tags=["Attractions & Global Spots"])


@router.get("/categories")
async def get_categories(db: AsyncIOMotorDatabase = Depends(get_async_db)):
    categories = await catalog_service.list_attraction_categories(db)
    return {"categories": categories}


@router.get("/global/all", response_model=GlobalSpotListResponse)
async def get_global_spots(
    region: Optional[str] = Query(None),
    vibe: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncIOMotorDatabase = Depends(get_async_db),
):
    items = await catalog_service.filter_global_spots(db, region=region, vibe=vibe, query=q, limit=limit)
    return GlobalSpotListResponse(total=len(items), items=items)


@router.get("/filter", response_model=AttractionListResponse)
async def filter_attractions(
    category: Optional[str] = Query(None),
    price_level: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    min_rating: Optional[float] = Query(None),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncIOMotorDatabase = Depends(get_async_db),
):
    items = await catalog_service.filter_dubai_attractions(
        db, category=category, price_level=price_level, query=q, min_rating=min_rating, limit=limit
    )
    return AttractionListResponse(total=len(items), items=items)


@router.get("/", response_model=AttractionListResponse)
async def list_attractions(
    limit: int = Query(20, ge=1, le=100),
    db: AsyncIOMotorDatabase = Depends(get_async_db),
):
    items = await catalog_service.filter_dubai_attractions(db, limit=limit)
    return AttractionListResponse(total=len(items), items=items)


@router.get("/{attraction_id}")
async def get_attraction_detail(attraction_id: str, db: AsyncIOMotorDatabase = Depends(get_async_db)):
    item = await catalog_service.get_dubai_attraction_by_id(db, attraction_id)
    if not item:
        raise HTTPException(status_code=404, detail=f"Attraction '{attraction_id}' not found")
    return item
