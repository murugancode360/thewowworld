from fastapi import APIRouter
from app.core.config import get_settings
from app.api.routes import health, attractions, packages, cart, chat, auth

settings = get_settings()
api_router = APIRouter(prefix=settings.API_PREFIX)

api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(attractions.router)
api_router.include_router(packages.router)
api_router.include_router(cart.router)
api_router.include_router(chat.router)
