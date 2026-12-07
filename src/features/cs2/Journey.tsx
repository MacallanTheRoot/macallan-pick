import { usePreferences } from '../preferences/preferences'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useWorkspace } from './state'
import {
  archiveResult,
  isComplete,
  createMatch,
  validateSetup,
  type Config,
} from './match'
import { allMaps } from '../games/cs2'
const steps = ['teams', 'pool', 'order', 'play', 'results'] as const
export function Journey({
  stage,
  children,
}: {
  stage: (typeof steps)[number]
  children?: ReactNode
}) {
  const { t } = useTranslation(),
    index = steps.indexOf(stage)
  return (
    <div className="journey">
      <a href={stage === 'pool' ? '#/cs2/setup' : '#/cs2'}>
        <ArrowLeft size={16} />
        {t(stage === 'pool' ? 'cs.returnSetup' : 'ux.home')}
      </a>
      <ol aria-label={t('ux.matchProgress')}>
        {steps.map((key, i) => (
          <li
            key={key}
            aria-current={key === stage ? 'step' : undefined}
            className={i < index ? 'done' : ''}
          >
            <span>{i < index ? <Check size={12} /> : i + 1}</span>
            <b>{t('ux.' + key)}</b>
          </li>
        ))}
      </ol>
      {children}
    </div>
  )
}
export function useDraftActions() {
  const { w, change } = useWorkspace()
  function patch(part: Partial<Config>) {
    return change((w) => ({ ...w, draft: { ...w.draft, ...part } }))
  }
  const { t } = useTranslation()
  function start() {
    if (
      w.match &&
      (!w.separateDraft || !window.confirm(t('cs.replaceCurrent')))
    )
      return
    if (
      change((w) => {
        const next =
          w.match && isComplete(w.match) ? archiveResult(w, w.match) : w
        return {
          ...next,
          separateDraft: false,
          match: createMatch({
            ...w.draft,
            timing: w.draft.timing ?? {
              ban: usePreferences.getState().timer,
              pick: usePreferences.getState().timer,
              side: usePreferences.getState().timer,
            },
            coinDesign: w.draft.coinDesign ?? usePreferences.getState().coin,
          }, w.custom),
        }
      })
    )
      location.hash = '/cs2/match'
  }
  let issue = ''
  try {
    validateSetup(w.draft, w.custom)
  } catch (e) {
    issue = e instanceof Error ? e.message : 'corrupt'
  }
  return { w, patch, start, issue }
}
export function PoolAdvice() {
  const { t } = useTranslation(),
    { w, patch } = useDraftActions(),
    d = w.draft
  const incompatible = allMaps(w.custom).some(
    (m) => d.pool.includes(m.id) && !['defusal', 'hostage'].includes(m.mode),
  )
  if (d.pool.length < Number(d.format.slice(-1)))
    return (
      <p className="advice">{t('ux.minimum', { n: d.format.slice(-1) })}</p>
    )
  if (
    (d.mode === 'standard' && incompatible) ||
    (d.mode === 'wingman' &&
      allMaps(w.custom).some(
        (m) => d.pool.includes(m.id) && m.mode !== 'wingman',
      ))
  )
    return (
      <div className="advice">
        <p>{t('cs.mixed')}</p>
        <button
          className="quiet"
          onClick={() => patch({ mode: 'mapOnly', preset: 'custom' })}
        >
          {t('ux.useMapOnly')}
        </button>
      </div>
    )
  if (
    d.preset === 'major' &&
    (d.format === 'BO5' || d.pool.length !== 7 || d.mode !== 'standard')
  )
    return (
      <div className="advice">
        <p>{t('cs.majorInvalid')}</p>
        <button className="quiet" onClick={() => patch({ preset: 'custom' })}>
          {t('ux.useCustom')}
        </button>
      </div>
    )
  return null
}
export function StartButton() {
  const { t } = useTranslation(),
    { start } = useDraftActions()
  return (
    <button className="action" onClick={start}>
      {t('cs.start')}
      <ArrowRight size={16} />
    </button>
  )
}
