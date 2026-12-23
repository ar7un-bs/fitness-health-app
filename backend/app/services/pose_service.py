import math
import subprocess
from pathlib import Path
from typing import Literal


def build_ffmpeg_compress_cmd(input_path: Path, output_path: Path, fps: int = 10) -> list[str]:
    """Build FFmpeg command to strip audio and downscale clip for pose analysis."""
    return [
        "ffmpeg",
        "-y",
        "-i",
        str(input_path),
        "-vf",
        f"fps={fps},scale=480:-2",
        "-c:v",
        "libx264",
        "-crf",
        "28",
        "-an",
        str(output_path),
    ]


def calculate_angle(a: tuple[float, float], b: tuple[float, float], c: tuple[float, float]) -> float:
    """Compute interior angle (degrees) at vertex b formed by points a-b-c."""
    ba = (a[0] - b[0], a[1] - b[1])
    bc = (c[0] - b[0], c[1] - b[1])
    mag_ba = math.hypot(*ba)
    mag_bc = math.hypot(*bc)
    if mag_ba == 0 or mag_bc == 0:
        return 180.0
    cos_val = max(-1.0, min(1.0, (ba[0] * bc[0] + ba[1] * bc[1]) / (mag_ba * mag_bc)))
    return round(math.degrees(math.acos(cos_val)), 1)


def analyze_pose_video(video_path: Path, exercise_name: Literal["squat", "pushup"]) -> dict:
    """Extract MediaPipe Pose landmarks and compute conservative rep/form observations.

    Returns status 'unable_to_assess' when framing, visibility, or duration is insufficient.
    """
    if exercise_name not in {"squat", "pushup"}:
        return {
            "status": "unable_to_assess",
            "reason": "unsupported_exercise",
            "message": "Only squat and pushup are supported for posture analysis.",
        }

    if not video_path.exists() or video_path.stat().st_size == 0:
        return {
            "status": "unable_to_assess",
            "reason": "invalid_media",
            "message": "Video file is missing or empty.",
        }

    try:
        import cv2
        import mediapipe as mp
    except ImportError:
        return {
            "status": "unable_to_assess",
            "reason": "pose_engine_unavailable",
            "message": "OpenCV/MediaPipe not installed in this environment.",
        }

    # Fast path: decode & downscale directly in OpenCV (avoids slow CPU libx264 re-encode)
    cap = cv2.VideoCapture(str(video_path))
    compressed_path = video_path.with_suffix(".compressed.mp4")
    if not cap.isOpened():
        try:
            subprocess.run(
                build_ffmpeg_compress_cmd(video_path, compressed_path, fps=8),
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=45,
            )
            if compressed_path.exists():
                cap = cv2.VideoCapture(str(compressed_path))
        except Exception:
            pass

    if not cap.isOpened():
        return {
            "status": "unable_to_assess",
            "reason": "unreadable_video",
            "message": "Could not decode video frames.",
        }

    src_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    duration_sec = frame_count / max(1.0, src_fps)
    if duration_sec > 32.0 or frame_count < 5:
        cap.release()
        if compressed_path.exists():
            compressed_path.unlink(missing_ok=True)
        return {
            "status": "unable_to_assess",
            "reason": "duration_out_of_range",
            "message": "Clip must be between 1 and 30 seconds.",
        }

    # Sample at ~6 FPS for fast responsive CPU inference while preserving timestamps
    target_fps = 6.0
    step = max(1, int(round(src_fps / target_fps)))

    mp_pose = mp.solutions.pose
    angles: list[tuple[float, float]] = []
    visible_frames = 0
    total_frames = 0

    with mp_pose.Pose(
        static_image_mode=False,
        model_complexity=0,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    ) as pose:
        idx = 0
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            if idx % step != 0:
                idx += 1
                continue
            total_frames += 1
            h, w = frame.shape[:2]
            if w > 480:
                scale = 480.0 / w
                frame = cv2.resize(frame, (480, int(h * scale)))
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            res = pose.process(rgb)
            if res.pose_landmarks:
                lm = res.pose_landmarks.landmark
                if exercise_name == "squat":
                    pts = [lm[mp_pose.PoseLandmark.LEFT_HIP.value], lm[mp_pose.PoseLandmark.LEFT_KNEE.value], lm[mp_pose.PoseLandmark.LEFT_ANKLE.value]]
                else:
                    pts = [lm[mp_pose.PoseLandmark.LEFT_SHOULDER.value], lm[mp_pose.PoseLandmark.LEFT_ELBOW.value], lm[mp_pose.PoseLandmark.LEFT_WRIST.value]]

                if all(p.visibility >= 0.5 for p in pts):
                    visible_frames += 1
                    ang = calculate_angle((pts[0].x, pts[0].y), (pts[1].x, pts[1].y), (pts[2].x, pts[2].y))
                    angles.append((round(idx / max(1.0, src_fps), 2), ang))
            idx += 1

    cap.release()
    if compressed_path.exists():
        compressed_path.unlink(missing_ok=True)

    visibility_ratio = visible_frames / max(1, total_frames)
    if visibility_ratio < 0.5 or len(angles) < 5:
        return {
            "status": "unable_to_assess",
            "reason": "poor_framing_or_visibility",
            "message": "Required joints were not clearly visible for enough frames. Please retake with full-body side framing.",
        }

    # Simple state-machine rep counter
    down_thresh = 105.0 if exercise_name == "squat" else 100.0
    up_thresh = 155.0
    state = "up"
    reps = 0
    observations = []

    for ts, ang in angles:
        if state == "up" and ang <= down_thresh:
            state = "down"
        elif state == "down" and ang >= up_thresh:
            state = "up"
            reps += 1
            observations.append(
                {
                    "timestamp_sec": ts,
                    "observation": f"Completed {exercise_name} repetition #{reps} (min angle reached).",
                    "confidence": "medium" if visibility_ratio < 0.8 else "high",
                }
            )

    cues = [
        "Keep movements controlled and maintain steady breathing.",
        "Ensure full camera framing from head to feet for best landmark tracking.",
    ]
    if reps == 0:
        cues.insert(0, "No full repetition cycle detected; aim for full range of motion if comfortable.")

    return {
        "status": "completed",
        "exercise": exercise_name,
        "estimated_reps": reps,
        "visibility_ratio": round(visibility_ratio, 2),
        "observations": observations,
        "cues": cues,
        "disclaimer": "Educational form feedback only, not a medical or injury-prevention guarantee.",
    }
