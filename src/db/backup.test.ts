import { describe, expect, it } from 'vitest'
import { BACKUP_APP, BACKUP_VERSION, backupFileName, parseBackup } from './backup'

const valid = {
  app: BACKUP_APP,
  version: BACKUP_VERSION,
  exportedAt: '2026-12-11T10:00:00.000Z',
  settings: { lang: 'id', romaji: null },
  stages: [{ stageId: 'h01', level: 'kana', bestScore: 90, stars: 2, passed: true, attempts: 1, lastQuestionIds: ['h01-q001'], updatedAt: 1 }],
  answers: [{ id: 1, questionId: 'h01-q001', stageId: 'h01', type: 'kana_to_romaji', tags: ['char:あ'], correct: true, chosen: 'a', at: 1 }],
  kv: [{ key: 'profile', value: { xp: 120, streak: 2, lastActiveDay: '2026-12-10', bestCombo: 5 } }],
  srs: [{ questionId: 'h01-q002', stageId: 'h01', box: 1, due: '2026-12-11', lapses: 1, updatedAt: 1 }],
}

describe('backup', () => {
  it('accepts a valid backup', () => {
    const b = parseBackup(JSON.stringify(valid))
    expect(b.stages).toHaveLength(1)
    expect(b.kv[0].key).toBe('profile')
  })
  it('keeps starred dictionary words, and reads older backups without them', () => {
    expect(parseBackup(JSON.stringify(valid)).words).toEqual([])
    const b = parseBackup(JSON.stringify({ ...valid, words: [{ id: 1358280, addedAt: 5 }] }))
    expect(b.words).toEqual([{ id: 1358280, addedAt: 5 }])
  })
  it('rejects text that is not JSON', () => {
    expect(() => parseBackup('hello')).toThrow('not-json')
  })
  it('rejects another app, a newer version, or broken rows', () => {
    expect(() => parseBackup(JSON.stringify({ ...valid, app: 'other' }))).toThrow('invalid')
    expect(() => parseBackup(JSON.stringify({ ...valid, version: BACKUP_VERSION + 1 }))).toThrow('invalid')
    expect(() => parseBackup(JSON.stringify({ ...valid, srs: [{ ...valid.srs[0], box: 9 }] }))).toThrow('invalid')
    expect(() => parseBackup(JSON.stringify({ ...valid, answers: [{ ...valid.answers[0], type: 'nope' }] }))).toThrow('invalid')
  })
  it('names the file by date', () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe('nihongo-quest-2026-01-05.json')
  })
})
