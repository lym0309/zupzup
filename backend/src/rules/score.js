// 매칭 점수 (순수 함수). 매칭 결과(1a)와 신규 후보(6a, @kwonminsooo)가 같이 쓴다.
//
// 조건별 0~100, 정보가 없으면 null(화면에서 "정보 없음", 종합 점수 계산에서 제외)
// 종합 = 정보가 있는 조건만 가중 평균 (초안 가중치: 분류 35 · 색상 20 · 날짜 25 · 지역 20)
// 분류 점수에는 물품명(itemName)도 반영한다: 분실물 조건의 분류는 대분류 이름만 들어오기 때문
import { colorFamily, isSimilarColor } from './colors.js'
import { majorCategory } from './foundItemCodes.js'
import { daysBetween } from './foundItemList.js'

export const WEIGHTS = { category: 35, color: 20, date: 25, region: 20 }
export const MIN_SCORE = 40 // 이 점수 미만은 결과에서 뺀다

const subCategory = (prdtClNm = '') => (prdtClNm.includes('>') ? prdtClNm.split('>')[1].trim() : '')

/** 물품명 → 비교할 단어 ("무선이어폰 케이스" → ["무선이어폰", "케이스"]). 2글자 이상, 중복 제거, 최대 5개 */
export function nameKeywords(itemName = '') {
  return [...new Set((itemName ?? '').split(/\s+/).filter((w) => w.length >= 2))].slice(0, 5)
}

/**
 * 물품명 단어 중 하나라도 습득물 이름(fdPrdtNm)이나 소분류에 들어 있는지 (대소문자 무시)
 * @returns {boolean|null} 물품명이 없으면 null
 */
export function nameMatches(itemName, fdPrdtNm = '', itemClNm = '') {
  const words = nameKeywords(itemName).map((w) => w.toLowerCase())
  if (words.length === 0) return null
  const haystack = `${fdPrdtNm ?? ''} ${subCategory(itemClNm ?? '')}`.toLowerCase()
  return words.some((w) => haystack.includes(w))
}

/**
 * 분류: 대분류 일치 + 물품명 일치 100 / 대분류만 일치 55 / 불일치 0
 * 분실물 조건의 분류는 대분류 이름(예: "전자기기")만 들어와서 물품명으로 가른다.
 * - 물품명 일치: 물품명 단어가 습득물 이름(fdPrdtNm)이나 소분류(prdtClNm의 ">" 뒤)에 있음
 * - 물품명이 없으면: 소분류를 골랐으면 소분류 비교(100/55), 대분류만 골랐으면 대분류 일치로 100
 * - 분류 조건이 없으면: 물품명이 맞으면 100, 아니면 정보 없음(null)
 */
export function categoryScore(conditionClNm, itemClNm, itemName = null, fdPrdtNm = '') {
  const named = nameMatches(itemName, fdPrdtNm, itemClNm)
  if (!conditionClNm) return named ? 100 : null
  if (!itemClNm) return null
  if (majorCategory(conditionClNm) !== majorCategory(itemClNm)) return 0
  const wantSub = subCategory(conditionClNm)
  const subMatched = Boolean(wantSub) && wantSub === subCategory(itemClNm)
  if (named !== null) return named || subMatched ? 100 : 55
  if (!wantSub) return 100
  return subMatched ? 100 : 55
}

/**
 * 색상: 같은 계열 100 / 비슷한 계열 60 / 다른 계열 10
 * 습득물 색이 "기타"(미분류)면 비교할 수 없어 null
 */
export function colorScore(conditionClr, itemClrNm) {
  if (!conditionClr || !itemClrNm) return null
  const want = colorFamily(conditionClr)
  const got = colorFamily(itemClrNm)
  if (want === '기타' || got === '기타') return null
  if (want === got) return 100
  return isSimilarColor(want, got) ? 60 : 10
}

/**
 * 날짜: 분실 기간 안(또는 당일) 100, 하루 뒤 95, 이후 하루마다 8점씩 감점
 * 분실일보다 먼저 습득된 건 내 물건일 가능성이 낮다: 하루 전 50(날짜 착오 감안), 그 이전 10
 */
export function dateScore(dateFrom, dateTo, fdYmd) {
  if (!dateFrom || !fdYmd) return null
  const to = dateTo || dateFrom
  if (fdYmd < dateFrom) return daysBetween(fdYmd, dateFrom) === 1 ? 50 : 10
  if (fdYmd <= to) return 100
  const gap = daysBetween(to, fdYmd)
  if (gap === 1) return 95
  return Math.max(0, 95 - (gap - 1) * 8)
}

