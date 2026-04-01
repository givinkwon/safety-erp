from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.db import mongo
from app.repository import seed_database
from app.storage import STORAGE_ROOT, ensure_storage_dirs
from app.routers import (
    admin_docs,
    ai_assist,
    announcements,
    approvals,
    attendance,
    auth,
    checklists,
    companies,
    hazard_reports,
    messages,
    mobile,
    safety_documents,
    safety_budget,
    site_operations,
    sites,
    statistics,
    users,
    workers,
)


ensure_storage_dirs()


@asynccontextmanager
async def lifespan(_: FastAPI):
    mongo.connect()
    if mongo.database is not None:
        seed_database()
    yield
    mongo.close()


app = FastAPI(
    title="대한안전산업연구원 API",
    version="0.2.0",
    description="대한안전산업연구원 현장 안전관리 API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(companies.router)
app.include_router(users.router)
app.include_router(sites.router)
app.include_router(workers.router)
app.include_router(attendance.router)
app.include_router(safety_documents.router)
app.include_router(site_operations.router)
app.include_router(approvals.router)
app.include_router(announcements.router)
app.include_router(statistics.router)
app.include_router(ai_assist.router)
app.include_router(mobile.router)
app.include_router(hazard_reports.router)
app.include_router(messages.router)
app.include_router(checklists.router)
app.include_router(safety_budget.router)
app.include_router(admin_docs.router)
app.mount("/media", StaticFiles(directory=STORAGE_ROOT), name="media")


@app.get("/health")
def healthcheck() -> dict[str, str]:
    return {
        "status": "ok" if mongo.database is not None else "degraded",
        "mongo_error": mongo.error or "",
    }
