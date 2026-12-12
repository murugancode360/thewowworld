from typing import Optional, List
from pydantic import BaseModel


class AttractionOut(BaseModel):
    id: str
    number: Optional[int] = None
    title: str
    category: Optional[str] = None
    priceLevel: Optional[str] = None
    rating: Optional[float] = None
    duration: Optional[str] = None
    bestTime: Optional[str] = None
    highlight: Optional[str] = None
    description: Optional[str] = None
    location: Optional[str] = None
    tag: Optional[str] = None


class GlobalSpotOut(BaseModel):
    id: str
    name: str
    city: Optional[str] = None
    country: Optional[str] = None
    region: Optional[str] = None
    vibe: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    rating: Optional[float] = None
    description: Optional[str] = None
    category: Optional[str] = None


class AttractionListResponse(BaseModel):
    total: int
    items: List[AttractionOut]


class GlobalSpotListResponse(BaseModel):
    total: int
    items: List[GlobalSpotOut]
