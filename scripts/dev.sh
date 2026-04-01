#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

export MONGODB_URI="${MONGODB_URI:-mongodb://127.0.0.1:27017}"
export MONGODB_DB_NAME="${MONGODB_DB_NAME:-safety_erp}"
export PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-http://127.0.0.1:8000}"
export NEXT_PUBLIC_API_BASE_URL="${NEXT_PUBLIC_API_BASE_URL:-http://127.0.0.1:8000}"

if [[ ! -d ".venv" ]]; then
  echo ".venv 가 없습니다. 먼저 python3 -m venv .venv 로 가상환경을 만들어 주세요."
  exit 1
fi

if [[ ! -d "node_modules" ]]; then
  echo "node_modules 가 없습니다. 먼저 npm install 을 실행해 주세요."
  exit 1
fi

check_port() {
  local port="$1"
  if lsof -iTCP:"$port" -sTCP:LISTEN -n -P >/dev/null 2>&1; then
    echo "포트 $port 가 이미 사용 중입니다. 기존 dev 서버를 종료한 뒤 다시 실행해 주세요."
    lsof -iTCP:"$port" -sTCP:LISTEN -n -P || true
    exit 1
  fi
}

check_port 8000
check_port 3000

cleanup() {
  if [[ -n "${API_PID:-}" ]] && kill -0 "$API_PID" 2>/dev/null; then
    kill "$API_PID" 2>/dev/null || true
  fi
  if [[ -n "${WEB_PID:-}" ]] && kill -0 "$WEB_PID" 2>/dev/null; then
    kill "$WEB_PID" 2>/dev/null || true
  fi
}

trap cleanup EXIT INT TERM

echo "Starting API on http://127.0.0.1:8000"
npm run dev:api &
API_PID=$!

echo "Starting Web on http://127.0.0.1:3000"
npm run dev:web &
WEB_PID=$!

wait "$API_PID" "$WEB_PID"
