import { describe, expect, it } from 'vitest'
import { plainJp, speechJp } from './JpText'

describe('speechJp', () => {
  it('reads kanji by their furigana', () => {
    expect(speechJp('八[はち]')).toBe('はち')
    expect(speechJp('八時[はちじ]に 行[い]きます。')).toBe('はちじに いきます。')
    expect(speechJp('日本[にほん]語[ご]')).toBe('にほんご')
  })
  it('leaves kana and bare kanji alone', () => {
    expect(speechJp('こんにちは')).toBe('こんにちは')
    expect(speechJp('六分です。')).toBe('六分です。')
  })
  it('still drops stray brackets like plainJp', () => {
    expect(speechJp('テスト[x]')).toBe(plainJp('テスト[x]'))
  })
})
