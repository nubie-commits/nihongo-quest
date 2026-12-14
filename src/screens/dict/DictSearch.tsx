import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRight, Search, X } from '../../components/Icons'
import { searchKanji, searchWords, type Word } from '../../dict/dict'
import { DictHeader, QuizLink, StatusText, WordRow } from '../../dict/ui'
import { useDict, useMyWords } from '../../dict/useDict'
import { useT } from '../../i18n/useT'
import { loadGrammar, searchGrammar, type GrammarPoint } from '../../grammar/grammar'
import { GrammarRow } from '../grammar/Grammar'

type Filter = 'all' | 'n5' | 'n4' | 'mine'
const PAGE = 80

/** /dict — search box, level filters and "My words". The query lives in the URL so Back keeps it. */
export function DictSearch() {
  const { t, lang } = useT()
  const { dict, error } = useDict()
  const { ids } = useMyWords()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const filter = (params.get('f') as Filter) || 'all'
  const deferred = useDeferredValue(query)
  const [shown, setShown] = useState(PAGE)
  const starred = useMemo(() => new Set(ids ?? []), [ids])

  const set = (next: { q?: string; f?: Filter }) => {
    const p = new URLSearchParams(params)
    if (next.q !== undefined) (next.q ? p.set('q', next.q) : p.delete('q'))
    if (next.f !== undefined) (next.f === 'all' ? p.delete('f') : p.set('f', next.f))
    setShown(PAGE)
    setParams(p, { replace: true })
  }

  const { words, kanji } = useMemo(() => {
    if (!dict) return { words: [] as Word[], kanji: [] }
    const inFilter = (w: Word) => filter === 'all' || (filter === 'n5' && w.l === 5) || (filter === 'n4' && w.l === 4) || (filter === 'mine' && starred.has(w.i))
    if (deferred.trim()) {
      return { words: searchWords(dict, deferred, 200, lang).filter(inFilter), kanji: filter === 'all' ? searchKanji(dict, deferred) : [] }
    }
    if (filter === 'mine') return { words: (ids ?? []).map((i) => dict.byId.get(i)).filter((w): w is Word => !!w), kanji: [] }
    if (filter === 'n5' || filter === 'n4') return { words: dict.words.filter(inFilter), kanji: [] }
    return { words: [], kanji: [] }
  }, [dict, deferred, filter, starred, ids, lang])

  // Grammar points matching the search; the grammar data loads on the first search.
  const [grammar, setGrammar] = useState<GrammarPoint[] | null>(null)
  const searching = !!deferred.trim() && filter === 'all'
  useEffect(() => {
    if (searching && !grammar) loadGrammar().then(setGrammar, () => {})
  }, [searching, grammar])
  const grammarFound = useMemo(() => (grammar && searching ? searchGrammar(grammar, deferred) : []), [grammar, searching, deferred])

  const counts = useMemo(() => ({ n5: dict?.words.filter((w) => w.l === 5).length ?? 0, n4: dict?.words.filter((w) => w.l === 4).length ?? 0 }), [dict])
  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: t('dictAll') },
    { key: 'n5', label: 'N5' },
    { key: 'n4', label: 'N4' },
    { key: 'mine', label: t('dictMine', { n: ids?.length ?? 0 }) },
  ]

  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DictHeader title={t('dict')} right={
        filter === 'n5' || filter === 'n4' ? <QuizLink slug={`vocabulary-${filter}`} />
        : filter === 'mine' && (ids?.length ?? 0) > 0 ? <QuizLink slug="my-words" /> : undefined
      } />
      <main id="main" tabIndex={-1} className="px-4 outline-none">
        <form role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur() }} className="mt-3">
          <label htmlFor="dict-q" className="sr-only">{t('dictSearch')}</label>
          <div className="flex items-center gap-2 rounded-2xl border-2 border-line bg-surface px-3 focus-within:border-brand">
            <Search className="shrink-0 text-muted" width={20} height={20} />
            <input id="dict-q" type="search" value={query} onChange={(e) => set({ q: e.target.value })} placeholder={t('dictSearch')}
              autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search"
              className="min-h-12 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden" />
            {query && (
              <button type="button" onClick={() => set({ q: '' })} aria-label={t('dismiss')} className="-mr-1 flex h-11 w-11 items-center justify-center rounded-xl text-muted">
                <X width={20} height={20} />
              </button>
            )}
          </div>
          <p className="mt-1 px-1 text-xs text-muted">{t('dictSearchHint')}</p>
        </form>

        <div role="radiogroup" aria-label={t('dict')} className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {filters.map((f) => (
            <button key={f.key} type="button" role="radio" aria-checked={filter === f.key} onClick={() => set({ f: f.key })}
              className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-bold ${filter === f.key ? 'bg-ink text-bg' : 'bg-surface-2 text-ink'}`}>
              {f.label}
            </button>
          ))}
        </div>

        {error && <StatusText>{t('dictLoadFailed')}</StatusText>}
        {!dict && !error && <StatusText>{t('dictLoading')}</StatusText>}

        {dict && kanji.length > 0 && (
          <section aria-labelledby="k-res" className="mt-4">
            <h2 id="k-res" className="sr-only">{t('dictKanjiResults')}</h2>
            <ul className="flex flex-wrap gap-2">
              {kanji.map((k) => (
                <li key={k.c}>
                  <Link to={`/dict/k/${encodeURIComponent(k.c)}`} className="flex min-h-16 items-center gap-2 rounded-2xl border-2 border-line bg-surface px-3 py-2 hover:border-brand">
                    <span lang="ja" className="text-3xl font-bold">{k.c}</span>
                    <span className="max-w-32 text-sm leading-tight text-muted">{k.m.slice(0, 2).join(', ')}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {dict && !query.trim() && filter === 'all' && (
          <div className="mt-6 grid grid-cols-2 gap-3">
            {(['n5', 'n4'] as const).map((lv) => (
              <button key={lv} type="button" onClick={() => set({ f: lv })}
                className="flex min-h-24 flex-col items-start justify-center rounded-2xl border-2 border-line bg-surface p-4 text-left hover:border-brand">
                <span className="text-2xl font-extrabold">{lv.toUpperCase()}</span>
                <span className="text-sm text-muted">{t('dictBrowse', { level: lv.toUpperCase() })}</span>
                <span className="text-sm font-bold">{t('dictWords', { n: counts[lv] })}</span>
              </button>
            ))}
            <Link to="/grammar" className="col-span-2 flex min-h-16 items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 py-3 hover:border-brand">
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold">{t('grammar')}</span>
                <span className="block text-sm text-muted">{t('grammarHint')}</span>
              </span>
              <ChevronRight className="shrink-0 text-muted" width={18} height={18} />
            </Link>
            <Link to="/dict/lists" className="col-span-2 flex min-h-16 items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 py-3 hover:border-brand">
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold">{t('dictLists')}</span>
                <span className="block text-sm text-muted">{t('dictListsHint')}</span>
              </span>
              <ChevronRight className="shrink-0 text-muted" width={18} height={18} />
            </Link>
          </div>
        )}

        {dict && filter === 'mine' && !query.trim() && words.length === 0 && <StatusText>{t('dictEmptyMine')}</StatusText>}
        {grammarFound.length > 0 && (
          <section aria-labelledby="g-res" className="mt-4">
            <h2 id="g-res" className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">{t('grammarResults')}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border-2 border-line bg-surface">
              {grammarFound.slice(0, 5).map((g) => <GrammarRow key={g.id} g={g} />)}
            </ul>
          </section>
        )}

        {dict && query.trim() && words.length === 0 && kanji.length === 0 && grammarFound.length === 0 && <StatusText>{t('dictNoResults', { q: query.trim() })}</StatusText>}

        {words.length > 0 && (
          <section aria-labelledby="w-res" className="mt-4">
            <h2 id="w-res" className="sr-only">{t('dictWordResults')}</h2>
            <ul className="-mx-3 divide-y divide-line">
              {words.slice(0, shown).map((w) => <WordRow key={w.i} w={w} starred={starred.has(w.i)} />)}
            </ul>
            {words.length > shown && (
              <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-3 min-h-12 w-full rounded-2xl bg-surface-2 font-bold">
                + {words.length - shown}
              </button>
            )}
          </section>
        )}

        <p className="mt-10 text-center text-xs text-muted">
          <Link to="/credits" className="inline-flex min-h-11 items-center underline">{t('dictCredits')}</Link>
        </p>
      </main>
    </div>
  )
}
