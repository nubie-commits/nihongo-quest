// Builds the Kana level content: src/content/kana/<stage>.json, kana-boss.json and the
// kana part of src/content/curriculum.json.
//
// The JSON files it writes are ordinary content files and may be edited by hand, but
// re-running this script overwrites them: for lasting changes edit scripts/kana-data.mjs.
// Output is deterministic (seeded random), so re-running without data changes gives the same files.
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs'
import {
  ROWS, EXTENDED, NEVER_DISTRACTOR, NO_REVERSE, LOOKALIKES, TIPS,
  HIRA_EXAMPLES, KATA_EXAMPLES, WORDS,
} from './kana-data.mjs'

// ---------- seeded random ----------
let seed = 20261210
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const shuffle = (a) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

// ---------- kana tables ----------
const toKata = (s) => [...s].map((c) => (c >= 'ぁ' && c <= 'ゖ' ? String.fromCharCode(c.charCodeAt(0) + 0x60) : c)).join('')
const toHira = (s) => [...s].map((c) => (c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 0x60) : c)).join('')

/** kana -> { kana, r (primary romaji), alts (all accepted typed spellings), script, row } */
const KANA = new Map()
const addKana = (entry, script, row) => {
  const [kana, r, ...rest] = entry
  KANA.set(kana, { kana, r, alts: [r, ...rest], script, row })
}
for (const [row, list] of Object.entries(ROWS)) {
  for (const e of list) {
    addKana(e, 'hiragana', row)
    addKana([toKata(e[0]), ...e.slice(1)], 'katakana', row)
  }
}
for (const e of EXTENDED) addKana(e, 'katakana', 'ext')

const SCRIPT_LABEL = { hiragana: { id: 'hiragana', en: 'hiragana' }, katakana: { id: 'katakana', en: 'katakana' } }
const VOWEL_OF = (r) => r[r.length - 1]

// ---------- romanizer / tokenizer ----------
const SMALL_TSU = new Set(['っ', 'ッ'])
function tokenize(word) {
  const out = []
  const chars = [...word]
  for (let i = 0; i < chars.length; i++) {
    const two = chars[i] + (chars[i + 1] ?? '')
    if (KANA.has(two)) { out.push(two); i++; continue }
    if (KANA.has(chars[i]) || SMALL_TSU.has(chars[i]) || chars[i] === 'ー') { out.push(chars[i]); continue }
    throw new Error(`Cannot tokenize "${word}" at "${chars[i]}"`)
  }
  return out
}
function romanize(tokens) {
  let out = ''
  let doubleNext = false
  for (const t of tokens) {
    if (SMALL_TSU.has(t)) { doubleNext = true; continue }
    if (t === 'ー') { out += VOWEL_OF(out); continue }
    let r = KANA.get(t).r
    if (doubleNext) { r = r[0] + r; doubleNext = false }
    out += r
  }
  return out
}

// ---------- look-alikes ----------
function lookalikeNote(a, b) {
  const g = LOOKALIKES.find((l) => l.set.includes(a) && l.set.includes(b))
  return g ? { id: g.id, en: g.en } : null
}
function lookalikesOf(k) {
  return LOOKALIKES.filter((l) => l.set.includes(k)).flatMap((l) => l.set).filter((x) => x !== k)
}
const DAKUTEN_BASE = {}
for (const [voiced, plain] of [['g', 'k'], ['z', 's'], ['d', 't'], ['b', 'h'], ['p', 'h']]) {
  ROWS[voiced].forEach((e, i) => {
    DAKUTEN_BASE[e[0]] = ROWS[plain][i][0]
    DAKUTEN_BASE[toKata(e[0])] = toKata(ROWS[plain][i][0])
  })
}
function markNote(a, b) {
  const ba = DAKUTEN_BASE[a] ?? a
  const bb = DAKUTEN_BASE[b] ?? b
  if (ba !== bb) return null
  const marks = [a, b].map((x) => KANA.get(x)?.row)
  if (marks.includes('p'))
    return { id: 'Lingkaran kecil ゜ (handakuten) mengubah bunyi h menjadi p; dua garis ゛ (dakuten) mengubahnya menjadi b.', en: 'The small circle ゜ (handakuten) turns h into p; the two ticks ゛ (dakuten) turn it into b.' }
  return { id: 'Dua garis kecil ゛ (dakuten) membuat bunyi bersuara: k→g, s→z, t→d, h→b.', en: 'The two ticks ゛ (dakuten) voice the sound: k→g, s→z, t→d, h→b.' }
}
const pairNote = (a, b) => lookalikeNote(a, b) ?? markNote(a, b)

