from __future__ import annotations

import os

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import alerts, assets, auth, digital_twin, energy_flow, system

app = FastAPI(title="UrjaNet API", version="0.1.0")

# The dashboard is served from another origin, so the browser needs these headers.
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth.router)
app.include_router(assets.router)
app.include_router(alerts.router)
app.include_router(digital_twin.router)
app.include_router(energy_flow.router)
app.include_router(system.router)


@app.get("/ping")
def ping():
    return {"status": "ok"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)
