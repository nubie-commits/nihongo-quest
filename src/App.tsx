import { HashRouter, Route, Routes } from 'react-router-dom'
import { UpdateToast } from './components/UpdateToast'
import { ProgressProvider } from './hooks/useProgress'
import { SettingsProvider } from './hooks/useSettings'
import { useT } from './i18n/useT'
import { Home } from './screens/Home'
import { DailyRoute, GrammarChallengeRoute, GrammarDailyRoute, GrammarQuizRoute, ListQuizRoute, PlayRoute, ReviewRoute, TimeAttackRoute } from './screens/Play'
import { GrammarIndex, GrammarPage } from './screens/grammar/Grammar'
import { Settings } from './screens/Settings'
import { LessonRoute } from './screens/Lesson'
import { ChallengeScreen, ChapterRoute, KanaScreen, LevelRoute } from './screens/Course'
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
            <Route path="/kana" element={<KanaScreen />} />
            <Route path="/challenge" element={<ChallengeScreen />} />
            <Route path="/challenge/:level" element={<LevelRoute />} />
            <Route path="/chapter/:id" element={<ChapterRoute />} />
            <Route path="/lesson/:id" element={<LessonRoute />} />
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
            <Route path="/grammar" element={<GrammarIndex />} />
            <Route path="/grammar/daily" element={<GrammarDailyRoute />} />
            <Route path="/grammar/challenge/:level" element={<GrammarChallengeRoute />} />
            <Route path="/grammar/quiz/:id" element={<GrammarQuizRoute />} />
            <Route path="/grammar/:id" element={<GrammarPage />} />
            <Route path="/credits" element={<Credits />} />
            <Route path="*" element={<Home />} />
          </Routes>
          <UpdateToast />
        </HashRouter>
      </ProgressProvider>
    </SettingsProvider>
  )
}