// ---------- distractors ----------
function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}
/** Pick 3 wrong kana for `k` from `pool`, preferring look-alikes and similar sounds. */
function pickDistractors(k, pool, n = 3) {
  const me = KANA.get(k)
  const candidates = [...new Set(pool)].filter((x) => {
    if (x === k || NEVER_DISTRACTOR.includes(x)) return false
    return KANA.get(x).r !== me.r
  })
  const scored = candidates.map((x) => {
    let s = editDistance(me.r, KANA.get(x).r)
    if (lookalikesOf(k).includes(x)) s -= 3
    if (markNote(k, x)) s -= 1.5
    return { x, s: s + rand() * 1.2 }
  })
  scored.sort((a, b) => a.s - b.s)
  // Take from the closest few so retries see some variety.
  return shuffle(scored.slice(0, n + 2)).slice(0, n).map((o) => o.x)
}

// ---------- word mutations (near-miss spellings) ----------
function mutations(word, learned, focus) {
  const toks = tokenize(word)
  const script = /[ァ-ヶ]/.test(word) ? 'katakana' : 'hiragana'
  const out = []
  const push = (arr, why) => {
    const w = arr.join('')
    if (w !== word && !out.some((o) => o.word === w)) out.push({ word: w, tokens: arr, why })
  }
  // っ / ー / long vowel toggles
  toks.forEach((t, i) => {
    if (SMALL_TSU.has(t)) push(toks.filter((_, j) => j !== i), 'sokuon')
    if (t === 'ー') push(toks.filter((_, j) => j !== i), 'long')
    const prev = toks[i - 1] && KANA.get(toks[i - 1])
    const cur = KANA.get(t)
    if (prev && cur && cur.row === 'a' && (cur.r === VOWEL_OF(prev.r) || (cur.r === 'u' && VOWEL_OF(prev.r) === 'o') || (cur.r === 'i' && VOWEL_OF(prev.r) === 'e')))
      push(toks.filter((_, j) => j !== i), 'long')
  })
  if (focus === 'sokuon_long') {
    toks.forEach((t, i) => {
      const cur = KANA.get(t)
      if (i > 0 && cur && /^[kstp]/.test(cur.r) && !SMALL_TSU.has(toks[i - 1])) push([...toks.slice(0, i), script === 'hiragana' ? 'っ' : 'ッ', ...toks.slice(i)], 'sokuon')
      if (cur && cur.row !== 'w' && !SMALL_TSU.has(t)) {
        const ext = script === 'katakana' ? 'ー' : ROWS.a.find((e) => e[1] === VOWEL_OF(cur.r))?.[0]
        if (ext && toks[i + 1] !== ext) push([...toks.slice(0, i + 1), ext, ...toks.slice(i + 1)], 'long')
      }
    })
  }
  // small ゃゅょ written big (びょういん -> びよういん)
  toks.forEach((t, i) => {
    const cur = KANA.get(t)
    if (cur && (cur.row === 'yoon' || cur.row === 'yoonVoiced') && [...t].length === 2) {
      const [base, small] = [...t]
      const big = { ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ャ: 'ヤ', ュ: 'ユ', ョ: 'ヨ' }[small]
      push([...toks.slice(0, i), base, big, ...toks.slice(i + 1)], 'yoon')
    }
  })
  // look-alike and similar-sound swaps (learned kana only)
  toks.forEach((t, i) => {
    if (!KANA.has(t)) return
    const swaps = [...lookalikesOf(t), ...pickDistractors(t, learned.filter((x) => KANA.has(x) && KANA.get(x).row !== "ext"), 2)]
    for (const s of swaps) if (learned.includes(s) && !NEVER_DISTRACTOR.includes(s)) push([...toks.slice(0, i), s, ...toks.slice(i + 1)], { from: t, to: s })
  })
  const order = { sokuon: 0, long: 0, yoon: 1 }
  const ranked = focus === 'sokuon_long' || focus === 'yoon'
    ? out.sort((a, b) => (order[a.why] ?? 2) - (order[b.why] ?? 2))
    : shuffle(out)
  // Keep romaji unique so the romaji options are distinct.
  const seen = new Set([romanize(toks)])
  return ranked.filter((m) => {
    const r = romanize(m.tokens)
    if (seen.has(r)) return false
    seen.add(r)
    return true
  })
}

