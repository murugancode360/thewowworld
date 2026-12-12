from typing import Optional, List, Any
from pydantic import BaseModel


class PackageSummaryOut(BaseModel):
    id: str
    title: str
    subtitle: Optional[str] = None
    location: Optional[str] = None
    duration: Optional[str] = None
    rating: Optional[Any] = None
    pricePerPerson: float
    originalPrice: Optional[float] = None
    discount: Optional[str] = None
    tag: Optional[str] = None


class PackageDetailOut(PackageSummaryOut):
    highlights: List[str] = []
    itinerary: List[Any] = []
    inclusions: List[str] = []
    exclusions: List[str] = []
