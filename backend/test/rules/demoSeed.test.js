import { describe, expect, it } from 'vitest'
import { DEMO, demoCondition, lastWeek, oneSecondBefore, viewedAtForNew } from '../../src/rules/demoSeed.js'
import { isLookupCode } from '../../src/rules/lookupCode.js'
import { isSearchable, sanitizeCondition } from '../../src/rules/searchCondition.js'
import { LOST_ITEM_ID } from '../../src/services/lostItems.js'

describe('DEMO 고정 값', () => {
  it('분실물 ID와 조회 코드가 서비스 형식에 맞다', () => {
    expect(LOST_ITEM_ID.test(DEMO.lostItemId)).toBe(true)
    expect(isLookupCode(DEMO.lookupCode)).toBe(true)
  })
})

describe('lastWeek', () => {
  it('지난주 월요일 ~ 일요일', () => {
    expect(lastWeek('2026-12-13')).toEqual({ dateFrom: '2026-11-30', dateTo: '2026-12-06' }) // 일요일
    expect(lastWeek('2026-12-14')).toEqual({ dateFrom: '2026-12-07', dateTo: '2026-12-13' }) // 월요일
    expect(lastWeek('2026-12-16')).toEqual({ dateFrom: '2026-12-07', dateTo: '2026-12-13' }) // 수요일
  })
})

describe('demoCondition', () => {
  it('검증 규칙을 통과하고 바로 검색할 수 있다', () => {
    const condition = demoCondition('2026-12-13')
    const { errors } = sanitizeCondition(condition)
    expect(errors).toEqual([])
    expect(isSearchable(condition)).toBe(true)
  })
})

describe('oneSecondBefore', () => {
  it('1초 전', () => {
    expect(oneSecondBefore('2026-12-13 10:00:00')).toBe('2026-12-13 09:59:59')
    expect(oneSecondBefore('2026-12-13 10:20:31')).toBe('2026-12-13 10:20:30')
  })
  it('자정이면 전날', () => {
    expect(oneSecondBefore('2026-12-01 00:00:00')).toBe('2026-11-30 23:59:59')
  })
})

describe('viewedAtForNew', () => {
  const times = ['2026-12-10 09:00:00', '2026-12-13 08:00:00', null, '2026-12-12 07:00:00', '2026-12-11 06:00:00']

  it('최근 수집된 n번째 결과의 1초 전 → 그 이후 n건이 신규', () => {
    const at = viewedAtForNew(times, 3)
    expect(at).toBe('2026-12-11 05:59:59')
    expect(times.filter((t) => t && t > at)).toHaveLength(3)
  })
  it('결과가 n건보다 적으면 모두 신규', () => {
    expect(viewedAtForNew(times, 10)).toBe('2026-12-10 08:59:59')
  })
  it('결과가 없으면 null', () => {
    expect(viewedAtForNew([], 3)).toBeNull()
    expect(viewedAtForNew([null], 3)).toBeNull()
  })
})
