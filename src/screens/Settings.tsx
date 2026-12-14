import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { hasJapaneseVoice, speak } from '../audio/tts'
import { Download, Upload, Volume, X } from '../components/Icons'
import { JpText } from '../components/JpText'
import { downloadBackup, parseBackup, restoreBackup } from '../db/backup'
import { kanaToRomaji } from '../engine/kanaToRomaji'
import { useSettings, type Settings as SettingsT } from '../hooks/useSettings'
import { useT } from '../i18n/useT'

const PREVIEW = '私[わたし]は 学生[がくせい]です。'

export function Settings() {
  const { t, lang } = useT()
  const navigate = useNavigate()
  const { settings, update } = useSettings()
  const [voice, setVoice] = useState<boolean | null>(null)
  const [voiceFailed, setVoiceFailed] = useState(false)
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator

  useEffect(() => {
    hasJapaneseVoice().then(setVoice)
  }, [])

  const romajiValue = settings.romaji === null ? 'auto' : settings.romaji ? 'on' : 'off'

  async function onExport() {
    await downloadBackup()
    setStatus({ ok: true, text: t('setExportDone') })
  }

  async function onImport(f: File | undefined) {
    if (!f) return
    setStatus(null)
    try {
      const b = parseBackup(await f.text())
      const date = new Date(b.exportedAt).toLocaleDateString(lang === 'en' ? 'en-GB' : 'id-ID')
      if (!window.confirm(t('setImportConfirm', { stages: b.stages.length, answers: b.answers.length, date }))) return
      await restoreBackup(b)
      setStatus({ ok: true, text: t('setImportDone') })
      // Providers read IndexedDB and settings once on start: reload to pick up the restored data.
      setTimeout(() => window.location.reload(), 600)
    } catch (e) {
      const msg = e instanceof Error ? e.message : ''
      setStatus({ ok: false, text: msg === 'not-json' ? t('setImportNotJson') : msg === 'invalid' ? t('setImportInvalid') : t('setImportFailed') })
    } finally {
      if (file.current) file.current.value = ''
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => navigate('/')} aria-label={t('back')} className="-ml-2 flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-surface-2">
          <X />
        </button>
        <h1 className="text-2xl font-extrabold">{t('settings')}</h1>
      </div>

      <main id="main" tabIndex={-1} className="outline-none">
        <Group title={t('setDisplay')}>
          <Row label={t('setLanguage')}>
            <Segmented label={t('setLanguage')} value={settings.lang} onChange={(v) => update({ lang: v })}
              options={[{ value: 'id', label: 'Indonesia' }, { value: 'en', label: 'English' }]} />
          </Row>
          <Row label={t('setTheme')}>
            <Segmented label={t('setTheme')} value={settings.theme} onChange={(v) => update({ theme: v })}
              options={[{ value: 'light', label: t('setThemeLight') }, { value: 'dark', label: t('setThemeDark') }]} />
          </Row>
        </Group>

        <Group title={t('setJapanese')}>
          <Row label={t('setFurigana')} hint={t('setFuriganaHint')}>
            <Switch label={t('setFurigana')} checked={settings.furigana} onChange={(v) => update({ furigana: v })} />
          </Row>
          <Row label={t('setRomaji')} hint={t('setRomajiHint')} stack>
            <Segmented<'auto' | 'on' | 'off'> label={t('setRomaji')} value={romajiValue}
              onChange={(v) => update({ romaji: v === 'auto' ? null : v === 'on' } satisfies Partial<SettingsT>)}
              options={[{ value: 'auto', label: t('setRomajiAuto') }, { value: 'on', label: t('setRomajiOn') }, { value: 'off', label: t('setRomajiOff') }]} />
          </Row>
          <div className="rounded-2xl bg-surface-2 p-3" aria-live="polite">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">{t('setPreview')}</p>
            <p className="mt-1 text-2xl font-bold leading-[2.2]"><JpText text={PREVIEW} /></p>
            {settings.romaji && <p lang="ja-Latn" className="text-sm text-muted">{kanaToRomaji(PREVIEW)}</p>}
          </div>
        </Group>

        <Group title={t('setSound')}>
          <Row label={t('setSfx')} hint={t('setSfxHint')}>
            <Switch label={t('setSfx')} checked={settings.sound} onChange={(v) => update({ sound: v })} />
          </Row>
          <Row label={t('setVibration')} hint={canVibrate ? t('setVibrationHint') : t('setVibrationNone')}>
            <Switch label={t('setVibration')} checked={settings.vibration && canVibrate} disabled={!canVibrate}
              onChange={(v) => { update({ vibration: v }); if (v) navigator.vibrate?.(60) }} />
          </Row>
          <Row label={t('setVoice')} hint={voiceFailed ? t('setVoiceFailed') : voice === null ? '…' : voice ? t('setVoiceOk') : t('setVoiceMissing')}>
            <button type="button"
              onClick={() => {
                setVoiceFailed(false)
                // Try even when no voice was detected: Android often lists none but can still speak.
                if (!speak('こんにちは。にほんご クエスト です。', 0.9, () => setVoiceFailed(true))) setVoiceFailed(true)
                hasJapaneseVoice().then(setVoice)
              }}
              className="flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-line px-3 text-sm font-bold disabled:opacity-50">
              <Volume width={18} height={18} /> {t('setVoiceTest')}
            </button>
          </Row>
        </Group>

        <Group title={t('setData')}>
          <p className="text-sm text-muted">{t('setDataHint')}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button type="button" onClick={onExport}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-4 font-bold text-white shadow-[0_4px_0_var(--nq-brand-strong)] active:translate-y-[3px] active:shadow-none">
              <Download width={20} height={20} /> {t('setExport')}
            </button>
            <button type="button" onClick={() => file.current?.click()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-line bg-surface px-4 font-bold">
              <Upload width={20} height={20} /> {t('setImport')}
            </button>
            <input ref={file} type="file" accept="application/json,.json" className="hidden" aria-hidden tabIndex={-1}
              onChange={(e) => onImport(e.target.files?.[0])} />
          </div>
          {status && (
            <p role="status" className={`rounded-xl px-3 py-2 text-sm font-medium ${status.ok ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'}`}>{status.text}</p>
          )}
        </Group>

        <p className="mt-8 text-center text-sm">
          <Link to="/credits" className="inline-flex min-h-11 items-center text-muted underline">{t('setAbout')}</Link>
        </p>
      </main>
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="mt-6">
      <h2 id={id} className="text-sm font-bold uppercase tracking-wide text-muted">{title}</h2>
      <div className="mt-2 space-y-4 rounded-3xl border border-line bg-surface p-4">{children}</div>
    </section>
  )
}

function Row({ label, hint, stack, children }: { label: string; hint?: string; stack?: boolean; children: ReactNode }) {
  return (
    <div className={stack ? 'space-y-2' : 'flex items-center gap-3'}>
      <div className="min-w-0 flex-1">
        <p className="font-bold">{label}</p>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function Switch({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={`relative h-11 w-[4.25rem] rounded-full p-1.5 transition disabled:opacity-50 ${checked ? 'bg-brand' : 'bg-surface-2 ring-1 ring-line'}`}>
      <span className={`block h-8 w-8 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${checked ? 'translate-x-6' : ''}`} />
    </button>
  )
}

function Segmented<V extends string>({ label, value, options, onChange }: { label: string; value: V; options: { value: V; label: string }[]; onChange: (v: V) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-2xl bg-surface-2 p-1">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`min-h-11 flex-1 rounded-xl px-3 text-sm font-bold transition ${value === o.value ? 'bg-surface text-ink shadow ring-1 ring-line' : 'text-muted'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
