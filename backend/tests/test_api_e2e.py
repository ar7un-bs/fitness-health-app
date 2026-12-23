from datetime import date
import os
import pytest
from fastapi.testclient import TestClient

# Use isolated test SQLite DB before importing app
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test_e2e.db"

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c
    if os.path.exists("./test_e2e.db"):
        os.remove("./test_e2e.db")


def test_full_api_happy_path_and_auth_guards(client: TestClient):
    # 1. Health check
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    # 2. Register user (UC-01)
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Maya Nair",
            "email": "maya@example.org",
            "password": "Password123!",
            "accepted_privacy_notice": True,
            "accepted_wellness_disclaimer": True,
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Duplicate email rejected
    dup = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Maya Duplicate",
            "email": "maya@example.org",
            "password": "Password123!",
            "accepted_privacy_notice": True,
            "accepted_wellness_disclaimer": True,
        },
    )
    assert dup.status_code == 409

    # 3. Complete profile & view metrics (UC-02)
    prof = client.put(
        "/api/v1/users/profile",
        headers=headers,
        json={
            "age": 24,
            "gender": "female",
            "height_cm": 165.0,
            "weight_kg": 60.0,
            "activity_level": "moderate",
            "goal_type": "general_fitness",
            "workout_level": "beginner",
            "dietary_prefs": {"diet_type": "vegetarian"},
            "restrictions": ["peanuts"],
            "equipment": [],
            "available_days": 4,
        },
    )
    assert prof.status_code == 200
    assert prof.json()["is_eligible"] is True
    assert prof.json()["bmi"] == 22.0

    # 4. Generate & activate 7-day plan (UC-03)
    gen = client.post("/api/v1/plans/generate", headers=headers)
    assert gen.status_code == 201
    plan_id = gen.json()["id"]
    assert gen.json()["status"] == "draft"

    act = client.post(f"/api/v1/plans/{plan_id}/activate", headers=headers)
    assert act.status_code == 200
    assert act.json()["status"] == "active"

    # 5. Search foods & log meal with idempotency (UC-05)
    foods = client.get("/api/v1/foods?search=Idli", headers=headers)
    assert foods.status_code == 200
    assert len(foods.json()) >= 1
    food = foods.json()[0]

    today = date.today().isoformat()
    meal_payload = {
        "log_date": today,
        "meal_type": "breakfast",
        "request_id": "req-meal-001",
        "items": [{"food_id": food["id"], "name": food["name"], "amount": 150, "unit": "g"}],
    }
    m1 = client.post("/api/v1/meals", headers=headers, json=meal_payload)
    assert m1.status_code == 201
    m2 = client.post("/api/v1/meals", headers=headers, json=meal_payload)
    assert m2.status_code == 201
    assert m1.json()["id"] == m2.json()["id"]

    # 6. Log water & check habits (UC-09)
    w1 = client.post(
        "/api/v1/habits",
        headers=headers,
        json={"kind": "water", "value": 250, "unit": "ml", "local_date": today, "request_id": "h-w1"},
    )
    assert w1.status_code == 201
    w2 = client.post(
        "/api/v1/habits",
        headers=headers,
        json={"kind": "water", "value": 500, "unit": "ml", "local_date": today, "request_id": "h-w2"},
    )
    assert w2.status_code == 201
    habits_today = client.get(f"/api/v1/habits?date={today}", headers=headers)
    assert habits_today.status_code == 200
    assert habits_today.json()["water_total_ml"] == 750.0

    # 7. Progress & weekly review (UC-10, UC-11)
    prog = client.get("/api/v1/progress/summary?days=7", headers=headers)
    assert prog.status_code == 200
    assert len(prog.json()["series"]) == 7

    rev = client.post("/api/v1/reviews/generate", headers=headers)
    assert rev.status_code == 200
    assert rev.json()["decision"] == "insufficient_data"

    # 8. Logout & verify token revocation (UC-01)
    out = client.post("/api/v1/auth/logout", headers=headers)
    assert out.status_code == 204
    after_logout = client.get("/api/v1/users/me", headers=headers)
    assert after_logout.status_code == 401
