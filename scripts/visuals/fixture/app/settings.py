from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    redis_url: str = "redis://localhost:6379/0"
    base_url: str = "http://localhost:8000"


settings = Settings()
