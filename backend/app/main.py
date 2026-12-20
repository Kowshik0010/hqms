from fastapi import FastAPI
from contextlib import asynccontextmanager
from app.db.connect import check_db_connection
from app.db.init_db import init_db
from fastapi.middleware.cors import CORSMiddleware

from app.api.routers.router import api_router
from app.utils.middleware import CommonResponseMiddleware

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("🚀 Starting app...")

    check_db_connection()   # DB check
    init_db()               # create tables

    yield  # app runs here

    print("🛑 Shutting down...")

app = FastAPI(
    title="Hospital Queue Management System API",
    description="Comprehensive backend API for managing hospital departments, queues, vitals, patient flow, and staff operations.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

app.add_middleware(CommonResponseMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(api_router, prefix="/api/v1")
