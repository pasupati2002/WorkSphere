from fastapi import FastAPI

from app.api.routes import router
from app.config import settings

app = FastAPI(
    title=settings.app_name,
    description="WorkSphere project and team analytics API",
    version="1.0.0",
)

app.include_router(router, prefix="/api/v1/analytics", tags=["Analytics"])


@app.get("/")
async def root():
    return {
        "service": "WorkSphere Analytics",
        "version": "1.0.0",
        "docs": "/docs",
    }
