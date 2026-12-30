import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { curriculum } from '../content/loader'
import type { QuestionType } from '../content/schema'
import { db, displayStreak } from '../db/db'
import { accuracy, masteryOf, tallyAnswers, weakest, type Mastery, type Tally } from '../engine/stats'
import { rankFor } from '../engine/scoring'
import { useProgress } from '../hooks/useProgress'
import { useT } from '../i18n/useT'
import type { StringKey } from '../i18n/strings'
import { X } from '../components/Icons'

/** Particle tag → the particle itself. */
const PARTICLES: Record<string, string> = {
  wa: 'は', ga: 'が', wo: 'を', ni: 'に', de: 'で', e: 'へ', to: 'と', no: 'の', mo: 'も', ka: 'か', kara: 'から', made: 'まで', madeni: 'までに', yori: 'より', ya: 'や', ne: 'ね', yo: 'よ',
}

// Gojūon grid: rows of five, '' = empty cell. Katakana is the same grid shifted by 0x60.
const GOJUON = [
  'あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や ゆ よ', 'らりるれろ', 'わ   を', 'ん    ',
  'がぎぐげご', 'ざじずぜぞ', 'だぢづでど', 'ばびぶべぼ', 'ぱぴぷぺぽ',
].map((row) => [...row].map((c) => (c === ' ' ? '' : c)))
const toKatakana = (c: string) => (c ? String.fromCharCode(c.charCodeAt(0) + 0x60) : '')

const MASTERY_CLASS: Record<Mastery, string> = {
  new: 'bg-surface-2 text-muted',
  weak: 'bg-bad-soft text-bad ring-1 ring-bad/40',
  learning: 'bg-gold/15 text-ink ring-1 ring-gold/40',
  strong: 'bg-ok-soft text-ok ring-1 ring-ok/40',
}
const MASTERY_KEY: Record<Mastery, StringKey> = { new: 'masteryNew', weak: 'masteryWeak', learning: 'masteryLearning', strong: 'masteryStrong' }

type Tallies = ReturnType<typeof tallyAnswers>

export function Stats() {
  const { t, lang } = useT()
  const navigate = useNavigate()
  const { profile, stages, timeAttackBest } = useProgress()
  const [data, setData] = useState<Tallies | null>(null)

  useEffect(() => {
    db.answers.toArray().then((rows) => setData(tallyAnswers(rows)))
  }, [])

  const { rank } = rankFor(profile.xp)
  const mapIds = new Set(curriculum.levels.flatMap((l) => [...l.stages.map((s) => s.id), ...(l.boss ? [l.boss.id] : [])]))
  const totalStages = mapIds.size
  // Rows from stages that are no longer on the map (the first N5 course) are not counted.
  const passed = Object.values(stages).filter((s) => s.passed && mapIds.has(s.stageId)).length

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => navigate('/')} aria-label={t('back')} className="-ml-2 flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-surface-2">
          <X />
        </button>
        <h1 className="text-2xl font-extrabold">{t('stats')}</h1>
      </div>

      <main id="main" tabIndex={-1} className="outline-none">
        <section aria-labelledby="st-overview" className="mt-4">
          <h2 id="st-overview" className="sr-only">{t('statsOverview')}</h2>
          <div className="rounded-2xl bg-brand p-4 text-white">
            <p className="text-sm opacity-90">{lang === 'en' ? rank.en : rank.id}</p>
            <p className="text-2xl font-extrabold"><span lang="ja">{rank.jp}</span> · {t('xp', { n: profile.xp })}</p>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Box label={t('statsAnswered')} value={data ? String(data.overall.total) : '…'} />
            <Box label={t('statsAccuracy')} value={data ? `${accuracy(data.overall)}%` : '…'} />
            <Box label={t('statsStages')} value={`${passed}/${totalStages}`} />
            <Box label={t('statsStreak')} value={String(displayStreak(profile))} />
            <Box label={t('bestComboLabel')} value={`×${profile.bestCombo}`} />
            <Box label={t('statsTaBest')} value={String(timeAttackBest)} />
          </dl>
        </section>

        {data && data.overall.total === 0 && <p className="mt-8 text-center text-muted">{t('statsEmpty')}</p>}

        {data && data.overall.total > 0 && (
          <>
            <Section id="st-type" title={t('statsByType')}>
              <ul className="space-y-2.5">
                {[...data.byType.entries()].sort((a, b) => accuracy(a[1]) - accuracy(b[1])).map(([type, tally]) => (
                  <Bar key={type} label={t(`type_${type as QuestionType}` as StringKey)} tally={tally} />
                ))}
              </ul>
            </Section>

            <Section id="st-particles" title={t('statsParticles')}>
              {weakest(data.particles).length === 0 ? (
                <p className="text-sm text-muted">{t('statsParticlesHint')}</p>
              ) : (
                <ul className="space-y-2.5">
                  {weakest(data.particles).slice(0, 6).map(([p, tally]) => (
                    <Bar key={p} label={<span lang="ja" className="text-lg font-bold">{PARTICLES[p] ?? p}</span>} tally={tally} />
                  ))}
                </ul>
              )}
            </Section>

            <Section id="st-kana" title={t('statsKana')}>
              <Legend />
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <KanaGrid title={t('hiragana')} chars={data.chars} map={(c) => c} />
                <KanaGrid title={t('katakana')} chars={data.chars} map={toKatakana} />
              </div>
              <p className="mt-3 text-xs text-muted">{t('statsKanaHint')}</p>
            </Section>
          </>
        )}
      </main>
    </div>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-6 rounded-2xl border border-line bg-surface p-4">
      <h2 id={id} className="mb-3 text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  )
}