function mutationNote(m, wordIndex, script) {
  const known = wordIndex.get(m.word)
  const r = romanize(m.tokens)
  const base = known
    ? { id: `${m.word} dibaca "${r}" dan artinya "${known[2]}".`, en: `${m.word} is read "${r}" and means "${known[3]}".` }
    : { id: `${m.word} dibaca "${r}" (bukan kata yang dimaksud).`, en: `${m.word} is read "${r}" (not the word asked for).` }
  let extra = null
  if (m.why === 'sokuon') extra = { id: `Perhatikan ${script === 'katakana' ? 'ッ' : 'っ'} kecil: konsonan sesudahnya digandakan, ada jeda sejenak.`, en: `Watch the small ${script === 'katakana' ? 'ッ' : 'っ'}: it doubles the next consonant with a short pause.` }
  else if (m.why === 'long') extra = script === 'katakana'
    ? { id: 'Tanda ー memanjangkan vokal sebelumnya menjadi dua ketukan.', en: 'The ー mark lengthens the vowel before it to two beats.' }
    : { id: 'Perhatikan vokal panjang: diucapkan dua ketukan dan bisa mengubah arti.', en: 'Watch the long vowel: it lasts two beats and can change the meaning.' }
  else if (m.why === 'yoon') extra = { id: 'ゃ/ゅ/ょ kecil bergabung dengan huruf sebelumnya menjadi satu ketukan; versi besar dibaca terpisah.', en: 'A small ゃ/ゅ/ょ merges with the kana before it into one beat; the big version is read separately.' }
  else if (m.why?.from) extra = pairNote(m.why.from, m.why.to)
  return extra ? { id: `${base.id} ${extra.id}`, en: `${base.en} ${extra.en}` } : base
}

// ---------- question builders ----------
const examples = (k) => {
  const e = (KANA.get(k).script === 'hiragana' ? HIRA_EXAMPLES : KATA_EXAMPLES)[k]
  return e ? { jp: e[0], romaji: e[1], id: e[2], en: e[3] } : undefined
}
const tipOf = (k) => TIPS[toHira(k)]
const withTip = (base, k) => {
  const tip = tipOf(k)
  return tip ? { id: `${base.id} ${tip.id}`, en: `${base.en} ${tip.en}` } : base
}

function charQuestions(k, types, pool, ctx) {
  const me = KANA.get(k)
  const sc = SCRIPT_LABEL[me.script]
  const tags = [`kana:${me.script}`, `row:${me.row}`, `char:${k}`]
  const qs = []
  const example = examples(k)
  for (const type of types) {
    if ((type === 'romaji_to_kana' || type === 'listening') && NO_REVERSE.includes(k)) continue
    const ds = pickDistractors(k, pool)
    if (type === 'kana_to_romaji') {
      const ex = withTip({ id: `${k} dibaca "${me.r}".`, en: `${k} is read "${me.r}".` }, k)
      const notes = {}
      for (const d of ds) {
        const dk = KANA.get(d)
        const pn = pairNote(k, d)
        notes[dk.r] = { id: `"${dk.r}" adalah bacaan ${d}.${pn ? ' ' + pn.id : ''}`, en: `"${dk.r}" is the reading of ${d}.${pn ? ' ' + pn.en : ''}` }
      }
      qs.push({ type, prompt: k, audioText: k, options: shuffle([me.r, ...ds.map((d) => KANA.get(d).r)]), answer: me.r, explanation_id: ex.id, explanation_en: ex.en, distractorNotes: notes, example, tags })
    }
    if (type === 'romaji_to_kana' || type === 'listening') {
      const ex = type === 'listening'
        ? withTip({ id: `Yang diucapkan adalah ${k} (${me.r}).`, en: `The sound was ${k} (${me.r}).` }, k)
        : withTip({ id: `"${me.r}" ditulis ${k} dalam ${sc.id}.`, en: `"${me.r}" is written ${k} in ${sc.en}.` }, k)
      const notes = {}
      for (const d of ds) {
        const dk = KANA.get(d)
        const pn = pairNote(k, d)
        notes[d] = { id: `${d} dibaca "${dk.r}".${pn ? ' ' + pn.id : ''}`, en: `${d} is read "${dk.r}".${pn ? ' ' + pn.en : ''}` }
      }
      qs.push({
        type, prompt: type === 'listening' ? k : me.r, ...(type === 'listening' ? { audioText: k } : {}),
        options: shuffle([k, ...ds]), answer: k, explanation_id: ex.id, explanation_en: ex.en, distractorNotes: notes, example, tags,
      })
    }
    if (type === 'kana_typed') {
      const others = me.alts.slice(1)
      const ex = withTip({
        id: `${k} dibaca "${me.r}".${others.length ? ` Ejaan lain yang juga diterima: ${others.join(', ')}.` : ''}`,
        en: `${k} is read "${me.r}".${others.length ? ` Also accepted: ${others.join(', ')}.` : ''}`,
      }, k)
      qs.push({ type, prompt: k, audioText: k, answer: me.alts, explanation_id: ex.id, explanation_en: ex.en, example, tags })
    }
  }
  return qs.map((q) => ({ ...q, level: 'kana', stage: ctx.stage }))
}

