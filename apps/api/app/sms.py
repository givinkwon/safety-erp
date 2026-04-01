from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time
import urllib.error
import urllib.request

from app.config import settings


def send_sms(phone: str, content: str, subject: str = "안전관리 알림") -> dict[str, str]:
    if not settings.send_mobile_sms:
        return {"status": "skipped", "provider_response": "SEND_MOBILE_SMS disabled"}

    required = [
        settings.ncp_sens_service_id,
        settings.ncp_sens_access_key,
        settings.ncp_sens_secret_key,
        settings.ncp_sens_sender,
    ]
    if not all(required):
        return {"status": "failed", "provider_response": "Missing NCP SENS configuration"}

    timestamp = str(int(time.time() * 1000))
    url_path = f"/sms/v2/services/{settings.ncp_sens_service_id}/messages"
    message = f"POST {url_path}\n{timestamp}\n{settings.ncp_sens_access_key}"
    signature = base64.b64encode(
        hmac.new(settings.ncp_sens_secret_key.encode("utf-8"), message.encode("utf-8"), hashlib.sha256).digest()
    ).decode("utf-8")

    request = urllib.request.Request(
        f"https://sens.apigw.ntruss.com{url_path}",
        method="POST",
        data=json.dumps(
            {
                "type": "LMS",
                "contentType": "COMM",
                "from": settings.ncp_sens_sender,
                "subject": subject[:40],
                "content": content[:2000],
                "messages": [{"to": phone, "content": content[:2000]}],
            }
        ).encode("utf-8"),
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "x-ncp-apigw-timestamp": timestamp,
            "x-ncp-iam-access-key": settings.ncp_sens_access_key,
            "x-ncp-apigw-signature-v2": signature,
        },
    )

    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            body = response.read().decode("utf-8")
            return {"status": "sent", "provider_response": body}
    except urllib.error.HTTPError as exc:
        return {"status": "failed", "provider_response": exc.read().decode("utf-8", errors="ignore")}
    except Exception as exc:  # pragma: no cover
        return {"status": "failed", "provider_response": str(exc)}
