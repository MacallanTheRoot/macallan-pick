import { useText } from './UI'
import { readShare } from './share'
export default function SharedResult({ token }: { token: string }) {
  const { t } = useText()
  let data
  try {
    data = readShare(token)
  } catch {
    return <section className="studio">
      <h1>{t('sharedHistory')}</h1>
      <p role="alert">{t('shareUnavailable')}</p>
      <a className="back" href="#/cs2/matches">{t('center')}</a>
    </section>
  }
  const name = (s: 'A' | 'B') => data.teams[s === 'A' ? 0 : 1]
  return (
    <section className="studio shared-result">
      <p className="kicker">{t('sharedHistory')}</p>
      <h1>{data.teams.join(' / ')}</h1>
      <p>{[data.event, data.stage, data.title, data.format].filter(Boolean).join(' · ')}</p>
      <ol className="shared-maps">
        {data.maps.map(([map, owner, side], i) => (
          <li key={i}>
            <h2>{map}</h2>
            <p>{owner ? name(owner) : t('decider')}</p>
            {side === 'A' || side === 'B' ? (
              <p>
                CT · {name(side)} / T · {name(side === 'A' ? 'B' : 'A')}
              </p>
            ) : (
              <p>{t(side)}</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
