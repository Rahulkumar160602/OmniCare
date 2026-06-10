from fastapi import FastAPI

from app.routes.generate import router as generate_router
from app.routes.upload import router as upload_router
from app.routes.patient import router as patient_router

from fastapi.middleware.cors import CORSMiddleware

from app.database import Base
from app.database import engine
from app.routes.session import (
    router as session_router
)
from app.routes.finalize_report import (
    router as finalize_router
)

app = FastAPI(
    title="ClarityNote AI"
)

Base.metadata.create_all(bind=engine)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload_router)
app.include_router(generate_router)
app.include_router(patient_router)
app.include_router(
    session_router
)
app.include_router(
    finalize_router
)

from app.routes.transcribe import (
    router as transcribe_router
)

app.include_router(
    transcribe_router
)

@app.get("/")
def home():
    return {
        "status": "running"
    }