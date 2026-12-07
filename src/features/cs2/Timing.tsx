import { playSound } from '../preferences/audio'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { useText } from './UI'
import { useWorkspace } from './state'
import {
  durationSchema, maximumTurnSeconds, minimumTurnSeconds, remainingTime,
  timingPresets, unlimited, type ClockCommand, type Timing, type TurnClock,
} from '../games/turnClock'
import { updateMatchClock } from './match'

export function DurationField({ label, value, onChange }: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  const { t } = useText()
  const isPreset = timingPresets.some((preset) => preset === value)
  const [custom, setCustom] = useState(!isPreset)
  return (
    <div className="duration-field">
      <label>
        {label}
        <select value={custom || !isPreset ? 'custom' : value} onChange={(event) => {
          const choice = event.target.value
          setCustom(choice === 'custom')
          onChange(choice === 'custom' ? 20 : Number(choice))
        }}>
          {timingPresets.map((seconds) => <option key={seconds} value={seconds}>
            {seconds ? t('timer.seconds', { count: seconds }) : t('timer.unlimited')}
          </option>)}
          <option value="custom">{t('timer.custom')}</option>
        </select>
      </label>
      {(custom || !isPreset) && <label>
        {t('timer.customSeconds', { action: label })}
        <input type="number" min={minimumTurnSeconds} max={maximumTurnSeconds}
          defaultValue={value}
          onChange={(event) => {
            const parsed = durationSchema.safeParse(event.target.valueAsNumber)
            if (parsed.success && parsed.data) onChange(parsed.data)
          }}
          onBlur={(event) => { event.target.value = String(value) }}
        />
      </label>}
    </div>
  )
}

export function TimingSetup({ timing = unlimited, onChange }: {
  timing?: Timing
  onChange: (value: Timing) => void
}) {
  const { t } = useText()
  return (
    <details className="timing-setup">
      <summary>{t('timer.title')}</summary>
      <p>{t('timer.rules')}</p>
      <div className="formgrid">
        {(['ban', 'pick', 'side'] as const).map((kind) => <DurationField
          key={kind} label={t('timer.' + kind)} value={timing[kind]}
          onChange={(seconds) => onChange({ ...timing, [kind]: seconds })}
        />)}
      </div>
    </details>
  )
}

export function OperatorTimer() {
  const clock = useWorkspace((state) => state.w.match?.clock)
  const change = useWorkspace((state) => state.change)
  const muted = useWorkspace((state) => state.w.match?.config.muted)
  const notice = useWorkspace((state) => state.notice)
  const readOnly = ['tabLocked', 'stale', 'unknownVersion', 'corrupt', 'storageUnavailable'].includes(notice)
  const command = useCallback((command: ClockCommand) => {
    if (!clock || readOnly) return
    const updated = change((w) => {
      if (!w.match || w.match.clock !== clock) return w
      const match = updateMatchClock(w.match, command, Date.now())
      return match === w.match ? w : { ...w, match }
    })
    if (updated && command === 'expire' && clock.phase === 'running')
      playSound('cs2', 'expired', { muted, once: 'expired/' + clock.deadline })
  }, [change, clock, muted, readOnly])
  if (!clock) return null
  return <TurnTimer key={clock.turn} clock={clock} onWarning={() => {
    if (!readOnly && clock.phase === 'running') playSound('cs2', 'warning', { muted, once: 'warning/' + clock.deadline })
  }} command={readOnly ? undefined : command} />
}

export function TurnTimer({ clock, command, onWarning }: {
  clock: TurnClock
  command?: (command: ClockCommand) => void
  onWarning?: () => void
}) {
  const { t } = useText()
  const [now, setNow] = useState(Date.now)
  const remaining = remainingTime(clock, now)
  const seconds = Math.ceil(remaining / 1000)
  const status = seconds === 0 ? 'expired' : clock.phase === 'paused' ? 'paused' : 'running'
  useEffect(() => {
    if (clock.phase !== 'running') return
    const deadline = clock.deadline
    let timeout: number
    function refresh() {
      window.clearTimeout(timeout)
      const current = Date.now()
      setNow(current)
      const left = deadline - current
      if (left > 0) timeout = window.setTimeout(refresh, left % 1000 || 1000)
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [clock])
  const preceding = useRef(seconds)
  useEffect(() => {
    if (status === 'running' && preceding.current > 5 && seconds <= 5) onWarning?.()
    preceding.current = seconds
  }, [status, seconds, onWarning])
  useEffect(() => {
    if (clock.phase === 'running' && remaining === 0) command?.('expire')
  }, [clock, remaining, command])
  const time = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  return (
    <div className="turn-clock" data-phase={status} data-warning={status === 'running' && seconds <= 5}>
      <div className="clock-readout">
        <span role="timer" aria-label={t('timer.remaining')}>{time}</span>
        <span role="status">{status !== 'running' ? t('timer.' + status) : ''}</span>
      </div>
      <progress aria-label={t('timer.remaining')} value={seconds * 1000} max={clock.duration} />
      {command && (
        <div className="clock-controls">
          {status === 'expired' ? <small>{t('timer.continue')}</small> :
            <button className="quiet" onClick={() => command(status === 'paused' ? 'resume' : 'pause')}>
              {status === 'paused' ? <Play size={14} /> : <Pause size={14} />}
              {t(status === 'paused' ? 'timer.resume' : 'timer.pause')}
            </button>}
          <button className="quiet" onClick={() => command('reset')}>
            <RotateCcw size={14} />{t('timer.reset')}
          </button>
        </div>
      )}
    </div>
  )
}
