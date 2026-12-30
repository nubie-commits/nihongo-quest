import curriculumJson from './curriculum.json'
import { BossFile, Curriculum, StageFile, type CurriculumLevel } from './schema'

export const curriculum: Curriculum = Curriculum.parse(curriculumJson)

// Each content file becomes its own lazily loaded chunk (all precached for offline use).
// n5/ holds the first course's stages: some are chapters of Level 4, all still back old review items.
const modules = import.meta.glob<unknown>(['./kana/*.json', './course/*.json', './n5/*.json', './n4/*.json', './n3/*.json'], { import: 'default' })
const byId = new Map(Object.entries(modules).map(([path, load]) => [path.split('/').pop()!.replace('.json', ''), load]))

const stageCache = new Map<string, Promise<StageFile>>()
const bossCache = new Map<string, Promise<BossFile>>()

export function loadStage(id: string): Promise<StageFile> {
  if (!stageCache.has(id)) {
    const load = byId.get(id)
    if (!load) return Promise.reject(new Error(`Unknown stage ${id}`))
    stageCache.set(id, load().then((d) => StageFile.parse(d)))
  }
  return stageCache.get(id)!
}

export function loadBoss(id: string): Promise<BossFile> {
  if (!bossCache.has(id)) {
    const load = byId.get(id)
    if (!load) return Promise.reject(new Error(`Unknown boss ${id}`))
    bossCache.set(id, load().then((d) => BossFile.parse(d)))
  }
  return bossCache.get(id)!
}

export function isBossId(id: string): boolean {
  return curriculum.levels.some((l) => l.boss?.id === id)
}

/** Splits a sub-chapter id (c01.2) into its chapter and number; null for any other id. */
export function splitPart(id: string): { stageId: string; part: number } | null {
  const m = id.match(/^(.+)\.(\d+)$/)
  return m ? { stageId: m[1], part: Number(m[2]) } : null
}

export const partId = (stageId: string, part: number) => `${stageId}.${part}`

/** A chapter's sub-chapters with their ids (none for Kana stages and tests). */
export function partsOf(stageId: string) {
  const stage = curriculum.levels.flatMap((l) => l.stages).find((s) => s.id === stageId)
  return (stage?.parts ?? []).map((p, i) => ({ ...p, id: partId(stageId, i + 1), n: i + 1 }))
}

/** Where a stage, sub-chapter or boss sits in the curriculum (a sub-chapter sits where its chapter does). */
export function locate(anyId: string) {
  const id = splitPart(anyId)?.stageId ?? anyId
  for (const [li, level] of curriculum.levels.entries()) {
    const si = level.stages.findIndex((s) => s.id === id)
    if (si >= 0) return { level, levelIndex: li, stageIndex: si, isBoss: false as const }
    if (level.boss?.id === id) return { level, levelIndex: li, stageIndex: level.stages.length, isBoss: true as const }
  }
  return null
}

/** The level before `levelIndex` in the same track (kana or course), if any. */
export function previousLevel(levelIndex: number): CurriculumLevel | null {
  const track = curriculum.levels[levelIndex]?.track
  for (let i = levelIndex - 1; i >= 0; i--) if (curriculum.levels[i].track === track) return curriculum.levels[i]
  return null
}

/** The level after `levelIndex` in the same track, if any. */
export function nextLevel(levelIndex: number): CurriculumLevel | null {
  const track = curriculum.levels[levelIndex]?.track
  return curriculum.levels.slice(levelIndex + 1).find((l) => l.track === track) ?? null
}

/** Whether quizzes and lessons of this stage or test show romaji by default. */
export function romajiByDefault(id: string): boolean {
  return locate(id)?.level.romaji ?? false
}

/** The page that lists `id`: the Kana map, the chapter page for a chapter and its parts, or the level page. */
export function mapPath(id: string): string {
  const loc = locate(id)
  if (!loc) return '/'
  if (loc.level.track === 'kana') return '/kana'
  const stageId = splitPart(id)?.stageId ?? id
  return partsOf(stageId).length ? `/chapter/${stageId}` : `/challenge/${loc.level.id}`
}

/** Where a learner goes to work on `id`: a test's quiz, a chapter's page, or a lesson. */
export function studyPath(id: string): string {
  if (isBossId(id)) return `/play/${id}`
  return partsOf(id).length ? `/chapter/${id}` : `/lesson/${id}`
}

/** What follows `id`: the next sub-chapter, then the chapter's quiz, then the next stage or test. */
export function nextStepAfter(id: string): { id: string; to: string } | null {
  const p = splitPart(id)
  if (p) {
    const next = partsOf(p.stageId)[p.part]
    return next ? { id: next.id, to: `/lesson/${next.id}` } : { id: p.stageId, to: `/play/${p.stageId}` }
  }
  const next = nextOnMap(id)
  return next ? { id: next, to: studyPath(next) } : null
}

/** The stage that follows `id` on the map (next stage, then the test, then the next level). */
export function nextOnMap(id: string): string | null {
  const loc = locate(id)
  if (!loc) return null
  if (loc.isBoss) {
    const next = nextLevel(loc.levelIndex)
    return next && !next.comingSoon ? (next.stages[0]?.id ?? null) : null
  }
  return loc.level.stages[loc.stageIndex + 1]?.id ?? loc.level.boss?.id ?? null
}
