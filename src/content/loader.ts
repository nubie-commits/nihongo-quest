import curriculumJson from './curriculum.json'
import { BossFile, Curriculum, StageFile } from './schema'

export const curriculum: Curriculum = Curriculum.parse(curriculumJson)

// Each content file becomes its own lazily loaded chunk (all precached for offline use).
const modules = import.meta.glob<unknown>(['./kana/*.json', './n5/*.json', './n4/*.json', './n3/*.json'], { import: 'default' })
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

/** Where a stage or boss sits in the curriculum. */
export function locate(id: string) {
  for (const [li, level] of curriculum.levels.entries()) {
    const si = level.stages.findIndex((s) => s.id === id)
    if (si >= 0) return { level, levelIndex: li, stageIndex: si, isBoss: false as const }
    if (level.boss?.id === id) return { level, levelIndex: li, stageIndex: level.stages.length, isBoss: true as const }
  }
  return null
}

/** The stage that follows `id` on the map (next stage, then the boss). */
export function nextOnMap(id: string): string | null {
  const loc = locate(id)
  if (!loc) return null
  if (loc.isBoss) {
    const nextLevel = curriculum.levels[loc.levelIndex + 1]
    return nextLevel && !nextLevel.comingSoon ? (nextLevel.stages[0]?.id ?? null) : null
  }
  return loc.level.stages[loc.stageIndex + 1]?.id ?? loc.level.boss?.id ?? null
}
