import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models 
from app.core.config import settings
from app.db.base import Base
from app.db.session import engine
from app.routers import assistant, cost, discovery, journey, profile, reports
from app.services.hospital_service import SPECIALTY_POOL

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="HealthCare+ API", version="0.1.0", lifespan=lifespan)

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
app.include_router(profile.router, prefix="/api/v1")
app.include_router(journey.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")
app.include_router(cost.router, prefix="/api/v1")