function Box({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface p-3 ring-1 ring-line">
      <dt className="text-xs font-bold text-muted">{label}</dt>
      <dd className="mt-0.5 text-xl font-extrabold tabular-nums">{value}</dd>
    </div>
  )
}

/** Accuracy bar; the percentage is always printed so colour is not the only signal. */
function Bar({ label, tally }: { label: React.ReactNode; tally: Tally }) {
  const { t } = useT()
  const p = accuracy(tally)
  const tone = p >= 90 ? 'bg-ok' : p >= 60 ? 'bg-gold' : 'bg-bad'
  return (
    <li>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-bold">{label}</span>
        <span className="tabular-nums text-muted"><span className="font-bold text-ink">{p}%</span> · {t('answersCount', { n: tally.total })}</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.max(p, 2)}%` }} />
      </div>
    </li>
  )
}

function Legend() {
  const { t } = useT()
  return (
    <ul className="flex flex-wrap gap-2 text-xs">
      {(['strong', 'learning', 'weak', 'new'] as Mastery[]).map((m) => (
        <li key={m} className={`rounded-full px-2 py-0.5 font-bold ${MASTERY_CLASS[m]}`}>{t(MASTERY_KEY[m])}</li>
      ))}
    </ul>
  )
}

function KanaGrid({ title, chars, map }: { title: string; chars: Map<string, Tally>; map: (c: string) => string }) {
  const { t } = useT()
  return (
    <div>
      <h3 className="mb-1.5 text-sm font-bold text-muted">{title}</h3>
      <div className="grid grid-cols-5 gap-1" role="list">
        {GOJUON.flat().map((h, i) => {
          const c = map(h)
          if (!c) return <span key={i} aria-hidden="true" />
          const tally = chars.get(c)
          const m = masteryOf(tally)
          return (
            <span key={i} role="listitem" lang="ja"
              aria-label={`${c}: ${t(MASTERY_KEY[m])}${tally ? `, ${accuracy(tally)}%` : ''}`}
              className={`flex h-9 items-center justify-center rounded-lg text-base font-bold ${MASTERY_CLASS[m]}`}>
              {c}
            </span>
          )
        })}
      </div>
    </div>
  )
}
