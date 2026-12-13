import { describe, expect, it, vi } from 'vitest'
import { DEMO } from '../src/rules/demoSeed.js'
import { createDemoSeed, startDemoSeedSchedule } from '../src/services/demoSeed.js'

const NOW = () => new Date('2026-12-13T03:00:00Z') // KST 2026-12-13(일) 12:00

function fakeRepo({ codeOk = true } = {}) {
  return {
    upsertLostItem: vi.fn(async () => {}),
    ensureLookupCode: vi.fn(async () => codeOk),
    clearMarks: vi.fn(async () => {}),
    setLastViewedAt: vi.fn(async () => {}),
  }
}

const scoredWith = (firstSeenAts) => ({
  scored: vi.fn(async () => ({ condition: {}, entries: firstSeenAts.map((firstSeenAt) => ({ result: {}, firstSeenAt })) })),
})

describe('createDemoSeed.run', () => {
  it('데모 분실물·조회 코드를 넣고, 본·숨긴 후보를 비우고, 최근 n건이 신규로 보이게 한다', async () => {
    const repo = fakeRepo()
    const matchResults = scoredWith(['2026-12-12 10:00:00', '2026-12-13 11:00:00', '2026-12-11 09:00:00'])
    const seed = createDemoSeed({ repo, matchResults, newCount: 2, now: NOW })

    const result = await seed.run()

    expect(repo.upsertLostItem).toHaveBeenCalledWith(
      expect.objectContaining({
        id: DEMO.lostItemId,
        rawText: DEMO.rawText,
        extracted: true,
        itemName: '에어팟',
        prdtClNm: '전자기기',
        prdtClCd: 'PRG000',
        region: '서울',
        lctCd: 'LCA000',
        dateFrom: '2026-11-30',
        dateTo: '2026-12-06',
      }),
    )
    expect(repo.ensureLookupCode).toHaveBeenCalledWith(DEMO.lookupCode, DEMO.lostItemId)
    expect(repo.clearMarks).toHaveBeenCalledWith(DEMO.lostItemId)
    expect(matchResults.scored).toHaveBeenCalledWith(DEMO.lostItemId, { refine: false })
    expect(repo.setLastViewedAt).toHaveBeenCalledWith(DEMO.lostItemId, '2026-12-12 09:59:59')
    expect(result).toEqual({ results: 3, lastViewedAt: '2026-12-12 09:59:59' })
  })

  it('분실물을 넣은 뒤에 매칭 결과를 계산한다', async () => {
    const order = []
    const repo = fakeRepo()
    repo.upsertLostItem.mockImplementation(async () => void order.push('upsert'))
    const matchResults = { scored: vi.fn(async () => (order.push('scored'), { entries: [] })) }
    await createDemoSeed({ repo, matchResults, now: NOW }).run()
    expect(order).toEqual(['upsert', 'scored'])
  })

  it('습득물이 아직 없으면 마지막 확인 시각을 비운다', async () => {
    const repo = fakeRepo()
    const result = await createDemoSeed({ repo, matchResults: scoredWith([]), now: NOW }).run()
    expect(repo.setLastViewedAt).toHaveBeenCalledWith(DEMO.lostItemId, null)
    expect(result).toEqual({ results: 0, lastViewedAt: null })
  })

  it('조회 코드를 다른 분실물이 쓰고 있으면 경고만 하고 계속한다', async () => {
    const repo = fakeRepo({ codeOk: false })
    const log = vi.fn()
    await createDemoSeed({ repo, matchResults: scoredWith([]), now: NOW, log }).run()
    expect(log).toHaveBeenCalledWith(expect.stringContaining(DEMO.lookupCode))
    expect(repo.setLastViewedAt).toHaveBeenCalled()
  })
})

describe('startDemoSeedSchedule', () => {
  it('처음 한 번 뒤 주기마다 실행하고, 실패해도 계속한다', async () => {
    vi.useFakeTimers()
    try {
      const run = vi
        .fn()
        .mockRejectedValueOnce(new Error('DB 연결 실패'))
        .mockResolvedValue({ results: 1, lastViewedAt: '2026-12-13 10:00:00' })
      const log = vi.fn()
      const schedule = startDemoSeedSchedule({ run, intervalMs: 60_000, firstDelayMs: 1_000, log })

      await vi.advanceTimersByTimeAsync(1_000)
      expect(run).toHaveBeenCalledTimes(1)
      expect(log).toHaveBeenLastCalledWith(expect.stringContaining('실패'))

      await vi.advanceTimersByTimeAsync(60_000)
      expect(run).toHaveBeenCalledTimes(2)

      schedule.stop()
      await vi.advanceTimersByTimeAsync(120_000)
      expect(run).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })
})
