// 데모 데이터(seed) 계산 규칙. 모두 순수 함수
// 배포 서버에서 README 데모 체험 순서를 따라 할 수 있게 고정 분실물·조회 코드를 두고,
// 체험할 때마다 바뀌는 상태(마지막 확인 시각 등)를 주기적으로 되돌린다 (services/demoSeed.js)
import { addDays, daysBetween } from './foundItemList.js'

// README "체험에 쓰는 값"과 같아야 한다. 바꾸면 README도 같이 바꿀 것
export const DEMO = {
  lostItemId: 'zupzupDemoAirpod', // 16자 (A-Z a-z 0-9 - _)
  lookupCode: 'FND-ZUPZ-UP', // 0/O·1/I 없는 FND-XXXX-XX
  rawText: '지난주에 강남역에서 검은색 에어팟을 잃어버렸어요',
}

const A_MONDAY = '2024-01-01' // 요일 계산 기준

/** 지난주 월요일 ~ 일요일 (Gemini 추출 규칙의 "지난주"와 같음) */
export function lastWeek(today) {
  const weekday = ((daysBetween(A_MONDAY, today) % 7) + 7) % 7 // 월 0 ~ 일 6
  const thisMonday = addDays(today, -weekday)
  return { dateFrom: addDays(thisMonday, -7), dateTo: addDays(thisMonday, -1) }
}

/** 예시 문장을 Gemini가 추출한 것과 같은 조건 (날짜는 실행일 기준) */
export function demoCondition(today) {
  return {
    itemName: '에어팟',
    prdtClNm: '전자기기',
    clrNm: '검정',
    region: '서울',
    ...lastWeek(today),
    brand: null,
    feature: null,
  }
}

/** DB 시각 문자열 'YYYY-MM-DD HH:MM:SS'에서 1초 전 */
export function oneSecondBefore(dbTime) {
  const [ymd, hms] = dbTime.split(' ')
  const [h, m, s] = hms.split(':').map(Number)
  let total = h * 3600 + m * 60 + s - 1
  let day = ymd
  if (total < 0) {
    total += 86_400
    day = addDays(ymd, -1)
  }
  const pad = (n) => String(n).padStart(2, '0')
  return `${day} ${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`
}

/**
 * 신규 후보가 newCount건쯤 보이게 하는 "마지막 확인 시각"
 * 신규 = 마지막 확인 이후 처음 수집된 매칭 결과 → 가장 최근에 수집된 newCount번째 결과의 1초 전으로 둔다
 * (같은 시각에 수집된 결과가 더 있으면 그만큼 더 보인다)
 * @param {(string|null)[]} firstSeenAts  매칭 결과들의 처음 수집 시각
 * @returns {string|null} 매칭 결과가 없으면 null
 */
export function viewedAtForNew(firstSeenAts, newCount) {
  const times = firstSeenAts.filter(Boolean).sort().reverse()
  if (times.length === 0) return null
  return oneSecondBefore(times[Math.min(newCount, times.length) - 1])
}
