"""Glue between the API and ai/predict_model.py (model files, caching)."""
import os
import sys
from datetime import timedelta
from pathlib import Path

AI_DIR = Path(__file__).resolve().parents[2] / "ai"
_cache: dict = {}


def local_offset() -> timedelta:
    return timedelta(hours=float(os.getenv("LOCAL_UTC_OFFSET_HOURS", "5.5")))


def pm():
    """The predict_model module (imported lazily so the API starts even if numpy etc. fail)."""
    if str(AI_DIR) not in sys.path:
        sys.path.insert(0, str(AI_DIR))
    import predict_model
    return predict_model


def weights_dir() -> Path:
    return Path(os.getenv("PREDICTION_DIR", AI_DIR / "weights"))


def bundle_path(lot_id: int) -> Path:
    return weights_dir() / f"prediction_lot{lot_id}.pkl"


def load_bundle(lot_id: int):
    """The trained model for a lot, or None if it hasn't been trained yet."""
    path = bundle_path(lot_id)
    if not path.exists():
        _cache.pop(lot_id, None)
        return None
    mtime = path.stat().st_mtime
    hit = _cache.get(lot_id)
    if hit and hit[0] == mtime:
        return hit[1]
    try:
        bundle = pm().load(path)
        _cache[lot_id] = (mtime, bundle)
        return bundle
    except Exception:
        return None


def save_bundle(lot_id: int, bundle) -> None:
    path = bundle_path(lot_id)
    path.parent.mkdir(parents=True, exist_ok=True)
    pm().save(bundle, path)
    _cache.pop(lot_id, None)
