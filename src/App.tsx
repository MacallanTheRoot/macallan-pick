import { usePreferences } from './features/preferences/preferences'
import {
  lazy,
  Suspense,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { useTranslation } from 'react-i18next'
import { Globe2 } from 'lucide-react'
import { SettingsControl } from './components/SettingsControl'
import { routePath, routeGame } from './routes'
import { GameNavigation, PageNavigation } from './components/GameNavigation'
import { GameSelection, GameReference } from './features/games/GamePages'
import { recoveryText, useWorkspace } from './features/cs2/state'
import { RiotNotice } from './components/RiotNotice'
import { Credits, DeveloperCredit } from './components/Credits'
import { downloadBlob } from './features/cs2/exchange'
import { hasDraft } from './features/cs2/match'
import { useSheet } from './features/setup/session'
import { Sheet } from './features/setup/Sheet'

const Library = lazy(() =>
  import('./features/games/Library').then((m) => ({ default: m.Library })),
)
const SetupScreen = lazy(() =>
  import('./features/cs2/Setup').then((m) => ({ default: m.TeamSetup })),
)
function TeamSetup() {
  const { t } = useTranslation()
  return (
    <Suspense fallback={<p role="status">{t('ux.teams')}</p>}>
      <SetupScreen />
    </Suspense>
  )
}
const PoolBuilder = lazy(() =>
  import('./features/cs2/PoolBuilder').then((m) => ({
    default: m.PoolBuilder,
  })),
)
const Valorant = lazy(() => import('./features/valorant/Workspace'))
const League = lazy(() => import('./features/league/Desk'))
const Broadcast = lazy(() => import('./features/cs2/Broadcast'))
const LeagueShared = lazy(() => import('./features/league/SharedSeries'))
const Champions = lazy(() => import('./features/league/ChampionGrid'))
const LeagueBroadcast = lazy(() => import('./features/league/Broadcast'))
const Shared = lazy(() => import('./features/cs2/SharedResult'))
const Utilities = lazy(() => import('./features/cs2/Utilities'))
const Center = lazy(() => import('./features/cs2/MatchCenter'))
const MatchDesk = lazy(() => import('./features/cs2/MatchDesk'))

function subscribe(fn: () => void) {
  window.addEventListener('hashchange', fn)
  return () => window.removeEventListener('hashchange', fn)
}
export function App() {
  const { t, i18n } = useTranslation()
  const motion = usePreferences((prefs) => prefs.motion)
  useLayoutEffect(() => { document.documentElement.dataset.motion = motion }, [motion])
  const fragment = useSyncExternalStore(subscribe, () => location.hash)
  const legacySheet = useSheet((state) => state.sheet)
  const { w, notice } = useWorkspace()
  const legacyGame =
    legacySheet?.game === 'lol' ? 'league' : (legacySheet?.game ?? 'cs2')
  const hash =
    fragment === '#legacy-sheet' ||
    (fragment === '#sheet' && !w.match && legacySheet)
      ? '/' + legacyGame + '/legacy-sheet'
      : routePath(fragment)
  const game = routeGame(hash)
  const pageTitle = game ? t('brand') + ' — ' + t('titles.' + (game === 'league' ? 'lol' : game)) : t('brand')
  useLayoutEffect(() => { document.title = pageTitle }, [pageTitle])
  useLayoutEffect(() => {
    document.documentElement.dataset.game = game ?? 'neutral'
    if (location.hash && location.hash !== '#' + hash) {
      history.replaceState(history.state, '', '#' + hash)
      window.dispatchEvent(new Event('hashchange'))
    }
  }, [game, hash, fragment])
  const setup = hash === '/cs2/setup' || hash === '/cs2/match'
  const isPool =
    /^\/cs2\/maps(?:\/[^/]+)?$/.test(hash) || hash === '/cs2/setup/pool'
  const league =
    hash === '/league/matches' ||
    hash === '/league' ||
    ['/league/match', '/league/quick', '/league/tournament', '/league/draft'].includes(hash) ||
    /^\/league\/result\/[^/]+$/.test(hash)
  const tool = (['coin', 'randomMap', 'randomSide'] as const).find(
    (key) => hash === '/cs2/tools/' + key,
  )
  const presentation = hash === '/cs2/broadcast' || hash === '/league/broadcast'
  const valorantPresentation = hash === '/valorant/broadcast'
  const shared = hash.startsWith('/cs2/shared/')
  const archiveView = /^\/cs2\/result\/[^/]+$/.test(hash)
  const record = archiveView
    ? w.archive.find((a) => a.id === hash.split('/')[3])
    : undefined
  const [downloadedBackup, setDownloadedBackup] = useState(false)
  const main = useRef<HTMLElement>(null)
  const previous = useRef(hash)
  useEffect(() => {
    if (previous.current !== hash) {
      main.current?.focus()
      window.scrollTo(0, 0)
      previous.current = hash
    }
  }, [hash])
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          main.current?.focus()
        }}
      >
        {t('skip')}
      </a>
      {!presentation && !valorantPresentation && (
        <header>
          <div className="bar wrap">
            <a className="wordmark" href="#/" aria-label={t('brand')}>
              <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
              <span>
                {t('wordmarkFirst')}{' '}
                <b>{t('wordmarkLast')}</b>
              </span>
            </a>
            <GameNavigation game={game} />
            <div className="language" role="group" aria-label={t('language')}>
              <Globe2 size={15} />
              {(['en', 'tr'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  lang={l}
                  aria-label={t(l === 'en' ? 'langEn' : 'langTr')}
                  aria-pressed={l === i18n.language}
                  onClick={() => void i18n.changeLanguage(l)}
                >
                  {t(l)}
                </button>
              ))}
              <SettingsControl game={game} />
            </div>
          </div>
          {game && <PageNavigation game={game} path={hash} />}
        </header>
      )}
      <main tabIndex={-1} ref={main} id="main" className="wrap">
        {notice && game === 'cs2' && !tool && !shared && !presentation && (
          <p className="workspace-alert" role="alert">
            {t('cs.' + notice)}{' '}
            {['stale', 'tabLocked', 'storageUnavailable'].includes(notice) && (
              <button onClick={() => location.reload()}>
                {t('cs.reload')}
              </button>
            )}
            {[
              'corrupt',
              'unknownVersion',
              'storageFull',
              'backupFull',
            ].includes(notice) &&
              recoveryText() !== null && (
                <button
                  onClick={() => {
                    downloadBlob(
                      new Blob([recoveryText()!]),
                      'macallan-workspace-backup.json',
                    )
                    setDownloadedBackup(true)
                  }}
                >
                  {t('cs.backup')}
                </button>
              )}
            {notice === 'backupFull' && (
              <button
                disabled={!downloadedBackup}
                onClick={() => {
                  if (window.confirm(t('cs.externalConfirm')))
                    useWorkspace.getState().recover(true)
                }}
              >
                {t('cs.externalRecover')}
              </button>
            )}
            {notice === 'corrupt' && (
              <button onClick={() => useWorkspace.getState().recover()}>
                {t('cs.recover')}
              </button>
            )}
            {['archiveFull', 'storageFull', 'previousBackup'].includes(
              notice,
            ) && <a href="#/cs2/matches">{t('cs.center')}</a>}
          </p>
        )}
        {tool || presentation || shared ? (
          <Suspense fallback={<p role="status">{t('cs.loadingArena')}</p>}>
            {tool ? (
              <Utilities key={tool} tool={tool} />
            ) : presentation ? (
              game === 'league' ? <LeagueBroadcast /> : <Broadcast />
            ) : (
              <Shared token={hash.slice('/cs2/shared/'.length)} />
            )}
          </Suspense>
        ) : hash.startsWith('/league/shared/') ? (
          <Suspense fallback={<p role="status">{t('cs.loadingArena')}</p>}>
            <LeagueShared token={hash.slice('/league/shared/'.length)} />
          </Suspense>
        ) : hash === '/league/champions' ? (
          <Suspense fallback={<p role="status">{t('cs.loadingArena')}</p>}><Champions /></Suspense>
        ) : league ? (
          <Suspense fallback={<p role="status">{t('cs.loadingArena')}</p>}>
            <League
              home={hash === '/league'}
              center={hash === '/league/matches'}
              quick={hash === '/league/quick'}
              tournament={hash === '/league/tournament'}
              draftArena={hash === '/league/draft'}
              id={
                hash.startsWith('/league/result/')
                  ? hash.slice('/league/result/'.length)
                  : undefined
              }
            />
          </Suspense>
        ) : game &&
          hash === '/' + game + '/legacy-sheet' &&
          game === legacyGame ? (
          <>
            <Sheet />
            {game !== 'cs2' && <RiotNotice />}
          </>
        ) : game === 'valorant' ? (
          <Suspense fallback={<p role="status">{t('cs.loadingArena')}</p>}>
            <Valorant path={hash} legacy={legacySheet?.game === 'valorant'} />
          </Suspense>
        ) : hash === '/legal' ? (
          <Credits />
        ) : hash === '/cs2/matches' || record ? (
          <Suspense fallback={<p role="status">{t('cs.loadingArena')}</p>}>
            {record ? (
              <MatchDesk key={record.id} m={record.match} archived />
            ) : (
              <Center />
            )}
          </Suspense>
        ) : w.match &&
          (hash === '/cs2/match' ||
            hash === '/cs2/sheet' ||
            (!w.separateDraft && (setup || hash === '/cs2/setup/pool'))) ? (
          <Suspense fallback={<p role="status">{t('cs.loadingArena')}</p>}>
            <MatchDesk m={w.match} />
          </Suspense>
        ) : setup ? (
          <TeamSetup />
        ) : isPool ? (
          <Suspense fallback={<p role="status">{t('cs.loadingPool')}</p>}>
            <PoolBuilder
              key={hash}
              guided={hash === '/cs2/setup/pool'}
              mapId={
                hash.startsWith('/cs2/maps/')
                  ? hash.slice('/cs2/maps/'.length)
                  : undefined
              }
            />
          </Suspense>
        ) : hash === '/cs2/sheet' ? (
          hasDraft(w) && !legacySheet ? (
            <TeamSetup />
          ) : (
            <Sheet />
          )
        ) : hash === '/cs2' ? (
          <Suspense fallback={<p role="status">{t('cs.loadingArena')}</p>}>
            <Library />
          </Suspense>
        ) : hash === '/' ? (
          <GameSelection />
        ) : hash === '/league/maps' ? (
          <GameReference />
        ) : (
          <section>
            <h1>{t('platform.missing')}</h1>
            <a href="#/">{t('platform.return')}</a>
          </section>
        )}
      </main>
      <footer className="wrap">
        <div className="footline">
          <DeveloperCredit />
          <a href="#/legal">{t('ux.credits')}</a>
        </div>
      </footer>
    </>
  )
}
