import { describe, expect, it } from 'vitest'
import { curriculum, locate, mapPath, nextStepAfter, partsOf, splitPart, studyPath } from './loader'

describe('sub-chapters', () => {
  it('splits only sub-chapter ids, not stage ids with a dash', () => {
    expect(splitPart('c01.2')).toEqual({ stageId: 'c01', part: 2 })
    expect(splitPart('n5-09.3')).toEqual({ stageId: 'n5-09', part: 3 })
    expect(splitPart('n5-09')).toBeNull()
  })

  it('leads through each part, the chapter quiz, then the next chapter', () => {
    const last = partsOf('c01').length
    expect(nextStepAfter('c01.1')).toEqual({ id: 'c01.2', to: '/lesson/c01.2' })
    expect(nextStepAfter(`c01.${last}`)).toEqual({ id: 'c01', to: '/play/c01' })
    expect(nextStepAfter('c01')).toEqual({ id: 'c02', to: '/chapter/c02' })
    expect(nextStepAfter('c05')).toEqual({ id: 's1-test', to: '/play/s1-test' })
    expect(nextStepAfter('s1-test')).toEqual({ id: 'c06', to: '/chapter/c06' })
  })

  it('goes back to the chapter page, and leaves Kana as it was', () => {
    expect(mapPath('c01.3')).toBe('/chapter/c01')
    expect(locate('c01.3')?.level.id).toBe('s1')
    const kana = curriculum.levels.find((l) => l.track === 'kana')!.stages[0].id
    expect(mapPath(kana)).toBe('/kana')
    expect(studyPath(kana)).toBe(`/lesson/${kana}`)
  })
})
