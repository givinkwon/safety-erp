from __future__ import annotations

import os


class Settings:
    mongodb_uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    mongodb_db_name = os.getenv("MONGODB_DB_NAME", "safety_erp")
    jwt_secret = os.getenv("JWT_SECRET", "safety-erp-dev-secret")
    jwt_algorithm = "HS256"
    token_expiry_hours = int(os.getenv("JWT_EXPIRY_HOURS", "12"))
    storage_root = os.getenv("STORAGE_ROOT", "apps/api/storage")
    public_base_url = os.getenv("PUBLIC_BASE_URL", "http://localhost:8000")
    send_mobile_sms = str(os.getenv("SEND_MOBILE_SMS", "0")).strip().lower() in {"1", "true", "yes", "on"}
    ncp_sens_service_id = os.getenv("NCP_SENS_SERVICE_ID", "").strip()
    ncp_sens_access_key = os.getenv("NCP_SENS_ACCESS_KEY", "").strip()
    ncp_sens_secret_key = os.getenv("NCP_SENS_SECRET_KEY", "").strip()
    ncp_sens_sender = os.getenv("NCP_SENS_SENDER", "").strip()
    gemini_api_key = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()


settings = Settings()
