import { useTranslation } from 'react-i18next'
import {
  defaultEntrant,
  entrant,
  identityProfiles,
  neutralEntrant,
} from '../features/games/identities'
import type { TeamIdentity } from '../features/games/team'

export function TeamProfiles({
  game,
  slot,
  team,
  saved = [],
  choose,
}: {
  game: keyof typeof identityProfiles
  slot: 'A' | 'B'
  team: TeamIdentity
  saved?: TeamIdentity[]
  choose: (team: TeamIdentity) => void
}) {
  const { t } = useTranslation()
  const profiles = identityProfiles[game]
  const groups = game === 'cs2' ? ['ct', 't'] : game === 'valorant' ? ['alpha', 'omega'] : ['region']
  const neutral = t(slot === 'A' ? 'identity.team1' : 'identity.team2')
  return (
    <div className="identity-control">
      <label>
        {t('identity.profile')}
        <select
          value=""
          onChange={(e) => {
            const value = e.target.value
            const profile = profiles.find((p) => p.id === value)
            if (profile) choose(entrant(profile, team.seed))
            else if (value === 'default')
              choose(defaultEntrant(game, slot, team.seed))
            else if (value === 'neutral')
              choose(neutralEntrant(slot, neutral, team.seed))
            else if (value.startsWith('saved/')) {
              const entry = saved[Number(value.slice(6))]
              if (entry) choose({ ...entry, seed: team.seed })
            }
          }}
        >
          <option value="" disabled>
            {t('identity.choose')}
          </option>
          <option value="default">{t('identity.reset')}</option>
          <option value="neutral">{neutral}</option>
          {groups.map((group) => (
            <optgroup label={t('identity.' + group)} key={group}>
              {profiles
                .filter((p) => p.group === group)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </optgroup>
          ))}
          {saved.length > 0 && (
            <optgroup label={t('cs.profiles')}>
              {saved.map((p, i) => (
                <option key={i} value={'saved/' + i}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </label>
    </div>
  )
}
