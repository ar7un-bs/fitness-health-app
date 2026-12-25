from fastapi import FastAPI

app = FastAPI(
    title="Fitness App User Management API",
    description="Backend API for Module 1: User Management.",
    version="0.1.0",
)


@app.get("/health", tags=["Health"])
def health_check() -> dict[str, str]:
    return {"status": "ok"}
