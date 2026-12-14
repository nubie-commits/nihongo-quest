// Hepburn romaji for display under Japanese text. Works on kana and on kanji that carry furigana
// (漢字[かんじ]); returns null when a kanji has no reading, since romaji would then be incomplete.

const BASE: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko', が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to', だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo', ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', を: 'o', ん: 'n', ゔ: 'vu',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
}
const SMALL_Y: Record<string, string> = { ゃ: 'a', ゅ: 'u', ょ: 'o' }
// Consonant + small vowel for katakana loanword sounds (ティ, ファ, ウィ …), written in hiragana here.
const EXTENDED: Record<string, string> = {
  てぃ: 'ti', でぃ: 'di', とぅ: 'tu', どぅ: 'du', ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', うぃ: 'wi', うぇ: 'we', うぉ: 'wo',
  しぇ: 'she', じぇ: 'je', ちぇ: 'che', ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo',
}
const PUNCT: Record<string, string> = { '。': '.', '、': ',', '？': '?', '！': '!', '「': '"', '」': '"', '・': ' ', '…': '…', '　': ' ', '（': '(', '）': ')', '→': '→', '～': '~' }

const toHiragana = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
const KANJI = /[㐀-鿿豈-﫿々〆ヶ]/

/** Romaji for a kana string (no particle handling). */
export function romanizeChunk(chunk: string): string {
  const h = toHiragana(chunk)
  let out = ''
  for (let i = 0; i < h.length; i++) {
    const c = h[i]
    const pair = h.slice(i, i + 2)
    if (EXTENDED[pair]) { out += EXTENDED[pair]; i++; continue }
    if (c === 'っ') {
      // Double the next consonant (ch → tch).
      const next = romanizeChunk(h.slice(i + 1, i + 3)).charAt(0)
      out += next === 'c' ? 't' : /[a-z]/.test(next) ? next : ''
      continue
    }
    if (c === 'ー') { out += out.match(/[aeiou](?!.*[aeiou])/)?.[0] ?? ''; continue }
    if (c === '＿') { if (!out.endsWith('___')) out += '___'; continue }
    if (SMALL_Y[h[i + 1]] && BASE[c]?.endsWith('i')) {
      const stem = BASE[c].slice(0, -1)
      out += (/^(sh|ch|j)$/.test(stem) ? stem : stem + 'y') + SMALL_Y[h[i + 1]]
      i++
      continue
    }
    if (c === 'ん' && /^[あいうえおやゆよ]/.test(h[i + 1] ?? '')) { out += "n'"; continue }
    out += BASE[c] ?? PUNCT[c] ?? (/[\x20-\x7e]/.test(c) ? c : '')
  }
  return out
}

const FURI = /([㐀-鿿豈-﫿々〆ヶ]+)\[([^\]]+)\]/g
const PARTICLE_READING: Record<string, string> = { は: 'wa', へ: 'e', を: 'o' }
// Particles split off after a kanji word (私[わたし]の → watashi no). Kana right after kanji is
// otherwise okurigana (食[た]べます), which never equals one of these on its own.
const AFTER_KANJI = ['には', 'では', 'にも', 'でも', 'とは', 'から', 'まで', 'より', 'は', 'が', 'を', 'に', 'で', 'へ', 'と', 'も', 'の', 'や']

/**
 * One space-separated phrase. Content writes phrases as word + particle (たなかさんは, 本[ほん]を),
 * so the trailing particle is split off and read as a particle. In kana-only phrases only は, へ
 * and を are split: other endings (なに, この, ひと) are usually part of the word.
 */
function phrase(raw: string): string {
  const [, body, punct] = raw.match(/^(.*?)([。、？！」]*)$/) ?? ['', raw, '']
  let head = body
  let particle = ''
  // The last kanji word (with furigana) or katakana word: kana after it is okurigana or a particle.
  const lastWord = [...body.matchAll(new RegExp(`${FURI.source}|[ァ-ヶー]+`, 'g'))].pop()
  const tail = lastWord ? body.slice(lastWord.index + lastWord[0].length) : null
  const greeting = /^こん(にち|ばん)は$/.test(body)
  // The copula is its own word: いしゃです → isha desu.
  const copula = body.match(/(?<=.)(でした|です)[かねよ]?$/)
  if (greeting) {
    return romanizeChunk(body.slice(0, -1)) + 'wa' + romanizeChunk(punct)
  } else if (copula) {
    particle = copula[0]
  } else if (tail !== null && AFTER_KANJI.includes(tail)) {
    particle = tail
  } else if (tail === null || tail.length > 1) {
    const end = body.slice(-1)
    if (PARTICLE_READING[end] && body.length > 1 && body !== 'はは') particle = end
    // こと and もの are nouns, so a particle after them is safe to split: ことが → koto ga.
    else if (/(こと|もの)[がにもでの]$/.test(body)) particle = end
  }
  if (particle) head = body.slice(0, body.length - particle.length)
  const kana = head.replace(FURI, '$2')
  const p = particle && (particle.length === 1 && PARTICLE_READING[particle] ? PARTICLE_READING[particle] : romanizeChunk(particle.replace(/は$/, 'わ').replace(/へ$/, 'え')))
  return [romanizeChunk(kana), p].filter(Boolean).join(' ') + romanizeChunk(punct)
}

/** Romaji for Japanese text, or null when it contains kanji without a furigana reading. */
export function kanaToRomaji(text: string): string | null {
  if (KANJI.test(text.replace(FURI, '$2'))) return null
  return text
    // Punctuation also ends a phrase: passages run sentences together without spaces.
    .replace(/([。、！？])(?=\S)/g, '$1 ')
    .split(/[\s　]+/)
    .filter(Boolean)
    .map(phrase)
    .join(' ')
    .replace(/([,.?!])(?=[A-Za-z"])/g, '$1 ')
    .replace(/(\S)\(/g, '$1 (')
    .replace(/\s+/g, ' ')
    .trim()
}
