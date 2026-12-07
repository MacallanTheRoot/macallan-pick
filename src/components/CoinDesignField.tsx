import { useTranslation } from 'react-i18next'
import { coinDesigns, coinDesignSchema, type CoinDesign } from '../features/games/coinDesign'

export function CoinDesignField({ label, value, onChange }: {
  label: string
  value: CoinDesign
  onChange: (value: CoinDesign) => void
}) {
  const { t } = useTranslation()
  return <label>
    {label}
    <select value={value} onChange={(event) => onChange(coinDesignSchema.parse(event.target.value))}>
      {coinDesigns.map((design) => <option key={design} value={design}>{t('preferences.coin_' + design)}</option>)}
    </select>
  </label>
}
