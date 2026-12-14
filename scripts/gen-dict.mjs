// Builds the offline mini dictionary (JLPT N5–N4 words + their kanji) from public data files.
//
// Usage: node scripts/gen-dict.mjs <folder with the source files>
//
// Source files (download into one folder; they are not committed):
//   JMdict_e_examp.gz  https://www.edrdg.org/pub/Nihongo/JMdict_e_examp.gz   EDRDG, CC BY-SA 4.0
//                      (example sentences inside come from the Tatoeba project, CC BY 2.0 FR)
//   kanjidic2.xml.gz   https://www.edrdg.org/kanjidic/kanjidic2.xml.gz      EDRDG, CC BY-SA 4.0
//   kanjivg.xml.gz     https://github.com/KanjiVG/kanjivg/releases          KanjiVG, CC BY-SA 3.0
//   n5.csv, n4.csv     https://github.com/elzup/jlpt-word-list (MIT; lists derived from tanos.co.uk, CC BY)
//
// Output (src/content/dict/): words.json, kanji.json, strokes.json. Indonesian meanings are taken
// from the app's own vocabulary questions where the same word appears there.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import kuromoji from 'kuromoji'

const SRC = process.argv[2]
if (!SRC) {
  console.error('Usage: node scripts/gen-dict.mjs <source folder>')
  process.exit(1)
}
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'src/content/dict')

