import notices from '../../THIRD_PARTY_NOTICES.md?url&no-inline'
import sourceLicense from '../../LICENSE?url&no-inline'
import assetLicenses from '../../ASSET_LICENSES.md?url&no-inline'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { RiotNotice } from './RiotNotice'
import publishers from '../../docs/publisher-assets.json?url&no-inline'
import maps from '../../docs/map-assets.json?url&no-inline'

import leaguePortraits from '../data/champions/16.23.1.json?url&no-inline'
import worldsPortraits from '../data/champions/16.20.1.json?url&no-inline'
import valorantMaps from '../../docs/valorant-map-assets.json?url&no-inline'

export function DeveloperCredit() {
  const { t } = useTranslation()
  return (
    <a className="developer-credit" href="https://github.com/MacallanTheRoot">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="currentColor"
      >
        <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.15c-3.21.7-3.89-1.36-3.89-1.36-.52-1.34-1.28-1.69-1.28-1.69-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.57-.29-5.27-1.29-5.27-5.72 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.07 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.6.23 2.78.12 3.07.74.81 1.18 1.84 1.18 3.1 0 4.44-2.71 5.42-5.29 5.71.42.36.79 1.06.79 2.14v3.17c0 .31.21.67.8.55A11.5 11.5 0 0 0 12 .5Z" />
      </svg>
      {t('ux.dev')}
    </a>
  )
}
export function Credits() {
  const { t } = useTranslation(),
    base = import.meta.env.BASE_URL + 'licenses/'
  return (
    <article className="studio legal">
      <a className="back" href="#/">
        <ArrowLeft size={16} />
        {t('ux.home')}
      </a>
      <h1>{t('ux.credits')}</h1>
      <section>
        <h2>{t('legal.about')}</h2>
        <p>{t('legal.intro')}</p>
        <DeveloperCredit />
      </section>
      <section>
        <h2>Riot Games</h2>
        <RiotNotice canonical />
        <p>{t('legal.riotStatus')}</p>
        <p>{t('legal.riotArt')}</p>
        <ul>
          <li>
            <a href="https://www.riotgames.com/en/legal" lang="en">
              Legal Jibber Jabber
            </a>
          </li>
          <li>
            <a href="https://www.riotgames.com/tr/yasal" lang="tr">
              Yasal Bıdı Bıdı
            </a>
          </li>
          <li>
            <a href="https://developer.riotgames.com/policies/general">
              {t('legal.portal')}
            </a>
          </li>
          <li>
            <a href="https://developer.riotgames.com/docs/lol#data-dragon">
              Data Dragon
            </a>
          </li>
          <li>
            <a href="https://developer.riotgames.com/docs/valorant#assets">
              {t('legal.valorantCatalog')}
            </a>
          </li>
        </ul>
      </section>
      <section>
        <h2>Valve Corporation</h2>
        <p>{t('legal.valve')}</p>
        <a href="https://store.steampowered.com/subscriber_agreement/#2">
          {t('legal.steam')}
        </a>
      </section>
      <section>
        <h2>{t('legal.provenance')}</h2>
        <p>{t('legal.inventory')}</p>
        <ul>
          <li>
            <a href={publishers}>{t('legal.publisherList')}</a>
          </li>
          <li>
            <a href={maps}>{t('legal.mapList')}</a>
          </li>
          <li>
            {t('champ.portraitCredit')} · <a href={leaguePortraits}>16.23.1</a> · <a href={worldsPortraits}>16.20.1</a>
          </li>
          <li>
            <a href={valorantMaps}>{t('val.assetInventory')}</a>
          </li>
          <li>
            <a href={notices}>{t('ux.fullNotices')}</a>
          </li>
        </ul>
      </section>
      <section>
        <h2>{t('legal.dependencies')}</h2>
        <p>{t('legal.original')}</p>
        <ul>
          <li><a href={sourceLicense} download="LICENSE">{t('legal.sourceLicense')}</a></li>
          <li><a href={assetLicenses}>{t('legal.assetLicenses')}</a></li>
          <li><a href={base + 'dependencies.md'}>{t('legal.dependencyList')}</a></li>
        </ul>
        <h3>{t('legal.fonts')}</h3>
        <p>{t('legal.fontTerms')}</p>
        <ul>
          {[
            ['Barlow Condensed', 'Barlow-Condensed.txt'],
            ['IBM Plex Mono', 'IBM-Plex-Mono.txt'],
            ['Lucide', 'Lucide.txt'],
            ['shadcn/ui', 'shadcn-ui.txt'],
          ].map(([name, file]) => (
            <li key={file}>
              <a href={base + file}>{name}</a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  )
}
