import { describe, expect, it } from 'vitest'
import { EXAMPLES, canSubmit, charCount, exampleText, objectParticle, shortInputHint } from '../src/pages/main/mainInput.js'

describe('canSubmit', () => {
  it('공백 제외 5자 이상이면 true', () => {
    expect(canSubmit('버스 지갑요')).toBe(true)
    expect(canSubmit('지 갑 요')).toBe(false) // 공백 빼면 3자
    expect(canSubmit('     ')).toBe(false)
    expect(canSubmit('')).toBe(false)
  })

  it('500자를 넘으면 false (앞뒤 공백은 빼고 셈)', () => {
    expect(canSubmit('가'.repeat(500))).toBe(true)
    expect(canSubmit(`  ${'가'.repeat(500)}\n`)).toBe(true)
    expect(canSubmit('가'.repeat(501))).toBe(false)
  })
})

describe('charCount', () => {
  it('공백·줄바꿈은 세지 않는다', () => {
    expect(charCount('빨간 우산\n')).toBe(4)
  })
})

describe('shortInputHint', () => {
  it('비어 있으면 안내하지 않는다', () => {
    expect(shortInputHint('')).toBe(null)
    expect(shortInputHint('   \n ')).toBe(null)
  })

  it('5자 미만이면 공백 뺀 글자 수와 함께 안내', () => {
    expect(shortInputHint('빨간 우산')).toBe('공백을 빼고 5자 이상 입력해 주세요 (지금 4자)')
    expect(shortInputHint(' 지 갑 ')).toBe('공백을 빼고 5자 이상 입력해 주세요 (지금 2자)')
  })

  it('찾아볼 수 있는 길이면 안내하지 않는다', () => {
    expect(shortInputHint('버스 지갑요')).toBe(null)
    expect(shortInputHint(exampleText(EXAMPLES[0]))).toBe(null)
  })

  it('글자를 썼는데 찾아볼 수 없으면 항상 안내가 있다', () => {
    for (const text of ['가', '가나', '가 나 다', '가나다라', '가나다라마']) {
      expect(canSubmit(text) || shortInputHint(text) !== null).toBe(true)
    }
  })
})

describe('objectParticle', () => {
  it('받침 있으면 을, 없으면 를', () => {
    expect(objectParticle('이어폰')).toBe('을')
    expect(objectParticle('지갑')).toBe('을')
    expect(objectParticle('우산')).toBe('을')
    expect(objectParticle('가방')).toBe('을')
    expect(objectParticle('휴대폰 케이스')).toBe('를')
    expect(objectParticle('카드')).toBe('를')
  })

  it('한글로 끝나지 않으면 을(를)', () => {
    expect(objectParticle('AirPods')).toBe('을(를)')
    expect(objectParticle('')).toBe('을(를)')
  })
})

describe('exampleText', () => {
  it('예시 칩 → 입력 문장', () => {
    expect(EXAMPLES.map(exampleText)).toEqual([
      '지하철에서 이어폰을 잃어버렸어요',
      '버스에서 지갑을 잃어버렸어요',
      '카페에서 우산을 잃어버렸어요',
    ])
  })

  it('예시 문장은 바로 찾아볼 수 있는 길이', () => {
    for (const example of EXAMPLES) expect(canSubmit(exampleText(example))).toBe(true)
  })
})
