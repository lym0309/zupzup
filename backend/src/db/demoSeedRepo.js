// 데모 데이터(seed) 저장: 고정 데모 분실물·조회 코드를 넣고, 체험으로 바뀐 상태를 되돌린다
import { CONDITION_FIELDS } from '../rules/searchCondition.js'

const COLUMNS = {
  itemName: 'item_name',
  prdtClNm: 'prdt_cl_nm',
  prdtClCd: 'prdt_cl_cd',
  clrNm: 'clr_nm',
  region: 'region',
  lctCd: 'lct_cd',
  dateFrom: 'date_from',
  dateTo: 'date_to',
  brand: 'brand',
  feature: 'feature',
}
const FIELDS = [...CONDITION_FIELDS, 'prdtClCd', 'lctCd']

export function createDemoSeedRepo(pool) {
  /** 데모 분실물을 넣거나, 이미 있으면 원문·조건을 덮어쓴다 */
  async function upsertLostItem(item) {
    const columns = ['id', 'raw_text', 'extracted', ...FIELDS.map((f) => COLUMNS[f])]
    const values = [item.id, item.rawText, item.extracted, ...FIELDS.map((f) => item[f] ?? null)]
    await pool.execute(
      `INSERT INTO lost_items (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')}) AS new
       ON DUPLICATE KEY UPDATE ${columns
         .slice(1)
         .map((c) => `${c} = new.${c}`)
         .join(', ')}`,
      values,
    )
  }

  /**
   * 고정 조회 코드 연결. 이 분실물에 다른 코드가 있으면 지우고 고정 코드로
   * @returns {Promise<boolean>} 고정 코드가 이 분실물을 가리키는지 (다른 분실물이 먼저 쓰고 있으면 false)
   */
  async function ensureLookupCode(code, lostItemId) {
    await pool.execute('DELETE FROM lookup_codes WHERE lost_item_id = ? AND code <> ?', [lostItemId, code])
    await pool.execute('INSERT IGNORE INTO lookup_codes (code, lost_item_id) VALUES (?, ?)', [code, lostItemId])
    const [rows] = await pool.execute('SELECT lost_item_id FROM lookup_codes WHERE code = ?', [code])
    return rows[0]?.lost_item_id === lostItemId
  }

  /** 체험 중 "상세 보기"로 본 후보, "내 물건이 아니에요"로 숨긴 후보 비우기 */
  async function clearMarks(lostItemId) {
    await pool.execute('DELETE FROM seen_items WHERE lost_item_id = ?', [lostItemId])
    await pool.execute('DELETE FROM hidden_items WHERE lost_item_id = ?', [lostItemId])
  }

  /** 마지막 확인 시각을 그대로 덮어쓴다 (markViewed와 달리 이전 시각으로 되돌릴 수 있음) */
  async function setLastViewedAt(lostItemId, viewedAt) {
    await pool.execute('UPDATE lost_items SET last_viewed_at = ? WHERE id = ?', [viewedAt, lostItemId])
  }

  return { upsertLostItem, ensureLookupCode, clearMarks, setLastViewedAt }
}
