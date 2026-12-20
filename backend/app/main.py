import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import assistant, discovery
from app.services.hospital_service import SPECIALTY_POOL

logging.basicConfig(level=logging.INFO)

app = FastAPI(title="HealthCare+ API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/v1/specialties")
async def specialties() -> list[str]:
    return SPECIALTY_POOL


app.include_router(assistant.router, prefix="/api/v1")
app.include_router(discovery.router, prefix="/api/v1")