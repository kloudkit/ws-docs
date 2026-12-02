import secrets
from datetime import UTC, datetime, timedelta

from redis.asyncio import Redis

from app.models import Link


class LinkStore:
    def __init__(self, url: str = "redis://localhost:6379/0") -> None:
        self.url = url
        self.redis: Redis | None = None

    async def connect(self) -> None:
        """Open the connection pool."""
        self.redis = Redis.from_url(self.url, decode_responses=True)

    async def close(self) -> None:
        """Close the connection pool."""
        if self.redis:
            await self.redis.aclose()

    async def add(self, url: str, ttl: int) -> Link:
        """Store a URL under a new random slug."""
        slug = secrets.token_urlsafe(5)
        await self.redis.hset(f"link:{slug}", mapping={"url": url, "hits": 0})
        await self.redis.expire(f"link:{slug}", ttl)
        expires = datetime.now(UTC) + timedelta(seconds=ttl)
        return Link(slug=slug, url=url, expires_at=expires)

    async def get(self, slug: str) -> Link | None:
        """Return the link behind a slug, if it has not expired."""
        data = await self.redis.hgetall(f"link:{slug}")
        if not data:
            return None
        ttl = await self.redis.ttl(f"link:{slug}")
        expires = datetime.now(UTC) + timedelta(seconds=ttl)
        return Link(slug=slug, expires_at=expires, **data)

    async def hit(self, slug: str) -> None:
        """Count one visit to a slug."""
        await self.redis.hincrby(f"link:{slug}", "hits", 1)
