#!/usr/bin/env python3
from __future__ import annotations

import json
import os
import re
import sys
import urllib.error
import urllib.request


API_BASE = os.getenv("AUDIT_API_BASE_URL", "http://127.0.0.1:8000")
WEB_BASE = os.getenv("AUDIT_WEB_BASE_URL", "http://127.0.0.1:3000")
ADMIN_EMAIL = os.getenv("AUDIT_ADMIN_EMAIL", "admin@si-safer.local")
ADMIN_PASSWORD = os.getenv("AUDIT_ADMIN_PASSWORD", "Safer!2026")
MOBILE_PHONE = os.getenv("AUDIT_MOBILE_PHONE", "010-9216-7943")
MOBILE_CODE = os.getenv("AUDIT_MOBILE_CODE", re.sub(r"\D", "", MOBILE_PHONE)[-4:])


def fetch_json(path: str, token: str | None = None):
    req = urllib.request.Request(f"{API_BASE}{path}")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req) as response:
        return json.loads(response.read().decode("utf-8"))


def fetch_html(path: str, token: str | None = None, cookie_map: dict[str, str] | None = None) -> tuple[int, str]:
    req = urllib.request.Request(f"{WEB_BASE}{path}")
    cookies: list[str] = []
    if token:
      cookies.append(f"safety_erp_token={token}")
    if cookie_map:
      cookies.extend(f"{key}={value}" for key, value in cookie_map.items())
    if cookies:
      req.add_header("Cookie", "; ".join(cookies))
    with urllib.request.urlopen(req) as response:
        return response.status, response.read().decode("utf-8", "ignore")


def main() -> int:
    login_request = urllib.request.Request(
        f"{API_BASE}/api/auth/login",
        data=json.dumps({"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(login_request) as response:
            token = json.loads(response.read().decode("utf-8"))["access_token"]
    except urllib.error.HTTPError as exc:
        print(f"로그인 실패: {exc.read().decode('utf-8', 'ignore')}", file=sys.stderr)
        return 1

    mobile_token: str | None = None
    try:
        mobile_request = urllib.request.Request(
            f"{API_BASE}/api/mobile/auth/request",
            data=json.dumps({"phone": MOBILE_PHONE}).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(mobile_request) as response:
            challenge_token = json.loads(response.read().decode("utf-8"))["challenge_token"]
        mobile_verify = urllib.request.Request(
            f"{API_BASE}/api/mobile/auth/verify",
            data=json.dumps({"challenge_token": challenge_token, "verification_code": MOBILE_CODE}).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(mobile_verify) as response:
            mobile_token = json.loads(response.read().decode("utf-8"))["access_token"]
    except urllib.error.HTTPError as exc:
        print(f"모바일 로그인 실패: {exc.read().decode('utf-8', 'ignore')}", file=sys.stderr)
        return 1

    workers = fetch_json("/api/workers", token)
    work_journals = fetch_json("/api/site-operations/work-journals", token)
    common_tasks = fetch_json("/api/site-operations/common-tasks", token)
    templates = fetch_json("/api/checklists/templates", token)
    executions = fetch_json("/api/checklists/executions", token)
    documents = fetch_json("/api/safety-documents", token)

    paths: list[tuple[str, str, dict[str, str] | None]] = [
        ("관리자", "/login", None),
        ("관리자", "/dashboard", None),
        ("관리자", "/safety", None),
        ("관리자", "/safety/tbm", None),
        ("관리자", "/safety/educations", None),
        ("관리자", "/safety/notices", None),
        ("관리자", "/safety/work-instructions", None),
        ("관리자", "/safety/risk-assessments", None),
        ("관리자", "/safety/work-permits", None),
        ("관리자", "/safety/work-logs", None),
        ("관리자", "/safety/inspection-logs", None),
        ("관리자", "/safety/patrol-logs", None),
        ("관리자", "/safety/work-plans", None),
        ("관리자", "/approvals", None),
        ("관리자", "/site-access", None),
        ("관리자", "/site-access/messages", None),
        ("관리자", "/site-access/ppe", None),
        ("관리자", "/site-access/permissions", None),
        ("관리자", "/site-access/work-journal", None),
        ("관리자", "/site-access/common-tasks", None),
        ("관리자", "/hazard-reports", None),
        ("관리자", "/statistics", None),
        ("관리자", "/statistics/grade", None),
        ("관리자", "/safety-budget", None),
        ("관리자", "/admin-docs", None),
        ("모바일", "/m", {"safety_erp_mobile_token": mobile_token} if mobile_token else None),
    ]

    if documents:
        paths.append(("관리자", f"/safety/{documents[0]['id']}", None))
        paths.append(("관리자", f"/safety/new/{documents[0]['document_type']}", None))
    if workers:
        paths.append(("관리자", f"/site-access/{workers[0]['id']}", None))
    if work_journals:
        paths.append(("관리자", f"/site-access/work-journal/{work_journals[0]['id']}", None))
    if common_tasks:
        paths.append(("관리자", f"/site-access/common-tasks/{common_tasks[0]['id']}", None))
    if templates:
        paths.append(("관리자", f"/safety/checklists/templates/{templates[0]['id']}", None))
    if executions:
        paths.append(("관리자", f"/safety/checklists/executions/{executions[0]['id']}", None))

    has_error = False
    for audience, path, cookie_map in paths:
        try:
            status, html = fetch_html(path, token if audience == "관리자" else None, cookie_map)
        except urllib.error.HTTPError as exc:
            print(f"{audience}\t{path}\tHTTP {exc.code}")
            has_error = True
            continue
        page_error = bool(re.search(r"Application error|Internal Server Error|MongoDB is unavailable|Request failed", html))
        print(f"{audience}\t{path}\t{status}\t{'ERR' if page_error else 'OK'}\t{len(html)}")
        if page_error:
            has_error = True

    return 1 if has_error else 0


if __name__ == "__main__":
    raise SystemExit(main())