// "서울 강남구 역삼역" → ["강남", "역삼"] (시·도 이름과 1글자는 빼고, 구·역·동 같은 끝말은 떼고 비교)
const PROVINCES = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)/
export function regionKeywords(region = '') {
  return region
    .split(/[\s,·]+/)
    .map((w) => w.replace(PROVINCES, '').replace(/(특별시|광역시|특별자치시|특별자치도|도|시|군|구|동|역|읍|면)$/, ''))
    .filter((w) => w.length >= 2)
}

/** "서울 강남구" → "서울" (시·도 이름이 없으면 null) */
export function provinceOf(region = '') {
  return region?.trim().match(PROVINCES)?.[1] ?? null
}

/**
 * 수집 때 시·도를 정하지 못한 습득물(region NULL, 대부분 광주·전남 LCG000)의 시·도를
 * 보관장소·습득장소·기관명 앞의 시·도 이름으로 추정한다. "광주송정역(한국철도공사)" → "광주"
 * - 시·도 이름 바로 뒤가 "대"면 학교·역 이름일 수 있어 추정하지 않는다 (광주대학교, 서울대입구역, 세종대왕…)
 * - 어디에도 없으면 null
 * @param {{ depPlace?: string, fdPlace?: string, orgNm?: string }} item
 */
export function provinceFromPlace(item) {
  for (const place of [item.depPlace, item.fdPlace, item.orgNm]) {
    const name = place?.trim() ?? ''
    const province = provinceOf(name)
    if (province && name[province.length] !== '대') return province
  }
  return null
}

/**
 * 지역
 * - 장소(보관장소·습득장소·기관명)에 사용자가 적은 구·역 등 키워드가 있으면 100
 * - 같은 시·도: 사용자가 시·도만 골랐으면 100 (더 자세히 비교할 수 없음), 구·역까지 적었으면 60
 * - 다른 시·도 10
 * - 습득물 시·도를 모르면 장소 이름으로 추정 (provinceFromPlace)
 * - 사용자 지역이 없거나 습득물 시·도를 끝내 모르면 null (정보 없음)
 * @param {{ region?: string|null }} condition
 * @param {{ depPlace?: string, fdPlace?: string, orgNm?: string, region?: string|null }} item  region: 습득물 시·도 (수집 시 저장)
 * @param {{ sameProvince?: boolean }} [opts]  시·도가 같은지 이미 알 때 (예: 지역 코드로 걸러 받은 목록)
 */
export function regionScore(condition, item, opts = {}) {
  if (!condition.region) return null
  const keywords = regionKeywords(condition.region)
  const places = [item.depPlace, item.fdPlace, item.orgNm].filter(Boolean).join(' ')
  if (keywords.length > 0 && keywords.some((k) => places.includes(k))) return 100

  const province = provinceOf(condition.region)
  const itemProvince = item.region || provinceFromPlace(item)
  const sameProvince = opts.sameProvince ?? (province && itemProvince ? itemProvince === province : null)
  if (sameProvince === null) return null
  if (!sameProvince) return 10
  return keywords.length > 0 ? 60 : 100
}

/**
 * 습득물 하나의 매칭 점수
 * @param {{ itemName?: string, prdtClNm?: string, clrNm?: string, region?: string, dateFrom: string, dateTo?: string }} condition
 *   SearchCondition (front/src/shared/types.js) 중 점수에 쓰는 값
 * @param {{ fdPrdtNm?: string, prdtClNm: string, clrNm: string, fdYmd: string, depPlace?: string, fdPlace?: string, orgNm?: string }} item
 * @param {{ sameProvince?: boolean }} [opts]
 * @returns {{ score: number, tags: { key: 'category'|'color'|'date'|'region', score: number|null }[] }}
 */
export function scoreItem(condition, item, opts = {}) {
  const tags = [
    { key: 'category', score: categoryScore(condition.prdtClNm, item.prdtClNm, condition.itemName, item.fdPrdtNm) },
    { key: 'color', score: colorScore(condition.clrNm, item.clrNm) },
    { key: 'date', score: dateScore(condition.dateFrom, condition.dateTo, item.fdYmd) },
    { key: 'region', score: regionScore(condition, item, opts) },
  ]
  const known = tags.filter((t) => t.score !== null)
  const weight = known.reduce((sum, t) => sum + WEIGHTS[t.key], 0)
  const score = weight === 0 ? 0 : Math.round(known.reduce((sum, t) => sum + t.score * WEIGHTS[t.key], 0) / weight)
  return { score, tags }
}