function wordQuestions(w, types, learned, ctx, wordIndex, focus, otherWords) {
  const [word, romaji, mId, mEn] = w
  const toks = tokenize(word)
  const script = /[ァ-ヶ]/.test(word) ? 'katakana' : 'hiragana'
  const computed = romanize(toks)
  if (computed !== romaji) throw new Error(`${ctx.stage}: romaji mismatch for ${word}: data "${romaji}" vs computed "${computed}"`)
  for (const t of toks) if (!learned.includes(t)) throw new Error(`${ctx.stage}: word ${word} uses ${t}, not taught yet`)
  const muts = mutations(word, learned, focus).slice(0, 3)
  if (muts.length < 3) throw new Error(`${ctx.stage}: not enough near-miss spellings for ${word}`)
  const other = otherWords.find((o) => o[0] !== word) ?? otherWords[0]
  const example = { jp: other[0], romaji: other[1], id: other[2], en: other[3] }
  const tags = [`kana:${script}`, 'word', ...(focus ? [`focus:${focus}`] : [])]
  const qs = []
  for (const type of types) {
    if (type === 'kana_to_romaji') {
      const notes = {}
      for (const m of muts) notes[romanize(m.tokens)] = mutationNote(m, wordIndex, script)
      qs.push({ type, prompt: word, audioText: word, promptTranslation: { id: mId, en: mEn }, options: shuffle([romaji, ...muts.map((m) => romanize(m.tokens))]), answer: romaji,
        explanation_id: `${word} dibaca "${romaji}" dan artinya "${mId}".`, explanation_en: `${word} is read "${romaji}" and means "${mEn}".`, distractorNotes: notes, example, tags })
    }
    if (type === 'romaji_to_kana' || type === 'listening') {
      const notes = {}
      for (const m of muts) notes[m.word] = mutationNote(m, wordIndex, script)
      qs.push({ type, prompt: type === 'listening' ? word : romaji, ...(type === 'listening' ? { audioText: word } : {}),
        promptTranslation: type === 'listening' ? undefined : { id: mId, en: mEn },
        options: shuffle([word, ...muts.map((m) => m.word)]), answer: word,
        explanation_id: `"${romaji}" (${mId}) ditulis ${word}.`, explanation_en: `"${romaji}" (${mEn}) is written ${word}.`, distractorNotes: notes, example, tags })
    }
  }
  return qs.map((q) => {
    if (q.promptTranslation === undefined) delete q.promptTranslation
    return { ...q, level: 'kana', stage: ctx.stage }
  })
}

// ---------- stage plan ----------
const H = (...rows) => rows.flatMap((r) => ROWS[r].map((e) => e[0]))
const K = (...rows) => H(...rows).map(toKata)
const ALL4 = ['kana_to_romaji', 'romaji_to_kana', 'kana_typed', 'listening']

