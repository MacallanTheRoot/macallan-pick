import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Maximize, Minimize, X } from 'lucide-react'
import { useText } from '../cs2/UI'
import { blocksShortcut } from '../../components/KeyboardHelp'
import './presentation.css'

export function usePresentationRecord<T>(key: string, restore: (raw: string) => T) {
  const source = useMemo(() => ({
    read() {
      try { return localStorage.getItem(key) } catch { return null }
    },
    subscribe(notify: () => void) {
      const changed = (event: StorageEvent) => {
        if (event.key === key || event.key === null) notify()
      }
      window.addEventListener('storage', changed)
      window.addEventListener('pageshow', notify)
      window.addEventListener('focus', notify)
      document.addEventListener('visibilitychange', notify)
      return () => {
        window.removeEventListener('storage', changed)
        window.removeEventListener('pageshow', notify)
        window.removeEventListener('focus', notify)
        document.removeEventListener('visibilitychange', notify)
      }
    },
  }), [key])
  const raw = useSyncExternalStore(source.subscribe, source.read)
  return useMemo(() => {
    try { return raw ? restore(raw) : null } catch { return null }
  }, [raw, restore])
}

export function PresentationControls({ exit }: { exit: string }) {
  const { t } = useText()
  const [active, setActive] = useState(() => Boolean(document.fullscreenElement))
  const [error, setError] = useState(false)
  async function toggle() {
    try {
      setError(false)
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { setError(true) }
  }
  useEffect(() => {
    const sync = () => setActive(Boolean(document.fullscreenElement))
    function shortcut(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.key.toLowerCase() !== 'f' || blocksShortcut(event)) return
      event.preventDefault()
      void toggle()
    }
    document.addEventListener('fullscreenchange', sync)
    window.addEventListener('keydown', shortcut)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      window.removeEventListener('keydown', shortcut)
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    }
  }, [])
  return (
    <div className="broadcast-controls">
      <div className="tools">
        {document.fullscreenEnabled && <button onClick={() => void toggle()}>
          {active ? <Minimize size={16} /> : <Maximize size={16} />}
          {t(active ? 'leaveFullscreen' : 'fullscreen')}
        </button>}
        <a className="quiet" href={exit}><X size={16} /> {t('exitView')}</a>
      </div>
      {error && <small role="status">{t('fullscreenUnavailable')}</small>}
    </div>
  )
}
