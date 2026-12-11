import { describe, expect, it } from 'vitest'
import { kanaToRomaji } from './kanaToRomaji'

describe('kanaToRomaji', () => {
  it.each([
    ['ひらがな', 'hiragana'],
    ['カタカナ', 'katakana'],
    ['きって', 'kitte'],
    ['まっちゃ', 'matcha'],
    ['しゃしん', 'shashin'],
    ['ちょっと', 'chotto'],
    ['じゅう', 'juu'],
    ['きんえん', "kin'en"],
    ['コーヒー', 'koohii'],
    ['パーティー', 'paatii'],
    ['ファイル', 'fairu'],
    ['は', 'ha'],
    ['はは', 'haha'],
  ])('%s → %s', (jp, r) => expect(kanaToRomaji(jp)).toBe(r))

  it('reads phrase-final は, へ and を as particles', () => {
    expect(kanaToRomaji('たなかさんは 医者[いしゃ]ですか。')).toBe('tanakasan wa isha desuka.')
    expect(kanaToRomaji('うちへ かえって、ねました。')).toBe('uchi e kaette, nemashita.')
    expect(kanaToRomaji('かさを わすれました。')).toBe('kasa o wasuremashita.')
  })

  it('splits particles after a kanji word but keeps okurigana', () => {
    expect(kanaToRomaji('七時半[しちじはん]に あさごはんを 食[た]べます。')).toBe('shichijihan ni asagohan o tabemasu.')
    expect(kanaToRomaji('東[ひがし]の そらが あかるいです。')).toBe('higashi no soraga akarui desu.')
    expect(kanaToRomaji('日本[にほん]には')).toBe('nihon niwa')
    expect(kanaToRomaji('ピアノを ひく ことが できます。')).toBe('piano o hiku koto ga dekimasu.')
  })

  it('does not split word endings in kana-only phrases', () => {
    expect(kanaToRomaji('なにを')).toBe('nani o')
    expect(kanaToRomaji('この ひと')).toBe('kono hito')
    expect(kanaToRomaji('こんにちは')).toBe('konnichiwa')
  })

  it('adds a space after inner punctuation', () => {
    expect(kanaToRomaji('先生[せんせい]、おはようございます。')).toBe('sensei, ohayougozaimasu.')
    expect(kanaToRomaji('わたしは リナです。インドネシアから 来[き]ました。')).toBe('watashi wa rina desu. indoneshia kara kimashita.')
  })

  it('keeps blanks and returns null for kanji without a reading', () => {
    expect(kanaToRomaji('わたし＿ がくせいです')).toBe('watashi___ gakusei desu')
    expect(kanaToRomaji('私は学生です')).toBeNull()
  })
})