const STAGES = [
  { id: 'h01', glyph: 'あ', chars: H('a', 'k'), title: { id: 'Hiragana: あ & か', en: 'Hiragana: あ & か' },
    intro: { id: 'Hiragana adalah huruf dasar bahasa Jepang. Mulai dari vokal あいうえお dan baris か.', en: 'Hiragana is the basic Japanese script. Start with the vowels あいうえお and the か row.' } },
  { id: 'h02', glyph: 'さ', chars: H('s', 't'), title: { id: 'Hiragana: さ & た', en: 'Hiragana: さ & た' },
    intro: { id: 'Baris さ dan た. Perhatikan bacaan khusus し (shi), ち (chi), dan つ (tsu).', en: 'The さ and た rows. Note the special readings し (shi), ち (chi) and つ (tsu).' } },
  { id: 'h03', glyph: 'な', chars: H('n', 'h'), title: { id: 'Hiragana: な & は', en: 'Hiragana: な & は' },
    intro: { id: 'Baris な dan は. ふ dibaca "fu".', en: 'The な and は rows. ふ is read "fu".' } },
  { id: 'h04', glyph: 'ま', chars: H('m', 'y'), title: { id: 'Hiragana: ま & や', en: 'Hiragana: ま & や' },
    intro: { id: 'Baris ま dan baris や yang hanya punya tiga huruf: や ゆ よ.', en: 'The ま row and the や row, which has only three kana: や ゆ よ.' } },
  { id: 'h05', glyph: 'ら', chars: H('r', 'w'), title: { id: 'Hiragana: ら, わ, ん', en: 'Hiragana: ら, わ, ん' },
    intro: { id: 'Baris terakhir: ら, わ, を, dan ん. Setelah ini kamu sudah tahu semua hiragana dasar!', en: 'The last rows: ら, わ, を and ん. After this you know every basic hiragana!' } },
  { id: 'h06', glyph: '★', review: H('a', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w'), words: ['h01', 'h02', 'h03', 'h04', 'h05'], title: { id: 'Ulangan hiragana dasar', en: 'Basic hiragana review' },
    intro: { id: 'Campuran semua 46 hiragana dasar. Butuh 80% untuk lulus.', en: 'A mix of all 46 basic hiragana. You need 80% to pass.' } },
  { id: 'h07', glyph: 'が', chars: H('g', 'z', 'd', 'b'), title: { id: 'Dakuten: が ざ だ ば', en: 'Dakuten: が ざ だ ば' },
    intro: { id: 'Tanda ゛ (dakuten) membuat bunyi bersuara: か→が, さ→ざ, た→だ, は→ば.', en: 'The ゛ mark (dakuten) voices a sound: か→が, さ→ざ, た→だ, は→ば.' } },
  { id: 'h08', glyph: 'ぱ', chars: H('p'), review: H('g', 'z', 'd', 'b'), title: { id: 'Handakuten: ぱ + ulangan', en: 'Handakuten: ぱ + review' },
    intro: { id: 'Lingkaran kecil ゜ (handakuten) mengubah は menjadi ぱ. Ditambah ulangan dakuten.', en: 'The small circle ゜ (handakuten) turns は into ぱ. Plus a dakuten review.' } },
  { id: 'h09', glyph: 'きゃ', chars: ROWS.yoon.map((e) => e[0]), focus: 'yoon', title: { id: 'Kombinasi: きゃ しゃ ちゃ', en: 'Combinations: きゃ しゃ ちゃ' },
    intro: { id: 'Huruf berakhiran -i + ゃ/ゅ/ょ kecil menjadi satu ketukan: き + ゃ = きゃ (kya).', en: 'An -i kana + small ゃ/ゅ/ょ makes one beat: き + ゃ = きゃ (kya).' } },
  { id: 'h10', glyph: 'じゃ', chars: ROWS.yoonVoiced.map((e) => e[0]), focus: 'yoon', title: { id: 'Kombinasi: ぎゃ じゃ びゃ ぴゃ', en: 'Combinations: ぎゃ じゃ びゃ ぴゃ' },
    intro: { id: 'Kombinasi dengan dakuten dan handakuten. Hati-hati: びょういん (rumah sakit) ≠ びよういん (salon).', en: 'Combinations with dakuten and handakuten. Careful: びょういん (hospital) ≠ びよういん (beauty salon).' } },
  { id: 'h11', glyph: 'っ', small: ['っ'], focus: 'sokuon_long', wordTypes: ['kana_to_romaji', 'romaji_to_kana', 'listening'], title: { id: 'っ kecil & vokal panjang', en: 'Small っ & long vowels' },
    intro: { id: 'っ kecil menggandakan konsonan berikutnya (きって = kitte). Vokal panjang diucapkan dua ketukan (おばあさん ≠ おばさん).', en: 'A small っ doubles the next consonant (きって = kitte). Long vowels last two beats (おばあさん ≠ おばさん).' } },
  { id: 'k01', glyph: 'ア', chars: K('a', 'k'), title: { id: 'Katakana: ア & カ', en: 'Katakana: ア & カ' },
    intro: { id: 'Katakana dipakai untuk kata serapan asing, nama asing, dan penekanan. Bunyinya sama dengan hiragana.', en: 'Katakana is used for foreign loanwords, foreign names and emphasis. The sounds match hiragana.' } },
  { id: 'k02', glyph: 'サ', chars: K('s', 't'), title: { id: 'Katakana: サ & タ', en: 'Katakana: サ & タ' },
    intro: { id: 'Baris サ dan タ. Awas: シ (shi) dan ツ (tsu) sangat mirip.', en: 'The サ and タ rows. Watch out: シ (shi) and ツ (tsu) look very similar.' } },
  { id: 'k03', glyph: 'ナ', chars: K('n', 'h'), title: { id: 'Katakana: ナ & ハ', en: 'Katakana: ナ & ハ' },
    intro: { id: 'Baris ナ dan ハ.', en: 'The ナ and ハ rows.' } },
  { id: 'k04', glyph: 'マ', chars: K('m', 'y'), title: { id: 'Katakana: マ & ヤ', en: 'Katakana: マ & ヤ' },
    intro: { id: 'Baris マ dan ヤ.', en: 'The マ and ヤ rows.' } },
  { id: 'k05', glyph: 'ラ', chars: K('r', 'w'), title: { id: 'Katakana: ラ, ワ, ン', en: 'Katakana: ラ, ワ, ン' },
    intro: { id: 'Baris terakhir katakana dasar. Awas: ソ (so) dan ン (n) sangat mirip.', en: 'The last basic katakana. Watch out: ソ (so) and ン (n) look very similar.' } },
  { id: 'k06', glyph: '★', review: K('a', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w'), words: ['k01', 'k02', 'k03', 'k04', 'k05'], title: { id: 'Ulangan katakana dasar', en: 'Basic katakana review' },
    intro: { id: 'Campuran semua 46 katakana dasar.', en: 'A mix of all 46 basic katakana.' } },
  { id: 'k07', glyph: 'ガ', chars: K('g', 'z', 'd', 'b'), title: { id: 'Dakuten: ガ ザ ダ バ', en: 'Dakuten: ガ ザ ダ バ' },
    intro: { id: 'Dakuten bekerja sama seperti di hiragana.', en: 'Dakuten works just like in hiragana.' } },
  { id: 'k08', glyph: 'パ', chars: K('p'), review: K('g', 'z', 'd', 'b'), title: { id: 'Handakuten: パ + ulangan', en: 'Handakuten: パ + review' },
    intro: { id: 'Baris パ ditambah ulangan dakuten.', en: 'The パ row plus a dakuten review.' } },
  { id: 'k09', glyph: 'キャ', chars: ROWS.yoon.map((e) => toKata(e[0])), focus: 'yoon', title: { id: 'Kombinasi: キャ シャ チャ', en: 'Combinations: キャ シャ チャ' },
    intro: { id: 'Kombinasi katakana dengan ャ/ュ/ョ kecil.', en: 'Katakana combinations with a small ャ/ュ/ョ.' } },
  { id: 'k10', glyph: 'ジャ', chars: ROWS.yoonVoiced.map((e) => toKata(e[0])), focus: 'yoon', title: { id: 'Kombinasi: ギャ ジャ ビャ ピャ', en: 'Combinations: ギャ ジャ ビャ ピャ' },
    intro: { id: 'Kombinasi katakana dengan dakuten dan handakuten.', en: 'Katakana combinations with dakuten and handakuten.' } },
  { id: 'k11', glyph: 'ー', small: ['ッ', 'ー'], focus: 'sokuon_long', wordTypes: ['kana_to_romaji', 'romaji_to_kana', 'listening'], title: { id: 'ッ kecil & tanda ー', en: 'Small ッ & the ー mark' },
    intro: { id: 'Di katakana, vokal panjang ditulis dengan ー: コーヒー (koohii). ッ kecil menggandakan konsonan: ベッド (beddo).', en: 'In katakana a long vowel is written with ー: コーヒー (koohii). A small ッ doubles the consonant: ベッド (beddo).' } },
  { id: 'k12', glyph: 'ファ', chars: EXTENDED.map((e) => e[0]), title: { id: 'Katakana khusus: ティ ファ シェ', en: 'Special katakana: ティ ファ シェ' },
    intro: { id: 'Kombinasi khusus untuk bunyi asing yang tidak ada dalam bahasa Jepang asli, seperti ティ (ti) dan ファ (fa).', en: 'Special combinations for foreign sounds not found in native Japanese, like ティ (ti) and ファ (fa).' } },
]

// ---------- build ----------
mkdirSync('src/content/kana', { recursive: true })
const wordIndex = new Map(Object.values(WORDS).flat().map((w) => [w[0], w]))
const learnedByScript = { hiragana: [], katakana: [] }
const curriculumStages = []

for (const st of STAGES) {
  const script = st.id.startsWith('h') ? 'hiragana' : 'katakana'
  const learned = learnedByScript[script]
  for (const c of [...(st.chars ?? []), ...(st.small ?? [])]) if (!learned.includes(c)) learned.push(c)
  const ctx = { stage: st.id }
  const pool = learned.filter((k) => KANA.has(k))
  let qs = []
  for (const k of st.chars ?? []) qs.push(...charQuestions(k, ALL4, st.id === 'k12' ? pool : pool.filter((x) => KANA.get(x).row !== 'ext'), ctx))
  for (const k of st.review ?? []) {
    // Review stages: two random question types per kana keep the pool varied but compact.
    const types = shuffle(['kana_to_romaji', 'romaji_to_kana', 'kana_typed', 'listening']).slice(0, st.chars ? 1 : 2)
    qs.push(...charQuestions(k, types, pool.filter((x) => KANA.get(x).row !== 'ext'), ctx))
  }
  const words = st.words ? st.words.flatMap((s) => WORDS[s]) : (WORDS[st.id] ?? [])
  const wordTypes = st.wordTypes ?? (st.words ? ['kana_to_romaji'] : ['kana_to_romaji', 'romaji_to_kana'])
  for (const w of words) qs.push(...wordQuestions(w, wordTypes, learned, ctx, wordIndex, st.focus, words.length > 1 ? words : Object.values(WORDS).flat()))

  qs = qs.map((q, i) => ({ id: `${st.id}-q${String(i + 1).padStart(3, '0')}`, ...q }))
  const file = { id: st.id, level: 'kana', title: st.title, intro: st.intro, drawCount: 12, questions: qs }
  writeFileSync(`src/content/kana/${st.id}.json`, JSON.stringify(file, null, 1) + '\n')
  curriculumStages.push({ id: st.id, title: st.title, glyph: st.glyph })
  console.log(`${st.id}: ${qs.length} questions`)
}

const boss = {
  id: 'kana-boss',
  level: 'kana',
  title: { id: 'Ujian Bos: Kana', en: 'Boss Test: Kana' },
  intro: {
    id: '30 soal campuran hiragana dan katakana, tanpa nyawa. Nilai minimal 70% untuk membuka Level N5.',
    en: '30 mixed hiragana and katakana questions, no hearts. Score at least 70% to unlock Level N5.',
  },
  passPercent: 70,
  sections: [
    { key: 'moji_goi', title: { id: '文字・語彙 Huruf & kosakata', en: '文字・語彙 Script & vocabulary' }, count: 20, fromStages: [], types: ['kana_to_romaji', 'romaji_to_kana', 'kana_typed'] },
    { key: 'choukai', title: { id: '聴解 Menyimak', en: '聴解 Listening' }, count: 10, fromStages: [], types: ['listening'] },
  ],
}
writeFileSync('src/content/kana/kana-boss.json', JSON.stringify(boss, null, 1) + '\n')

// Only the kana level is owned by this script: other levels in curriculum.json are kept as they are.
const kanaLevel = { id: 'kana', title: { id: 'Level 0: Kana', en: 'Level 0: Kana' }, subtitle: { id: 'Hiragana & katakana', en: 'Hiragana & katakana' }, comingSoon: false, stages: curriculumStages, boss: { id: 'kana-boss', title: boss.title } }
const CURRICULUM = 'src/content/curriculum.json'
const curriculum = existsSync(CURRICULUM) ? JSON.parse(readFileSync(CURRICULUM, 'utf8')) : { levels: [] }
const at = curriculum.levels.findIndex((l) => l.id === 'kana')
if (at >= 0) curriculum.levels[at] = kanaLevel
else curriculum.levels.unshift(kanaLevel)
writeFileSync(CURRICULUM, JSON.stringify(curriculum, null, 2) + '\n')
console.log('done')
