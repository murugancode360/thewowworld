from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.db.mongodb import get_async_db
from app.services import catalog_service

router = APIRouter(prefix="/packages", tags=["Tour Packages"])


@router.get("/")
async def get_packages(db: AsyncIOMotorDatabase = Depends(get_async_db)):
    items = await catalog_service.list_packages(db)
    return {"total": len(items), "items": items}


@router.get("/{package_id}")
async def get_package(package_id: str, db: AsyncIOMotorDatabase = Depends(get_async_db)):
    pkg = await catalog_service.get_package_by_id(db, package_id)
    if not pkg:
        raise HTTPException(status_code=404, detail=f"Package '{package_id}' not found")
    return pkg
