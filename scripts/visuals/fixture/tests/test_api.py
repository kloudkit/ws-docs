import asyncio

from pydantic import ValidationError

from app.main import health
from app.models import LinkIn

import pytest


def test_health() -> None:
    assert asyncio.run(health()) == {"status": "ok"}


@pytest.mark.parametrize("ttl", [0, 366])
def test_ttl_is_bounded(ttl: int) -> None:
    with pytest.raises(ValidationError):
        LinkIn(url="https://kloudkit.com", ttl_days=ttl)
