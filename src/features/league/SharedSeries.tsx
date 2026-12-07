import { useTranslation } from 'react-i18next'
import { RiotNotice } from '../../components/RiotNotice'
import { MatchBrand } from '../cs2/UI'
import { readSeriesShare } from './exchange'
import { LeagueSheet } from './Sheet'
import './league.css'

export default function SharedSeries({ token }: { token: string }) {
  const { t } = useTranslation()
  const series = (() => { try { return readSeriesShare(token) } catch { return null } })()
  return <section className="studio league">
    <h1>{t('champ.shared')}</h1>
    {series ? <>
      <MatchBrand config={series.config} />
      <p>{series.config.teams.A.name} / {series.config.teams.B.name}</p>
      <LeagueSheet s={series} archived readOnly />
    </> : <p role="alert">{t('champ.shareError')}</p>}
    <a href="#/league">{t('platform.home')}</a>
    <RiotNotice />
  </section>
}
