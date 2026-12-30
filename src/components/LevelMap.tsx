import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { CurriculumLevel } from '../content/schema'
import { useProgress } from '../hooks/useProgress'
import { useT } from '../i18n/useT'
import { Crown, Lock } from './Icons'
import { Stars } from './Stars'

// Horizontal offsets (px) that make the stage path zig-zag down the screen.
const ZIGZAG = [0, 56, 84, 56, 0, -56, -84, -56]

/** A big square shortcut: Daily, Review, Time Attack. */
export function ModeLink({ to, icon, label, badge, highlight }: { to: string; icon: ReactNode; label: string; badge: string | null; highlight: boolean }) {
  return (
    <Link to={to}
      className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 text-center text-sm font-bold transition active:translate-y-[2px] ${highlight ? 'border-brand bg-brand-soft text-brand-strong' : 'border-line bg-surface text-ink'}`}>
      {icon}
      <span className="leading-tight">{label}</span>
      {badge && <span className={`rounded-full px-2 text-xs font-medium ${highlight ? 'bg-brand text-white' : 'bg-surface-2 text-muted'}`}>{badge}</span>}
    </Link>
  )
}

/** One level as a zig-zag path of stage nodes, ending with its boss (the Kana map). */
export function LevelSection({ level, levelIndex, pick }: { level: CurriculumLevel; levelIndex: number; pick: (b: { id: string; en: string }) => string }) {
  const { t } = useT()
  const { stages, isUnlocked, isLevelUnlocked, isPassed } = useProgress()
  const unlocked = isLevelUnlocked(levelIndex)
  const done = level.stages.filter((s) => isPassed(s.id)).length
  const current = useRef<HTMLAnchorElement>(null)
  const currentId = [...level.stages.map((s) => s.id), ...(level.boss ? [level.boss.id] : [])].find((id) => isUnlocked(id) && !isPassed(id))

  useEffect(() => {
    current.current?.scrollIntoView({ block: 'center' })
  }, [])

  const nodes = [
    ...level.stages.map((s) => ({ id: s.id, title: pick(s.title), glyph: s.glyph, boss: false })),
    ...(level.boss ? [{ id: level.boss.id, title: pick(level.boss.title), glyph: '', boss: true }] : []),
  ]

  return (
    <section aria-labelledby={`lvl-${level.id}`} className="mt-6">
      <div className={`rounded-3xl p-4 ${unlocked ? 'bg-brand text-white' : 'bg-surface-2 text-muted'}`}>
        <h2 id={`lvl-${level.id}`} className="text-xl font-extrabold">{pick(level.title)}</h2>
        <p className={unlocked ? 'text-white/90' : ''}>{pick(level.subtitle)}</p>
        {unlocked && level.stages.length > 0 && (
          <>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/25" aria-hidden>
              <div className="h-full rounded-full bg-white transition-all" style={{ width: `${(done / level.stages.length) * 100}%` }} />
            </div>
            <p className="mt-1 text-sm text-white/90">{t('levelProgress', { done, total: level.stages.length })}</p>
          </>
        )}
        {!unlocked && (
          <p className="mt-2 inline-flex items-center gap-1 text-sm"><Lock width={16} height={16} /> {level.comingSoon ? t('comingSoon') : t('levelLockedHint')}</p>
        )}
      </div>

      {nodes.length > 0 && (
        <ol className="mt-6 flex flex-col items-center gap-5">
          {nodes.map((n, i) => {
            const open = isUnlocked(n.id)
            const passed = isPassed(n.id)
            const stars = stages[n.id]?.stars ?? 0
            const isCurrent = n.id === currentId
            const state = passed ? t('statePassed') : open ? t('stateOpen') : t('stateLocked')
            const circle = [
              'relative flex items-center justify-center rounded-full font-extrabold transition',
              n.boss ? 'h-24 w-24 text-lg' : 'h-[72px] w-[72px] text-2xl',
              passed && 'bg-gold text-white shadow-[0_5px_0_#b45309]',
              open && !passed && 'bg-brand text-white shadow-[0_5px_0_var(--nq-brand-strong)] active:translate-y-[4px] active:shadow-none',
              !open && 'bg-surface-2 text-muted',
              isCurrent && 'ring-4 ring-brand/30 ring-offset-4 ring-offset-bg',
            ].filter(Boolean).join(' ')
            const body = (
              <>
                <span className={circle}>
                  {!open ? <Lock /> : n.boss ? <Crown width={36} height={36} /> : <span lang="ja">{n.glyph}</span>}
                </span>
                <span className="mt-1.5 flex flex-col items-center">
                  {passed && <Stars n={stars} />}
                  <span className={`mt-0.5 max-w-44 text-center text-sm leading-tight ${open ? 'font-bold' : 'text-muted'}`}>{n.title}</span>
                  {n.boss && open && !passed && <span className="mt-0.5 max-w-48 text-center text-xs text-muted">{t('bossJump')}</span>}
                </span>
              </>
            )
            return (
              <li key={n.id} style={{ transform: `translateX(${ZIGZAG[i % ZIGZAG.length]}px)` }}>
                {open ? (
                  <Link to={n.boss ? `/play/${n.id}` : `/lesson/${n.id}`} ref={isCurrent ? current : undefined} aria-label={t('stageNode', { title: n.title, state })}
                    className="flex flex-col items-center rounded-3xl p-1">
                    {body}
                  </Link>
                ) : (
                  <div aria-label={t('stageNode', { title: n.title, state })} role="img" className="flex flex-col items-center p-1">{body}</div>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
