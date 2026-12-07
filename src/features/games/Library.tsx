import { catalog } from './cs2'
import { ArrowRight, Layers3, Swords, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useWorkspace } from '../cs2/state'
import { hasDraft } from '../cs2/match'
import { Photo, Reset } from '../cs2/UI'
import { replay } from '../veto/series'
import { QuickPick } from '../cs2/QuickPick'
import cs2 from '../../assets/cs2.webp'
export function Library() {
  const { t } = useTranslation(),
    { w, change } = useWorkspace(),
    m = w.match,
    d = w.draft
  const draft = hasDraft(w)
  const finished =
    m?.first && !replay(m.config, m.config.pool, m.decisions).next
  const titleKey = m
    ? finished
      ? 'ux.viewResult'
      : 'cs.resume'
    : draft
      ? 'ux.continueDraft'
      : 'cs.newMatch'
  return (
    <div className="studio library-desk">
      {(!m || finished) && <QuickPick />}
      <section className={m ? 'match-cover' : 'tournament-entry'}>
        {m && <img src={cs2} alt="" />}
        <div className="cover-copy">
          <div className="cover-label">
            <Swords size={17} />
            {t('titles.cs2')}
          </div>
          {m ? <h1>{t('ux.homeTitle')}</h1> : <h2>{t('cs.tournament')}</h2>}
          <p>{t('ux.homeLead')}</p>
          <div className="tools">
            <a
              className={m ? 'action' : 'quiet'}
              href={m ? '#/cs2/match' : '#/cs2/setup'}
              onClick={(e) => {
                if (
                  !m &&
                  !draft &&
                  !change((w) => ({ ...w, draftStarted: true }))
                )
                  e.preventDefault()
              }}
            >
              {t(titleKey)}
              <ArrowRight size={17} />
            </a>
            {(m || draft) && <Reset fresh label="newMatch" />}
          </div>
          {(m || draft) && (
            <p className="saved-line">
              {t(m ? (finished ? 'ux.finished' : 'ux.inProgress') : 'ux.draft')}{' '}
              · {(m?.config ?? d).format} ·{' '}
              {(['A', 'B'] as const)
                .map((s) => (m?.config ?? d).teams[s].name || t('ux.team' + s))
                .join(' / ')}
            </p>
          )}
        </div>
      </section>
      <section className="home-maps">
        <div className="section-head">
          <div>
            <h2>{t('ux.mapLibrary')}</h2>
            <p>{t('ux.mapLead')}</p>
          </div>
          <a href="#/cs2/maps">
            <Layers3 size={16} />
            {t('ux.browse')}
            <ChevronRight size={15} />
          </a>
        </div>
        <div className="map-shelf">
          {['de_cbble', 'de_nuke', 'de_mirage'].map((id) => {
            const map = catalog.find((entry) => entry.id === id)
            return map && (
              <a key={id} href={'#/cs2/maps/' + id}>
                <Photo map={map} small />
                <strong>{map.name}</strong>
              </a>
            )
          })}
        </div>
      </section>
      <section>
        <h2>{t('cs.utilities')}</h2>
        <div className="tools">
          {['coin', 'randomMap', 'randomSide'].map((key) => (
            <a className="quiet" key={key} href={'#/cs2/tools/' + key}>
              {t('cs.tool_' + key)}
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}
