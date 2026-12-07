import { routeGame, routePath } from '../routes'
// Hold the writer lease only on routes that can edit this game. Aborting a
// pending request also prevents an old route from taking the next turn.
export function watchEditor(
  key: string,
  wantsEditor: () => boolean,
  waiting: () => void,
  acquired: () => void,
  released: () => void,
  unavailable: () => void,
) {
  if (!navigator.locks) {
    unavailable()
    return
  }
  let controller: AbortController | undefined
  function release() {
    controller?.abort()
    controller = undefined
    released()
  }
  function sync() {
    if (!wantsEditor()) {
      release()
      return
    }
    if (controller) return
    controller = new AbortController()
    const { signal } = controller
    waiting()
    void navigator.locks
      .request(key, { signal }, async () => {
        if (signal.aborted) return
        acquired()
        await new Promise<void>((done) =>
          signal.addEventListener('abort', () => done(), { once: true }),
        )
      })
      .catch(() => {
        if (!signal.aborted) unavailable()
      })
  }
  window.addEventListener('hashchange', sync)
  window.addEventListener('pagehide', release)
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload()
  })
  sync()
}
export const onLeagueRoute = () => {
  const path = routePath(location.hash)
  return (
    ['/league', '/league/quick', '/league/tournament', '/league/draft', '/league/match', '/league/matches'].includes(path) ||
    path.startsWith('/league/result/')
  )
}
export function onCsEditorRoute() {
  const path = routePath(location.hash)
  return (
    routeGame(path) === 'cs2' &&
    /^\/cs2(?:$|\/(?:matches|match|sheet|setup(?:\/pool)?|maps(?:\/[^/]+)?|result\/[^/]+)$)/.test(
      path,
    )
  )
}
