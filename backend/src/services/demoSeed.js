// 데모 데이터(seed) — README "데모 체험하기"용
// - 고정 데모 분실물(예시 문장 그대로) + 고정 조회 코드를 넣는다
// - 체험으로 바뀐 상태를 되돌린다: 날짜를 실행일 기준 "지난주"로, 본 후보·숨긴 후보 비우기,
//   매칭 결과 중 최근 수집된 몇 건이 "새로 들어온 습득물"로 보이도록 마지막 확인 시각 조정
// 확인 기록이 분실물 기준이라 한 사람이 체험하면 다음 사람은 신규가 0건이 되므로, 서버 시작 때와 주기적으로 다시 실행한다
import { DEMO, demoCondition, viewedAtForNew } from '../rules/demoSeed.js'
import { todayKst } from '../rules/foundItemList.js'
import { withCodes } from '../rules/searchCondition.js'

/**
 * @param {{ repo: { upsertLostItem: Function, ensureLookupCode: Function, clearMarks: Function, setLastViewedAt: Function },
 *           matchResults: { scored: Function }, newCount?: number, now?: () => Date, log?: (msg: string) => void }} deps
 *   matchResults는 앱과 다른 인스턴스를 넘긴다 (상세 보정 없이 목록 점수로만 계산, 앱 캐시와 섞이지 않게)
 */
export function createDemoSeed({ repo, matchResults, newCount = 3, now = () => new Date(), log = console.warn }) {
  /** @returns {Promise<{ results: number, lastViewedAt: string|null }>} */
  async function run() {
    const id = DEMO.lostItemId
    const condition = withCodes(demoCondition(todayKst(now())))
    await repo.upsertLostItem({ id, rawText: DEMO.rawText, extracted: true, ...condition })
    if (!(await repo.ensureLookupCode(DEMO.lookupCode, id))) {
      log(`[demo] 조회 코드 ${DEMO.lookupCode}를 다른 분실물이 쓰고 있어 연결하지 못했어요`)
    }
    await repo.clearMarks(id)

    // 습득물이 아직 수집 전이면 결과가 없어 null → 다음 실행 때 다시 맞춘다
    const { entries } = await matchResults.scored(id, { refine: false })
    const lastViewedAt = viewedAtForNew(entries.map((e) => e.firstSeenAt), newCount)
    await repo.setLastViewedAt(id, lastViewedAt)
    return { results: entries.length, lastViewedAt }
  }

  return { run }
}

/**
 * 서버 시작 직후 한 번, 이후 intervalMs마다 run. 실패해도 다음 회차는 계속
 * @returns {{ stop: () => void }}
 */
export function startDemoSeedSchedule({ run, intervalMs, firstDelayMs = 3_000, log = console.log }) {
  let timer = null
  let stopped = false

  async function tick() {
    if (stopped) return
    try {
      const { results, lastViewedAt } = await run()
      log(`[demo] 데모 상태 되돌림: 매칭 결과 ${results}건, 마지막 확인 ${lastViewedAt ?? '없음'}`)
    } catch (err) {
      log(`[demo] 데모 상태 되돌리기 실패: ${err.message}`)
    }
    if (!stopped) schedule(intervalMs)
  }

  function schedule(ms) {
    timer = setTimeout(tick, ms)
    timer.unref?.()
  }

  schedule(firstDelayMs)
  return {
    stop() {
      stopped = true
      clearTimeout(timer)
    },
  }
}
