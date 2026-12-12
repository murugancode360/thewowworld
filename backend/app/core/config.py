import os
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from backend/.env."""

    APP_NAME: str = "The Wow World — Agentic AI Travel Backend"
    APP_VERSION: str = "2.0.0"
    API_PREFIX: str = "/wow"

    MONGODB_URI: str
    MONGODB_DB_NAME: str = "wowworld"

    GROQ_API_KEY: str = ""
    MODEL_NAME: str = "qwen/qwen3.8-27b"

    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
