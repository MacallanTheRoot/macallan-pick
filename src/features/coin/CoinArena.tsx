import type { ComponentProps, CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Emblem } from '../cs2/UI'
import type { TeamIdentity } from '../games/team'
import { Coin } from './Coin'

type Props = Omit<ComponentProps<typeof Coin>, 'teams'> & {
  teams: Record<'A' | 'B', TeamIdentity>
  editName?: (slot: 'A' | 'B', name: string) => void
}

export function CoinArena({ teams, editName, ...coin }: Props) {
  const { t } = useTranslation()
  const winner = coin.flight || !coin.face ? null : coin.face === 'heads' ? 'A' : 'B'
  return <div className="coin-arena">
    <dl className="face-line coin-assignments">
      {(['A', 'B'] as const).map((slot) => {
        const title = t(slot === 'A' ? 'cs.heads' : 'cs.tails')
        const team = teams[slot]
        return <div key={slot} className={'coin-team coin-team-' + slot}
          data-winner={winner === slot} style={{ '--entrant': team.color } as CSSProperties}>
          <dt>{title}</dt>
          <dd>
            <Emblem team={team} slot={slot} />
            {editName
              ? <input aria-label={title} title={team.name} maxLength={48} disabled={!!coin.flight} value={team.name}
                onChange={(event) => editName(slot, event.target.value)} />
              : <strong>{team.name}</strong>}
          </dd>
        </div>
      })}
    </dl>
    <Coin {...coin} teams={teams} />
  </div>
}
