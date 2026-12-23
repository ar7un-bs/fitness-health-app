from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    app_name: str = "AI Fitness & Nutrition API"
    environment: str = "development"
    secret_key: str = "dev-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7  # 7 days

    database_url: str = "sqlite+aiosqlite:///./fitness_dev.db"

    storage_backend: str = "local"
    local_storage_dir: str = "./local_storage"
    r2_endpoint_url: str = ""
    r2_access_key_id: str = ""
    r2_secret_access_key: str = ""
    r2_bucket_name: str = "fitness-media"
    media_ttl_hours: int = 24

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    usda_api_key: str = ""

    rule_version: str = "v1.0.0"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
