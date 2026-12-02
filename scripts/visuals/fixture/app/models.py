from datetime import datetime

from pydantic import BaseModel, Field, HttpUrl


class LinkIn(BaseModel):
    url: HttpUrl
    ttl_days: int = Field(default=30, ge=1, le=365)


class Link(BaseModel):
    slug: str
    url: str
    hits: int = 0
    expires_at: datetime
