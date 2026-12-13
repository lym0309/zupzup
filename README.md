# 줍줍 (zupzup)
오픈소스 소프트웨어 설계 및 실습 **Team04 · 팀 줍줍**의 레포지토리

**줍줍: 자연어 기반 분실물 매칭 서비스** — 분실물의 특징을 자연어로 입력하면 경찰청 습득물 데이터에서 비슷한 물건을 찾아 매칭 점수순으로 보여주는 웹 앱

## 데모 체험하기
**배포 주소:** https://zupzup-ten.vercel.app

회원가입 없이 바로 써 볼 수 있어요. 아래 순서대로 따라 하면 약 4분 걸립니다.

| | 할 일 | 보이는 화면 | 시간 |
|---|---|---|---|
| 1 | 메인 입력칸에 예시 문장을 넣고 **찾아보기** | 메인 (`/`) | 30초 |
| 2 | AI가 뽑은 물품·색상·지역·날짜를 확인하고, 틀린 부분은 눌러서 고친 뒤 **이 조건으로 찾기** | 조건 확인 (`/confirm/…`) | 30초 |
| 3 | 매칭 점수가 높은 순서로 나온 습득물과 항목별 점수(분류·색상·날짜·지역) 확인 | 매칭 결과 (`/results/…`) | 1분 |
| 4 | 결과 하나에서 **상세 보기** → 보관장소·전화·지도 확인 | 습득물 상세 (`/items/…`) | 30초 |
| 5 | 데모 링크로 마지막 확인 이후 **새로 들어온 습득물** 확인 | 신규 습득물 (`/results/…?new=1`) | 30초 |
| 6 | 왼쪽 메뉴 **조회 코드로 열기**에 데모 조회 코드를 넣고 **열기** → 저장해 둔 검색 다시 열기 | 검색 기록 (`/history?code=`) | 30초 |
| 7 | 왼쪽 메뉴 **전체 습득물**에서 검색어·분류·색상·지역·기간으로 둘러보기 | 전체 습득물 (`/browse`) | 30초 |

**체험에 쓰는 값**
- 예시 문장: `지난주에 강남역에서 검은색 에어팟을 잃어버렸어요`
- 데모 조회 코드: `FND-ZUPZ-UP`
- 신규 습득물 데모 링크: https://zupzup-ten.vercel.app/results/zupzupDemoAirpod?new=1

> - 습득물은 경찰청 API에서 최근 30일치를 자동으로 수집해요. 그래서 데모 분실물의 날짜는 실행일 기준으로 맞춰져 있어요.
> - 데모 분실물은 10분마다 처음 상태로 돌아가요. 앞사람이 체험해서 새 습득물이 0건으로 보이면 잠시 뒤 다시 열어 주세요.
> - AI 조건 추출이 늦거나 실패하면 **조건을 직접 골라주세요** 화면으로 넘어가요. 물품·색상·지역·날짜만 고르면 같은 흐름으로 이어져요.
> - 매칭 점수는 조건이 얼마나 비슷한지를 나타낸 값이에요. 실제 본인 물건인지는 보관장소에서 확인해야 해요.

## 기술 스택
| 영역 | 기술 |
|---|---|
| Frontend | React + Vite (JavaScript), react-router → Vercel |
| Backend | Express 5 (JavaScript), mysql2 → Docker → AWS EC2 |
| DB | MySQL 8.4 |
| Test | Vitest, supertest |
| 외부 API | 경찰청 습득물정보 조회 서비스 (공공데이터포털) |

## 폴더 구조
```
front/      React 앱
backend/    Express API 서버
mysql/      MySQL 설정 (메모리 절약)
docs/       협업 규칙 (CONTRIBUTING.md)
docker-compose.yml
```

## 로컬 실행
**필요:** Node.js 22 이상, Docker

```bash
# 1. 환경변수
cp .env.example .env                  # docker compose 용
cp backend/.env.example backend/.env  # 백엔드 로컬 실행용 (DB 비밀번호를 위와 맞추기)

# 2. DB 실행
docker compose up -d mysql

# 3. 백엔드
cd backend && npm install && npm run migrate && npm run dev     # http://localhost:3000

# 4. 프론트 (새 터미널)
cd front && npm install && npm run dev       # http://localhost:5173
```
화면 하단에 **"서버 연결됨 · DB 연결됨"**이 보이면 세팅 완료입니다.

> 3306 포트가 이미 사용 중이면 루트 `.env`의 `DB_HOST_PORT`와 `backend/.env`의 `DB_PORT`를 같은 값(예: 3307)으로 바꾸세요.

### Docker로 백엔드까지 한 번에
```bash
docker compose up -d --build
curl localhost:3000/api/health
```

## 협업 규칙
[docs/CONTRIBUTING.md](docs/CONTRIBUTING.md)
