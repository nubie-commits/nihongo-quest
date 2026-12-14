import { HashRouter, Route, Routes } from 'react-router-dom'
import { UpdateToast } from './components/UpdateToast'
import { ProgressProvider } from './hooks/useProgress'
import { SettingsProvider } from './hooks/useSettings'
import { useT } from './i18n/useT'
import { Home } from './screens/Home'
import { DailyRoute, ListQuizRoute, PlayRoute, ReviewRoute, TimeAttackRoute } from './screens/Play'
import { Settings } from './screens/Settings'
import { Stats } from './screens/Stats'
import { Credits } from './screens/Credits'
import { DictSearch } from './screens/dict/DictSearch'
import { KanjiPage } from './screens/dict/KanjiPage'
import { ListPage, ListsIndex } from './screens/dict/Lists'
import { WordPage } from './screens/dict/WordPage'

function SkipLink() {
  const { t } = useT()
  return (
    <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-ink focus:px-4 focus:py-3 focus:text-bg">
      {t('skipToContent')}
    </a>
  )
}

export function App() {
  return (
    <SettingsProvider>
      <ProgressProvider>
        <HashRouter>
          <SkipLink />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/play/:id" element={<PlayRoute />} />
            <Route path="/review" element={<ReviewRoute />} />
            <Route path="/daily" element={<DailyRoute />} />
            <Route path="/time-attack" element={<TimeAttackRoute />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/dict" element={<DictSearch />} />
            <Route path="/dict/w/:id" element={<WordPage />} />
            <Route path="/dict/k/:c" element={<KanjiPage />} />
            <Route path="/dict/lists" element={<ListsIndex />} />
            <Route path="/dict/lists/:slug" element={<ListPage />} />
            <Route path="/dict/quiz/:slug" element={<ListQuizRoute />} />
            <Route path="/credits" element={<Credits />} />
            <Route path="*" element={<Home />} />
          </Routes>
          <UpdateToast />
        </HashRouter>
      </ProgressProvider>
    </SettingsProvider>
  )
}
