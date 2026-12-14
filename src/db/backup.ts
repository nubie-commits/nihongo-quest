// Progress backup: every IndexedDB table plus settings, as one JSON file the learner keeps.
import { z } from 'zod'
import { QuestionType } from '../content/schema'
import { db } from './db'

export const BACKUP_APP = 'nihongo-quest'
export const BACKUP_VERSION = 1
const SETTINGS_KEY = 'nq-settings'

const Stage = z.object({
  stageId: z.string(),
  level: z.enum(['kana', 'n5', 'n4', 'n3']),
  bestScore: z.number(),
  stars: z.number().int().min(0).max(3),
  passed: z.boolean(),
  attempts: z.number(),
  lastQuestionIds: z.array(z.string()),
  updatedAt: z.number(),
})
const Answer = z.object({
  id: z.number().optional(),
  questionId: z.string(),
  stageId: z.string(),
  type: QuestionType,
  tags: z.array(z.string()),
  correct: z.boolean(),
  chosen: z.string(),
  at: z.number(),
})
const Srs = z.object({
  questionId: z.string(),
  stageId: z.string(),
  box: z.number().int().min(1).max(5),
  due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  lapses: z.number(),
  updatedAt: z.number(),
})
const Kv = z.object({ key: z.string(), value: z.unknown() })
/** Starred dictionary words; older backups have none. */
const MyWord = z.object({ id: z.number().int(), addedAt: z.number() })

export const Backup = z.object({
  app: z.literal(BACKUP_APP),
  version: z.number().int().min(1).max(BACKUP_VERSION),
  exportedAt: z.string(),
  settings: z.record(z.string(), z.unknown()).nullable(),
  stages: z.array(Stage),
  answers: z.array(Answer),
  kv: z.array(Kv),
  srs: z.array(Srs),
  words: z.array(MyWord).default([]),
})
export type Backup = z.infer<typeof Backup>

export async function createBackup(): Promise<Backup> {
  const [stages, answers, kv, srs, words] = await Promise.all([db.stages.toArray(), db.answers.toArray(), db.kv.toArray(), db.srs.toArray(), db.words.toArray()])
  let settings: Record<string, unknown> | null = null
  try {
    settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null')
  } catch {
    settings = null
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), settings, stages, answers, kv, srs, words }
}

export function backupFileName(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `nihongo-quest-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`
}

/** Offers the backup as a file download. */
export async function downloadBackup(): Promise<void> {
  const blob = new Blob([JSON.stringify(await createBackup())], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = backupFileName()
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Parses and validates a backup file's text. Throws a readable Error when it is not a valid backup. */
export function parseBackup(text: string): Backup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('not-json')
  }
  const r = Backup.safeParse(raw)
  if (!r.success) throw new Error('invalid')
  return r.data
}

/** Replaces all progress with the backup's, in one transaction: on failure nothing changes. */
export async function restoreBackup(b: Backup): Promise<void> {
  await db.transaction('rw', [db.stages, db.answers, db.kv, db.srs, db.words], async () => {
    await Promise.all([db.stages.clear(), db.answers.clear(), db.kv.clear(), db.srs.clear(), db.words.clear()])
    await db.stages.bulkPut(b.stages)
    await db.answers.bulkPut(b.answers)
    await db.kv.bulkPut(b.kv)
    await db.srs.bulkPut(b.srs)
    await db.words.bulkPut(b.words)
  })
  if (b.settings) localStorage.setItem(SETTINGS_KEY, JSON.stringify(b.settings))
}
