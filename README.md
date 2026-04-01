# 대한안전산업연구원 현장 안전관리 포털

대한안전산업연구원 브랜드 기준의 건설 현장 안전관리 포털 프로젝트입니다.  
현재 버전은 `FastAPI + Next.js + MongoDB` 기반의 문서 실작성 버전으로, 관리자 포털과 근로자 모바일 웹을 함께 포함합니다.

## Included

- 관리자 포털
  - `/login`
  - `/dashboard`
  - `/safety`
  - `/safety/new/tbm`
  - `/safety/new/risk_assessment`
  - `/safety/new/work_permit`
  - `/safety/[documentId]`
  - `/site-access`
  - `/approvals`
- 근로자 모바일
  - `/m`
  - 휴대폰 번호 기반 본인 확인
  - QR/링크 기반 진입
  - 끝 4자리 검증
  - TBM/교육 실서명
  - 출근 체크
  - 위험신고
- FastAPI API
  - 관리자 로그인/JWT
  - 근로자 모바일 인증
  - MongoDB 시드 데이터
  - 안전문서 CRUD
  - 제출/승인/반려
  - 출입자/출역
  - TBM/교육 서명 기록 및 서명 이미지
  - 모바일 진입 세션/문자 발송
  - 위험신고
  - AI 초안/추천 API
  - 모바일 뷰 API
  - 문서 작성 보조 히스토리/섹션 복사 API

## Run

### 0. One Command Start

```bash
npm run dev
```

- 웹: `http://localhost:3000`
- API: `http://127.0.0.1:8000`
- 기본값
  - `MONGODB_URI=mongodb://127.0.0.1:27017`
  - `MONGODB_DB_NAME=safety_erp`
  - `PUBLIC_BASE_URL=http://127.0.0.1:8000`
  - `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`

### 1. Web

```bash
npm install
npm run dev:web
```

기본 주소: `http://localhost:3000`

### 2. API

```bash
python3 -m venv .venv
. .venv/bin/activate
pip install -r apps/api/requirements.txt
export MONGODB_URI='mongodb://localhost:27017'
export MONGODB_DB_NAME='safety_erp'
export PUBLIC_BASE_URL='http://localhost:8000'
export SEND_MOBILE_SMS='0'
export GEMINI_MODEL='gemini-2.5-flash'
npm run dev:api
```

기본 주소: `http://localhost:8000`

헬스체크: `http://localhost:8000/health`

## Notes

- 웹은 실제 API 연결을 전제로 동작합니다.
- 웹 실행 전에 아래 값을 지정하면 됩니다.

```bash
export NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
export NEXT_PUBLIC_APP_BASE_URL=http://localhost:3000
```

- 개발용 관리자 계정:

```text
admin@si-safer.local
Safer!2026
```

- 기본 근로자 모바일 테스트:

```text
휴대폰: 010-6677-2804
인증값: 끝 4자리 2804
```

- 관리자 화면에서 `/site-access`로 가면 근로자별 모바일 링크 발급, QR 확인, 문자 발송이 가능합니다.
- 핵심 문서 6종 신규 작성 화면에서는 최근 문서 복사, 섹션 불러오기, AI 초안 생성 패널을 사용할 수 있습니다.
- TBM 또는 교육 문서 상세(`/safety/[documentId]`)에서는 서명 현황, 링크 발급, 미서명자 문자 발송을 할 수 있습니다.
- 서명 이미지는 기본적으로 `apps/api/storage/signatures` 아래에 저장되고 `/media/signatures/...`로 제공됩니다.
- 클라이언트 전수 점검은 아래 명령으로 실행할 수 있습니다.

```bash
npm run audit:client
```

- NCP SENS 문자 발송을 실제로 쓰려면 아래 값을 설정하세요.

```bash
export SEND_MOBILE_SMS='1'
export NCP_SENS_SERVICE_ID='...'
export NCP_SENS_ACCESS_KEY='...'
export NCP_SENS_SECRET_KEY='...'
export NCP_SENS_SENDER='01012345678'
```

- Gemini 기반 문서 작성 보조를 쓰려면 아래 값을 추가로 설정하세요.

```bash
export GEMINI_API_KEY='...'
export GEMINI_MODEL='gemini-2.5-flash'
```

- Python 3.14 환경 기준으로 `pydantic==2.12.5`를 사용합니다.
# safety-erp
