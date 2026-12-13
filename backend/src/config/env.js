import 'dotenv/config'

// 환경변수를 한 곳에서 읽고 기본값을 정한다.
// 다른 파일에서는 process.env 대신 이 객체를 사용할 것
const toList = (value) =>
  (value ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
// 숫자 환경변수. 비었거나 숫자가 아니면 기본값, 범위를 넘으면 범위 안으로
const toNumber = (value, fallback, min, max) => {
  const n = value === undefined || value === '' ? NaN : Number(value)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3000),
  // 허용할 프론트 주소 (쉼표로 구분). 예: http://localhost:5173,https://oss-team04.vercel.app
  corsOrigins: toList(process.env.CORS_ORIGIN ?? 'http://localhost:5173'),

  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'oss',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'zupzup',
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT ?? 5),
  },

  // 경찰청 습득물 API는 두 종류: 경찰관서 습득물 / 포털기관(지하철·공항·대학 등 공공기관) 습득물
  policeApi: {
    baseUrl:
      process.env.POLICE_API_BASE_URL ??
      'https://apis.data.go.kr/1320000/LosfundInfoInqireService',
    serviceKey: process.env.POLICE_API_KEY ?? '',
  },
  portalApi: {
    baseUrl:
      process.env.POLICE_PT_API_BASE_URL ??
      'https://apis.data.go.kr/1320000/LosPtfundInfoInqireService',
    serviceKey: process.env.POLICE_PT_API_KEY ?? '',
  },

  // 습득물 주기 수집 (services/collector.js)
  collect: {
    enabled: process.env.COLLECT_ENABLED !== 'false', // false면 서버에서 자동 수집 안 함 (npm run collect는 가능)
    intervalMinutes: toNumber(process.env.COLLECT_INTERVAL_MINUTES, 60, 10, 24 * 60), // 수집이 끝난 뒤 다음 수집까지
    days: toNumber(process.env.COLLECT_DAYS, 30, 1, 90), // 하루 한 번 전체 수집 기간 (오늘 포함)
    recentDays: toNumber(process.env.COLLECT_RECENT_DAYS, 3, 1, 30), // 그 사이 매 회차 수집 기간
  },

  // 데모 데이터 (services/demoSeed.js). 고정 데모 분실물·조회 코드를 넣고 체험 상태를 주기적으로 되돌린다
  demo: {
    enabled: process.env.DEMO_SEED !== 'false', // false면 seed 안 함
    resetMinutes: toNumber(process.env.DEMO_RESET_MINUTES, 10, 1, 24 * 60), // 체험 상태를 되돌리는 주기
    newCount: toNumber(process.env.DEMO_NEW_COUNT, 3, 1, 20), // "새로 들어온 습득물"로 보일 건수 (최소)
  },

  // 카카오 로컬 API (보관기관 좌표 검색). 없으면 지도 좌표 없이 동작
  kakao: {
    restApiKey: process.env.KAKAO_REST_API_KEY ?? '',
  },

  // Gemini (분실물 문장 → 검색 조건 추출). 키가 없으면 추출 없이 3b(직접 고르기)로
  gemini: {
    apiKey: process.env.GEMINI_API_KEY ?? '',
    // 앞에서부터 시도할 모델 (쉼표로 구분). 앞 모델이 실패(503 과부하 등)하면 다음 모델
    models: toList(process.env.GEMINI_MODELS || 'gemini-flash-lite-latest,gemini-3.5-flash-lite,gemini-3.1-flash-lite'),
    // 추출 전체 제한 시간. 넘으면 추출 없이 직접 고르기(3b)로
    timeoutMs: toNumber(process.env.GEMINI_TIMEOUT_MS, 12_000, 1_000, 60_000),
  },
}
