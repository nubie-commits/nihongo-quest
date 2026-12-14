import type { ReactNode } from 'react'
import { DictHeader } from '../dict/ui'
import { useT } from '../i18n/useT'

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand-strong underline">
      {children}
    </a>
  )
}

function Source({ text, links }: { text: string; links: [string, string][] }) {
  return (
    <li className="rounded-2xl bg-surface p-4 ring-1 ring-line">
      <p>{text}</p>
      <p className="mt-1 flex flex-wrap gap-x-4">
        {links.map(([label, href]) => <Ext key={href} href={href}>{label}</Ext>)}
      </p>
    </li>
  )
}

/** /credits — attribution required by the dictionary data licences. */
export function Credits() {
  const { t } = useT()
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DictHeader title={t('credits')} />
      <main id="main" tabIndex={-1} className="px-4 outline-none">
        <p className="mt-4 text-muted">{t('creditsIntro')}</p>
        <ul className="mt-4 space-y-3">
          <Source text={t('creditsJmdict')} links={[
            ['JMdict', 'https://www.edrdg.org/jmdict/j_jmdict.html'],
            ['KANJIDIC2', 'https://www.edrdg.org/wiki/index.php/KANJIDIC_Project'],
            ['EDRDG licence', 'https://www.edrdg.org/edrdg/licence.html'],
            ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
          ]} />
          <Source text={t('creditsTatoeba')} links={[
            ['Tatoeba', 'https://tatoeba.org'],
            ['CC BY 2.0 FR', 'https://creativecommons.org/licenses/by/2.0/fr/'],
          ]} />
          <Source text={t('creditsKanjivg')} links={[
            ['KanjiVG', 'http://kanjivg.tagaini.net'],
            ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'],
          ]} />
          <Source text={t('creditsJlpt')} links={[
            ['jlpt-word-list', 'https://github.com/elzup/jlpt-word-list'],
            ['tanos.co.uk', 'http://www.tanos.co.uk/jlpt/'],
          ]} />
        </ul>
        <p className="mt-4 text-sm text-muted">{t('creditsShareAlike')}</p>
        <p className="mt-2 text-sm text-muted">{t('creditsNoEndorse')}</p>
      </main>
    </div>
  )
}
