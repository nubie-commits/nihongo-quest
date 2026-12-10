import { Fragment } from 'react'

/** Splits "私[わたし]は学生[がくせい]です" into plain text and ruby pairs. */
export function parseFurigana(text: string): Array<string | { base: string; reading: string }> {
  const out: Array<string | { base: string; reading: string }> = []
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

export function JpText({ text, furigana = true, className }: { text: string; furigana?: boolean; className?: string }) {
  return (
    <span lang="ja" className={className}>
      {parseFurigana(text).map((part, i) =>
        typeof part === 'string' ? (
          <Fragment key={i}>{part}</Fragment>
        ) : furigana ? (
          <ruby key={i}>
            {part.base}
            <rp>(</rp>
            <rt>{part.reading}</rt>
            <rp>)</rp>
          </ruby>
        ) : (
          <Fragment key={i}>{part.base}</Fragment>
        ),
      )}
    </span>
  )
}
