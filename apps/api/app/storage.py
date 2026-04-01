from __future__ import annotations

import base64
import re
import secrets
from pathlib import Path

from app.config import settings

STORAGE_ROOT = Path(settings.storage_root).resolve()
SIGNATURES_DIR = STORAGE_ROOT / "signatures"


def ensure_storage_dirs() -> None:
    SIGNATURES_DIR.mkdir(parents=True, exist_ok=True)


def save_signature_data_url(document_id: str, worker_id: str, data_url: str) -> tuple[str, str]:
    ensure_storage_dirs()
    match = re.match(r"^data:image/[^;]+;base64,(.+)$", data_url.strip())
    if not match:
        raise ValueError("Invalid signature image data")
    image_bytes = base64.b64decode(match.group(1))
    filename = f"{document_id}_{worker_id}_{secrets.token_hex(6)}.png"
    filepath = SIGNATURES_DIR / filename
    filepath.write_bytes(image_bytes)
    return str(filepath), f"/media/signatures/{filename}"
