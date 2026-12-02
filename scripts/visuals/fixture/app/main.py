from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, status
from fastapi.responses import RedirectResponse

from app.models import Link, LinkIn
from app.store import LinkStore


store = LinkStore()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Open the Redis pool on startup and close it on shutdown."""
    await store.connect()
    yield
    await store.close()


app = FastAPI(title="Shortly", version="0.3.0", lifespan=lifespan)


@app.get("/health")
async def health() -> dict[str, str]:
    """Report that the service is up."""
    return {"status": "ok"}


@app.post("/links", status_code=status.HTTP_201_CREATED)
async def create_link(body: LinkIn) -> Link:
    """Shorten a URL and return its slug."""
    return await store.add(str(body.url), ttl=body.ttl_days * 86_400)


@app.get("/{slug}")
async def follow(slug: str) -> RedirectResponse:
    """Redirect to the URL behind a slug and count the hit."""
    link = await store.get(slug)

    if link is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"No link {slug!r}")

    await store.hit(slug)
    return RedirectResponse(link.url, status_code=307)
