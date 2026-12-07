import { ArrowRight, ClipboardList } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSheet } from './session'
import { oppositeSide } from '../sides/selection'
export function Sheet() {
  const { t } = useTranslation()
  const { sheet, issue, savedLocally } = useSheet()
  return (
    <>
      <h1>{t('sheet')}</h1>
      <p>{t('summaryIntro')}</p>
      <section className="panel">
        {issue && <p role="alert">{t('restoreError')}</p>}
        {sheet ? (
          <>
            <div className="genre">
              {t('titles.' + sheet.game)} · {sheet.format}
            </div>
            <h2>
              {sheet.teamA} / {sheet.teamB}
            </h2>
            <dl>
              <dt>
                {t('sides')} · {t('game1')}
              </dt>
              <dd>
                {sheet.side
                  ? sheet.teamA +
                    ' — ' +
                    t('sideName.' + sheet.side) +
                    ' / ' +
                    sheet.teamB +
                    ' — ' +
                    t('sideName.' + oppositeSide(sheet.game, sheet.side))
                  : t('defer')}
              </dd>
              {sheet.game === 'lol' && (
                <>
                  <dt>{t('pickOrder')}</dt>
                  <dd>{t(sheet.pickOrder ?? 'defer')}</dd>
                  <dt>{t('priority')}</dt>
                  <dd>{t(sheet.firstSelection ?? 'none')}</dd>
                </>
              )}
            </dl>
            <p>{t('cs.legacySheet')}</p>
            {!savedLocally && <p role="status">{t('storageError')}</p>}
            <a
              className="primary"
              href={sheet.game === 'cs2' ? '#/cs2/setup' : '#/'}
            >
              {t(sheet.game === 'cs2' ? 'edit' : 'library')}
              <ArrowRight size={16} />
            </a>
          </>
        ) : (
          <>
            <ClipboardList size={30} />
            <h2>{t('empty')}</h2>
            <p>{t('emptyHelp')}</p>
            <a className="primary" href="#/cs2/setup">
              {t('cs.newMatch')}
              <ArrowRight size={16} />
            </a>
          </>
        )}
      </section>
    </>
  )
}
