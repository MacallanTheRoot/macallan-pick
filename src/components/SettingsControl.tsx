import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Settings } from 'lucide-react'
import type { Game } from '../routes'

const Preferences = lazy(() => import('./Preferences'))

export function SettingsControl({ game }: { game?: Game }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return <>
    <button className="preferences-trigger" aria-label={t('preferences.title')} onClick={() => setOpen(true)}>
      <Settings size={18} />
    </button>
    {open && <Suspense fallback={<span role="status" className="sr-only">{t('cs.processing')}</span>}>
      <Preferences game={game} onClose={() => setOpen(false)} />
    </Suspense>}
  </>
}
