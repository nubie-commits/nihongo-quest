import { Fragment } from 'react'
import { useSettings } from '../hooks/useSettings'

type Part = string | { base: string; reading: string }

/** Splits "私[わたし]は学生[がくせい]です" into plain text and ruby pairs. */
export function parseFurigana(text: string): Part[] {
  const out: Part[] = []
  const re = /([㐀-鿿豈-﫿々〆ヶ]+)\[([^\]]+)\]/g
  let last = 0
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push({ base: m[1], reading: m[2] })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** Strips furigana markup, leaving the plain Japanese (used for TTS and comparisons). */
export const plainJp = (text: string) => text.replace(/\[[^\]]+\]/g, '')

/**
 * Text for the speech voice: each kanji run is replaced by its furigana, so the voice reads
 * the reading taught here. Bare kanji are ambiguous: some voices read 八 as や instead of はち.
 */
export const speechJp = (text: string) => plainJp(text.replace(/[\u3400-\u9fff\uf900-\ufaff々〆ヶ]+\[([^\]]+)\]/g, '$1'))

/**
 * Japanese text with optional furigana (follows the furigana setting unless forced).
 * `underline` marks the first occurrence of a word (kanji reading questions) without furigana.
 */
export function JpText({ text, furigana, className, underline }: { text: string; furigana?: boolean; className?: string; underline?: string }) {
  const { settings } = useSettings()
  const ruby = furigana ?? settings.furigana
  const render = (t: string, keyBase: string) =>
    parseFurigana(t).map((part, i) =>
      typeof part === 'string' ? (
        <Fragment key={keyBase + i}>{part}</Fragment>
      ) : ruby ? (
        <ruby key={keyBase + i}>
          {part.base}
          <rp>(</rp>
          <rt>{part.reading}</rt>
          <rp>)</rp>
        </ruby>
      ) : (
        <Fragment key={keyBase + i}>{part.base}</Fragment>
      ),
    )
  if (underline && text.includes(underline)) {
    const at = text.indexOf(underline)
    return (
      <span lang="ja" className={className}>
        {render(text.slice(0, at), 'a')}
        <span className="underline decoration-brand decoration-[3px] underline-offset-[6px]">{underline}</span>
        {render(text.slice(at + underline.length), 'b')}
      </span>
    )
  }
  return <span lang="ja" className={className}>{render(text, 'x')}</span>
}
