// Study lists in the dictionary: what exists, how it is grouped, and where each one opens.
import { KANA_LISTS } from '../content/lists/kana'
import { READING_LISTS } from '../content/lists/readings'
import type { Bilingual } from '../content/schema'
import type { Dict } from './dict'

export type ListKind = 'words' | 'kanji' | 'radicals' | 'kana' | 'readings'

export interface ListInfo {
  slug: string
  kind: ListKind
  title: Bilingual
  /** JLPT level, for word and kanji lists. */
  level?: 4 | 5
}

export interface ListGroup {
  key: string
  title: Bilingual
  lists: ListInfo[]
}

const readings = (group: 'counting' | 'calendar'): ListInfo[] =>
  READING_LISTS.filter((l) => l.group === group).map((l) => ({ slug: l.slug, kind: 'readings', title: l.title }))

export const LIST_GROUPS: ListGroup[] = [
  {
    key: 'vocab',
    title: { id: 'Kosakata', en: 'Vocabulary' },
    lists: [
      { slug: 'vocabulary-n5', kind: 'words', level: 5, title: { id: 'Kosakata N5', en: 'Vocabulary N5' } },
      { slug: 'vocabulary-n4', kind: 'words', level: 4, title: { id: 'Kosakata N4', en: 'Vocabulary N4' } },
    ],
  },
  {
    key: 'kanji',
    title: { id: 'Kanji', en: 'Kanji' },
    lists: [
      { slug: 'kanji-n5', kind: 'kanji', level: 5, title: { id: 'Kanji N5', en: 'Kanji N5' } },
      { slug: 'kanji-n4', kind: 'kanji', level: 4, title: { id: 'Kanji N4', en: 'Kanji N4' } },
      { slug: 'radicals', kind: 'radicals', title: { id: 'Radikal', en: 'Radicals' } },
    ],
  },
  {
    key: 'kana',
    title: { id: 'Kana', en: 'Kana' },
    lists: KANA_LISTS.map((l) => ({ slug: l.slug, kind: 'kana', title: l.title })),
  },
  { key: 'counting', title: { id: 'Angka dan hitungan', en: 'Numbers and counting' }, lists: readings('counting') },
  { key: 'calendar', title: { id: 'Kalender', en: 'Calendar' }, lists: readings('calendar') },
]

/** Kanji of one JLPT level, by school grade, then stroke count. */
export const kanjiOfLevel = (d: Dict, level: number) =>
  [...d.kanji.values()].filter((k) => k.l === level).sort((a, b) => (a.g || 99) - (b.g || 99) || a.s - b.s)

export const findList = (slug: string): ListInfo | undefined => LIST_GROUPS.flatMap((g) => g.lists).find((l) => l.slug === slug)

/** Where a list opens: word lists reuse the dictionary's level filter. */
export const listHref = (l: ListInfo) => (l.kind === 'words' ? `/dict?f=n${l.level}` : `/dict/lists/${l.slug}`)
