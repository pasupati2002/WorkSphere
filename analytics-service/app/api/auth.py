import secrets

from fastapi import Depends, HTTPException, status
from fastapi.security import APIKeyHeader

from app.config import settings


service_key_header = APIKeyHeader(name="X-Service-Api-Key", auto_error=False)


async def require_service_key(
    x_service_api_key: str | None = Depends(service_key_header),
) -> None:
    configured_key = settings.service_api_key

    if not configured_key or not x_service_api_key or not secrets.compare_digest(
        x_service_api_key,
        configured_key,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing service API key",
        )
