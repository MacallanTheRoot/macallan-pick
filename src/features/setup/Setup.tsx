import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { formats, rules, type Game } from '../games/rules'
import { Input } from '../../components/ui/input'
import { sessionSchema, useSheet, type MatchSession } from './session'
import { covers } from '../games/GamePages'
const blank = {
  version: 1,
  teamA: '',
  teamB: '',
  format: 'BO3',
  side: null,
  pickOrder: null,
  firstSelection: null,
} as const
export function Setup({ game }: { game: Game }) {
  const { t } = useTranslation()
  const { sheet, save } = useSheet()
  const [form, setForm] = useState<MatchSession>(
    sheet?.game === game ? sheet : { ...blank, game },
  )
  const [invalid, setInvalid] = useState<string[]>([])
  function update<K extends keyof MatchSession>(
    key: K,
    value: MatchSession[K],
  ) {
    const next = { ...form, [key]: value }
    setForm(next)
    if (invalid.length) {
      const result = sessionSchema.safeParse(next)
      setInvalid(
        result.success
          ? []
          : result.error.issues.map((issue) => String(issue.path[0])),
      )
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const result = sessionSchema.safeParse(form)
    if (!result.success) {
      const fields = result.error.issues.map((i) => String(i.path[0]))
      setInvalid(fields)
      e.currentTarget
        .querySelector<HTMLInputElement>('[name="' + fields[0] + '"]')
        ?.focus()
      return
    }
    save(result.data)
    location.hash = '/cs2/sheet'
  }
  return (
    <>
      <a className="back" href="#/cs2">
        <ArrowLeft size={16} />
        {t('back')}
      </a>
      <section
        className="setup-title"
        style={{
          backgroundImage:
            'linear-gradient(90deg,#181818 25%,transparent 150%),url(' +
            covers[game] +
            ')',
        }}
      >
        <div className="genre">{t('matchSetup')}</div>
        <h1>{t('titles.' + game)}</h1>
      </section>
      <form onSubmit={submit} noValidate>
        <fieldset>
          <legend>{t('teams')}</legend>
          <div className="fields">
            {(['teamA', 'teamB'] as const).map((key) => (
              <label key={key}>
                {t(key)}
                <Input
                  name={key}
                  value={form[key]}
                  maxLength={48}
                  required
                  aria-invalid={invalid.includes(key)}
                  aria-describedby={invalid.length ? 'validation' : undefined}
                  placeholder={t('name')}
                  onChange={(e) => update(key, e.target.value)}
                />
              </label>
            ))}
          </div>
          {invalid.length > 0 && (
            <p id="validation" role="alert">
              {t('invalid')}
            </p>
          )}
        </fieldset>
        <fieldset>
          <legend>{t('format')}</legend>
          <div className="format-row">
            {formats.map((f) => (
              <label key={f}>
                <input
                  type="radio"
                  name="format"
                  checked={form.format === f}
                  onChange={() => update('format', f)}
                />
                {f}
                <small>{t('formatName.' + f)}</small>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t('game1')}</legend>
          <div className="fields">
            <label>
              {t('side')}
              <select
                value={form.side ?? ''}
                onChange={(e) =>
                  update(
                    'side',
                    rules[game].sides.find((s) => s === e.target.value) ?? null,
                  )
                }
              >
                <option value="">{t('defer')}</option>
                {rules[game].sides.map((s) => (
                  <option key={s} value={s}>
                    {t('sideName.' + s)}
                  </option>
                ))}
              </select>
            </label>
            {rules[game].mode === 'draft' && (
              <>
                <label>
                  {t('pickOrder')}
                  <select
                    value={form.pickOrder ?? ''}
                    onChange={(e) =>
                      update(
                        'pickOrder',
                        (e.target.value || null) as MatchSession['pickOrder'],
                      )
                    }
                  >
                    <option value="">{t('defer')}</option>
                    {['first', 'second'].map((o) => (
                      <option value={o} key={o}>
                        {t(o)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('priority')}
                  <select
                    value={form.firstSelection ?? ''}
                    onChange={(e) =>
                      update(
                        'firstSelection',
                        (e.target.value ||
                          null) as MatchSession['firstSelection'],
                      )
                    }
                  >
                    <option value="">{t('none')}</option>
                    {['A-side', 'A-order', 'B-side', 'B-order'].map((o) => (
                      <option key={o} value={o}>
                        {t(o)}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>
        </fieldset>
        <button className="primary">
          {t('save')}
          <ArrowRight size={17} />
        </button>
      </form>
    </>
  )
}
