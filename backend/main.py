import sys
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import get_settings
from app.db.mongodb import connect_to_mongo, close_mongo_connection
from app.api.router import api_router
from app.agent.tools import _get_catalog
from app.models.collections import ATTRACTIONS_COLLECTION, GLOBAL_SPOTS_COLLECTION, PACKAGES_COLLECTION

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_to_mongo()
    # Pre-warm static catalog cache for sub-millisecond tool execution
    _get_catalog(ATTRACTIONS_COLLECTION)
    _get_catalog(GLOBAL_SPOTS_COLLECTION)
    _get_catalog(PACKAGES_COLLECTION)
    yield
    await close_mongo_connection()


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="FastAPI + MongoDB (wowworld) + LangGraph Agentic AI Travel Backend",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "database": settings.MONGODB_DB_NAME,
        "docs": "/docs",
        "health": f"{settings.API_PREFIX}/health",
    }


app.include_router(api_router)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
