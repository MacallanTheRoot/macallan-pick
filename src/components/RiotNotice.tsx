import { useTranslation } from 'react-i18next'

export function RiotNotice({ canonical = false }: { canonical?: boolean }) {
  const { t, i18n } = useTranslation()
  return (
    <div className="riot-notice">
      <p>{t('ux.riot')}</p>
      <p>{t('legal.portalNotice')}</p>
      {canonical && i18n.language.startsWith('tr') && (
        <div lang="en">
          <p>{t('ux.riot', { lng: 'en' })}</p>
          <p>{t('legal.portalNotice', { lng: 'en' })}</p>
        </div>
      )}
    </div>
  )
}