const KANJI_RE = /[㐀-鿿豈-﫿々〆ヶ]/
const KANJI_G = /[㐀-鿿豈-﫿々〆ヶ]/g
const gz = (f) => gunzipSync(readFileSync(join(SRC, f))).toString('utf8')
const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
const all = (block, tag) => [...block.matchAll(new RegExp(`<${tag}(?: [^>]*)?>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => m[1])
const one = (block, tag) => all(block, tag)[0]
const entity = (s) => s.replace(/^&|;$/g, '')

// ---------- JLPT word lists ----------
function parseCsv(text) {
  const rows = []
  for (const line of text.split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue
    const cells = []
    let cur = ''
    let q = false
    for (const ch of line) {
      if (ch === '"') q = !q
      else if (ch === ',' && !q) { cells.push(cur); cur = '' }
      else cur += ch
    }
    cells.push(cur)
    rows.push({ expression: cells[0], reading: cells[1], meaning: cells[2] ?? '' })
  }
  return rows
}
const split = (s) => s.split(/\s*;\s*/).map((x) => x.replace(/^[～〜]/, '').trim()).filter(Boolean)
// Rows listing a pair ("回る、回す" / "まわる、まわす") become two rows; swapped columns are put back.
function tidyRows(rows) {
  return rows.flatMap((row) => {
    let { expression, reading } = row
    if (KANJI_RE.test(reading) && !KANJI_RE.test(expression)) [expression, reading] = [reading, expression]
    const e = expression.split('、')
    const r = reading.split('、')
    return e.length > 1 && e.length === r.length ? e.map((x, i) => ({ expression: x, reading: r[i], meaning: row.meaning })) : [{ expression, reading, meaning: row.meaning }]
  })
}
const lists = [
  { level: 5, rows: tidyRows(parseCsv(readFileSync(join(SRC, 'n5.csv'), 'utf8'))) },
  { level: 4, rows: tidyRows(parseCsv(readFileSync(join(SRC, 'n4.csv'), 'utf8'))) },
]

// ---------- JMdict ----------
console.log('Parsing JMdict…')
const jm = gz('JMdict_e_examp.gz')
const RARE_K = new Set(['rK', 'sK', 'oK', 'iK', 'ik', 'io'])
const RARE_R = new Set(['sk', 'ok', 'ik', 'rk'])
const entries = []
const byForm = new Map() // kanji or kana form -> entry indexes
for (const m of jm.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
  const b = m[1]
  const k = all(b, 'k_ele').map((e) => ({ t: one(e, 'keb'), rare: all(e, 'ke_inf').some((x) => RARE_K.has(entity(x))), pri: all(e, 'ke_pri').length > 0 }))
  const r = all(b, 'r_ele').map((e) => ({ t: one(e, 'reb'), rare: all(e, 're_inf').some((x) => RARE_R.has(entity(x))), pri: all(e, 're_pri').length > 0 }))
  const entry = { seq: Number(one(b, 'ent_seq')), k, r, body: b }
  const i = entries.push(entry) - 1
  for (const f of [...k, ...r]) {
    if (!byForm.has(f.t)) byForm.set(f.t, [])
    byForm.get(f.t).push(i)
  }
}
console.log(`  ${entries.length} entries`)

const KEEP_MISC = new Set(['uk', 'hon', 'hum', 'pol', 'col', 'sl', 'abbr', 'arch', 'obs', 'fam', 'male', 'fem', 'chn', 'joc', 'derog', 'vulg', 'on-mim', 'id'])
function senses(b, head) {
  const out = []
  let pos = []
  let example = null
  for (const s of all(b, 'sense')) {
    const p = all(s, 'pos').map(entity)
    if (p.length) pos = p
    const stagk = all(s, 'stagk')
    if (stagk.length && KANJI_RE.test(head) && !stagk.includes(head)) continue
    const g = all(s, 'gloss').map(decode).slice(0, 5)
    if (!g.length) continue
    const misc = all(s, 'misc').map(entity).filter((x) => KEEP_MISC.has(x))
    const info = one(s, 's_inf')
    if (!example) {
      const ex = all(s, 'example')[0]
      if (ex) {
        const j = [...ex.matchAll(/<ex_sent xml:lang="jpn">([\s\S]*?)<\/ex_sent>/g)][0]?.[1]
        const e = [...ex.matchAll(/<ex_sent xml:lang="eng">([\s\S]*?)<\/ex_sent>/g)][0]?.[1]
        if (j && e) example = { j: decode(j), e: decode(e) }
      }
    }
    out.push({ p: pos, g, ...(misc.length ? { m: misc } : {}), ...(info ? { n: decode(info) } : {}) })
    if (out.length >= 5) break
  }
  return { senses: out, example }
}

// Content words of the list's English meaning, used to pick the right homonym (よく "well" vs 欲 "greed").
const STOP = new Set(['the', 'and', 'for', 'with', 'one', 'someone', 'something', 'thing', 'etc', 'used', 'polite', 'form', 'counter'])
const meaningWords = (m) => [...new Set(m.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/s$/, '') : w)))]
const entryText = new Map()
function glossText(e) {
  if (!entryText.has(e.seq)) entryText.set(e.seq, ' ' + all(e.body, 'gloss').join(' ').toLowerCase().replace(/[^a-z]+/g, ' ') + ' ')
  return entryText.get(e.seq)
}

function findEntry(forms, readings, meaning = '') {
  const want = meaningWords(meaning)
  const scored = new Map()
  for (const f of forms) {
    for (const i of byForm.get(f) ?? []) {
      const e = entries[i]
      const rOk = !readings.length || e.r.some((r) => readings.includes(r.t))
      if (!rOk) continue
      const isK = KANJI_RE.test(f)
      let score = 0
      if (isK && e.k[0]?.t === f) score += 10
      else if (isK && e.k.some((k) => k.t === f && !k.rare)) score += 6
      if (!isK && e.r[0]?.t === f) score += 4
      if (e.k.some((k) => k.pri) || e.r.some((r) => r.pri)) score += 5
      if (want.length) {
        const text = glossText(e)
        score += (16 * want.filter((w) => text.includes(' ' + w)).length) / want.length
      }
      if (!isK && e.k.length === 0) score += 1
      scored.set(i, Math.max(scored.get(i) ?? 0, score - i / 1e7))
    }
  }
  const best = [...scored.entries()].sort((a, b) => b[1] - a[1])[0]
  return best ? entries[best[0]] : null
}

// Rows whose best automatic match is the wrong homonym or a rare spelling.
const OVERRIDE = { コート: 1049000, 'そうして; そして': 1006730, そう: 2137720 }

const words = new Map() // seq -> word
const unmatched = []
for (const { level, rows } of lists) {
  for (const row of rows) {
    // Affix/grammar rows (お～, ～てしまう) are patterns, not dictionary words.
    if (/[～〜]/.test(row.expression.slice(1)) || /[～〜]$/.test(row.expression) || /\(/.test(row.expression.replace(/^[～〜]/, '').slice(0, 2))) {
      unmatched.push(`N${level} ${row.expression} (pattern, skipped)`)
      continue
    }
    // Tidy list quirks: "回る、回す", "パート (タイム)", "コピーする" (noun + する), "ゆっくりと".
    const variants = (s) => {
      const base = split(s.replace(/、/g, ';'))
      return [...new Set(base.flatMap((x) => [x, x.replace(/\s*\((.*?)\)/g, '$1'), x.replace(/\s*\(.*?\)/g, ''), x.replace(/する$/, ''), x.replace(/と$/, '')]).filter(Boolean))]
    }
    let forms = variants(row.expression)
    let readings = variants(row.reading)
    let e = OVERRIDE[row.expression] ? entries.find((x) => x.seq === OVERRIDE[row.expression]) : findEntry(forms, readings, row.meaning) ?? findEntry(forms, [], row.meaning)
    // One row has expression and reading swapped (あいさつする / 挨拶).
    if (!e) { e = findEntry(readings, forms, row.meaning); if (e) [forms, readings] = [readings, forms] }
    if (!e) { unmatched.push(`N${level} ${row.expression} ${row.reading}`); continue }
    if (words.has(e.seq)) continue // already listed (N5 wins over N4)
    const head = forms.find((f) => e.k.some((k) => k.t === f) || e.r.some((r) => r.t === f)) ?? forms[0]
    const headIsKanji = KANJI_RE.test(head)
    const kanjiForms = e.k.filter((k) => !k.rare).map((k) => k.t)
    const k = headIsKanji ? [head, ...kanjiForms.filter((t) => t !== head)].slice(0, 3) : []
    const readingFirst = readings.find((r) => e.r.some((x) => x.t === r)) ?? e.r[0].t
    const r = [readingFirst, ...e.r.filter((x) => !x.rare && x.t !== readingFirst).map((x) => x.t)].slice(0, 3)
    const { senses: s, example } = senses(e.body, head)
    if (!s.length) { unmatched.push(`N${level} ${row.expression} (no senses)`); continue }
    const w = { i: e.seq, l: level, k, r, s }
    if (!headIsKanji && kanjiForms.length) w.ak = kanjiForms.slice(0, 2)
    if (example) w.x = example
    words.set(e.seq, w)
  }
}
console.log(`  ${words.size} words, ${unmatched.length} unmatched`)
if (unmatched.length) console.log('  unmatched: ' + unmatched.join(' | '))

// ---------- Indonesian meanings from the app's own vocabulary questions ----------
const plain = (s) => s.replace(/\[[^\]]+\]/g, '')
const reading = (s) => s.replace(/([㐀-鿿豈-﫿々〆ヶ]+)\[([^\]]+)\]/g, '$2')
const idByForm = new Map()
const addId = (jp, meaning) => {
  const p = plain(jp).replace(/[。！？]/g, '').trim()
  if (!p || /\s/.test(p)) return
  const key = KANJI_RE.test(p) ? `${p}|${reading(jp)}` : p
  if (!idByForm.has(key)) idByForm.set(key, new Set())
  idByForm.get(key).add(meaning.trim())
}
const contentText = []
for (const dir of ['kana', 'n5', 'n4']) {
  for (const f of readdirSync(join(ROOT, 'src/content', dir))) {
    const text = readFileSync(join(ROOT, 'src/content', dir, f), 'utf8')
    contentText.push(text)
    const json = JSON.parse(text)
    for (const q of json.questions ?? []) {
      const ans = Array.isArray(q.answer) ? q.answer[0] : q.answer
      if (q.type === 'vocab_jp_id') addId(q.prompt, ans)
      if (q.type === 'vocab_id_jp') addId(ans, q.prompt)
    }
  }
}
// Indonesian meanings written for the dictionary (scripts/dict-id/*.json, keyed by JMdict entry number).
const authored = {}
for (const f of readdirSync(join(ROOT, 'scripts/dict-id')).filter((x) => x.endsWith('.json'))) Object.assign(authored, JSON.parse(readFileSync(join(ROOT, 'scripts/dict-id', f), 'utf8')))
let withId = 0
let fromAuthored = 0
for (const w of words.values()) {
  const keys = w.k.length ? w.k.flatMap((k) => w.r.map((r) => `${k}|${r}`)) : w.r
  const found = new Set()
  for (const key of keys) for (const m of idByForm.get(key) ?? []) found.add(m)
  // Kana-only questions about a kanji word (e.g. prompt すき for 好き).
  if (!found.size && w.k.length) for (const m of idByForm.get(w.r[0]) ?? []) found.add(m)
  if (found.size) { w.id = [...found].slice(0, 3).join('; '); withId++ }
  else if (authored[w.i]) { w.id = authored[w.i]; fromAuthored++ }
}
console.log(`  ${withId} Indonesian meanings from lessons, ${fromAuthored} written for the dictionary, ${words.size - withId - fromAuthored} missing`)
const missingId = [...words.values()].filter((w) => !w.id).map((w) => `${w.i} ${w.k[0] ?? w.r[0]}`)
if (missingId.length) console.log('  no Indonesian: ' + missingId.join(' | '))

// ---------- KANJIDIC2 ----------
console.log('Parsing KANJIDIC2…')
const kd = gz('kanjidic2.xml.gz')
const kanjiInfo = new Map()
for (const m of kd.matchAll(/<character>([\s\S]*?)<\/character>/g)) {
  const b = m[1]
  const c = one(b, 'literal')
  const jlpt = Number(one(b, 'jlpt') ?? 0)
  kanjiInfo.set(c, {
    c,
    on: [...b.matchAll(/<reading r_type="ja_on">([^<]+)<\/reading>/g)].map((x) => x[1]).slice(0, 6),
    kun: [...b.matchAll(/<reading r_type="ja_kun">([^<]+)<\/reading>/g)].map((x) => x[1]).slice(0, 8),
    m: [...b.matchAll(/<meaning>([^<]+)<\/meaning>/g)].map((x) => decode(x[1])).slice(0, 6),
    s: Number(one(b, 'stroke_count') ?? 0),
    // Old 4-level JLPT field: 4 ≈ N5, 3 ≈ N4.
    l: jlpt === 4 ? 5 : jlpt === 3 ? 4 : 0,
    g: Number(one(b, 'grade') ?? 0),
    // Classical (Kangxi) radical number, 1–214.
    r: Number(b.match(/<rad_value rad_type="classical">(\d+)</)?.[1] ?? 0),
  })
}
const wanted = new Set()
for (const k of kanjiInfo.values()) if (k.l) wanted.add(k.c)
for (const w of words.values()) for (const k of [...w.k, ...(w.ak ?? [])]) for (const c of k.match(KANJI_G) ?? []) wanted.add(c)
for (const t of contentText) for (const c of t.match(KANJI_G) ?? []) wanted.add(c)
const kanji = [...wanted].filter((c) => kanjiInfo.has(c) && c !== '々').map((c) => kanjiInfo.get(c))
kanji.sort((a, b) => (b.l - a.l) || (a.g || 99) - (b.g || 99) || a.s - b.s)
console.log(`  ${kanji.length} kanji`)

// ---------- KanjiVG stroke paths ----------
console.log('Parsing KanjiVG…')
const kvg = gz('kanjivg.xml.gz')
const strokes = {}
for (const m of kvg.matchAll(/<kanji id="kvg:kanji_([0-9a-f]{5})">([\s\S]*?)<\/kanji>/g)) {
  const c = String.fromCodePoint(parseInt(m[1], 16))
  if (!wanted.has(c)) continue
  strokes[c] = [...m[2].matchAll(/<path [^>]*\bd="([^"]+)"/g)].map((x) => x[1].replace(/(\d)\.(\d{2})\d+/g, '$1.$2'))
}
const missingStrokes = kanji.filter((k) => !strokes[k.c]).map((k) => k.c)
console.log(`  ${Object.keys(strokes).length} stroke diagrams${missingStrokes.length ? `, missing: ${missingStrokes.join('')}` : ''}`)

// ---------- Example sentence readings (for romaji) ----------
// kuromoji (IPADIC) splits each sentence into words with readings. We store the reading as kana words
// separated by spaces, with the particles は/へ written as they sound (わ/え); the app turns it into romaji.
console.log('Reading example sentences…')
const tokenizer = await new Promise((res, rej) =>
  kuromoji.builder({ dicPath: join(ROOT, 'node_modules/kuromoji/dict') }).build((err, t) => (err ? rej(err) : res(t))),
)
const katakanaToHiragana = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
const PUNCT_JA = new Set(['。', '、', '？', '！', '「', '」', '?', '!', '…', '・'])
function exampleReading(sentence) {
  const words = []
  let open = '' // an opening quote waits for the word it belongs to
  for (const t of tokenizer.tokenize(sentence.normalize('NFKC').replace(/[?]/g, '？').replace(/[!]/g, '！'))) {
    const surface = t.surface_form
    if (t.pos === '記号' || PUNCT_JA.has(surface)) {
      if (surface === '「') open += surface
      else if (PUNCT_JA.has(surface) && words.length) words[words.length - 1] += surface
      continue
    }
    let kana = t.reading && t.reading !== '*' ? katakanaToHiragana(t.reading) : surface
    // Digits + counters (６月 → ろくがつ) are read wrongly by the tokenizer: no romaji for those sentences.
    if (/[0-9]/.test(surface)) return null
    if (KANJI_RE.test(kana)) return null // a word without a reading: better no romaji than a wrong one
    if (t.pos === '助詞' && surface === 'は') kana = 'わ'
    if (t.pos === '助詞' && surface === 'へ') kana = 'え'
    // Endings stay on their word (食べ+て, 行き+ます); です/だ and helper verbs (いる, しまう) are words of their own.
    const copula = t.pos === '助動詞' && /^(で|だ)/.test(surface)
    const attach =
      words.length > 0 &&
      ((t.pos === '助動詞' && !copula) || t.pos_detail_1 === '接尾' || (t.pos === '助詞' && t.pos_detail_1 === '接続助詞' && /^(て|で|ば)$/.test(surface)))
    if (attach && !open) words[words.length - 1] += kana
    else words.push(open + kana)
    open = ''
  }
  return words.join(' ')
}
let readOk = 0
let readFail = 0
for (const w of words.values()) {
  if (!w.x) continue
  const k = exampleReading(w.x.j)
  if (k) { w.x.k = k; readOk++ } else readFail++
}
console.log(`  ${readOk} example readings, ${readFail} skipped (number, or a word without a reading)`)

// ---------- Write ----------
mkdirSync(OUT, { recursive: true })
const order = [...words.values()].sort((a, b) => b.l - a.l || a.r[0].localeCompare(b.r[0], 'ja'))
const write = (name, data) => {
  const text = JSON.stringify(data)
  writeFileSync(join(OUT, name), text + '\n')
  console.log(`  ${name}: ${(text.length / 1024).toFixed(0)} KiB`)
}
write('words.json', order)
write('kanji.json', kanji)
write('strokes.json', strokes)
