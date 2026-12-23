import json
from pathlib import Path
from app.core.config import get_settings


def explain_plan_text(plan_summary: dict) -> str:
    """Optional Gemini explanation for a deterministic plan; falls back to generic summary."""
    settings = get_settings()
    if not settings.gemini_api_key:
        return "Your 7-day plan was built using your profile targets, dietary restrictions, and available equipment."

    try:
        from google import genai

        client = genai.Client(api_key=settings.gemini_api_key)
        prompt = (
            "Write a brief, encouraging 2-sentence summary of this 7-day general wellness plan. "
            "Do not give medical advice or change any numbers:\n"
            + json.dumps(plan_summary.get("constraints_applied", {}))
        )
        resp = client.models.generate_content(model=settings.gemini_model, contents=prompt)
        return (resp.text or "").strip() or "Your personalized 7-day plan is ready."
    except Exception:
        return "Your 7-day plan was built using your profile targets, dietary restrictions, and available equipment."


def analyze_meal_image_bytes(image_bytes: bytes, mime_type: str = "image/jpeg") -> dict:
    """Call Gemini Vision to suggest candidate dishes and approximate portions.

    Returns a structured dict with `candidates` and `uncertain` flag so the user
    can review and correct before confirming.
    """
    settings = get_settings()
    if not settings.gemini_api_key:
        return {
            "status": "manual_review_required",
            "candidates": [],
            "message": "AI vision key not configured; please search and add meal items manually.",
        }

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.gemini_api_key)
        prompt = (
            "Identify visible food items in this meal photo. Return ONLY valid JSON with key "
            "'candidates': list of {name, estimated_grams, confidence (0-1), uncertain (bool)}."
        )
        resp = client.models.generate_content(
            model=settings.gemini_model,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                prompt,
            ],
            config=types.GenerateContentConfig(response_mime_type="application/json"),
        )
        parsed = json.loads(resp.text or "{}")
        return {
            "status": "completed",
            "candidates": parsed.get("candidates", []),
            "message": "Review and confirm suggested items before saving.",
        }
    except Exception as exc:
        return {
            "status": "failed",
            "candidates": [],
            "message": f"Meal image analysis unavailable ({type(exc).__name__}); please log items manually.",
        }


def analyze_meal_file(file_path: Path, mime_type: str = "image/jpeg") -> dict:
    return analyze_meal_image_bytes(file_path.read_bytes(), mime_type=mime_type)
