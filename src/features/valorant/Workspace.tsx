import { useLayoutEffect } from 'react'
import { Home, Maps, tools } from './Home'
import { Setup } from './Setup'
import { Order, Veto } from './Desk'
import { Broadcast } from './Broadcast'
import { Center } from './Center'
import { Utilities } from './Utilities'
import { SharedResult, Summary } from './Results'
import { useValorant } from './store'
import { matchPath } from './paths'
import { go, root, Title, useValText } from './ui'
import './valorant.css'

export default function Workspace({ path, legacy }: { path: string; legacy: boolean }) {
  const { t } = useValText()
  const { w, issue } = useValorant()
  const section = path.slice('/valorant'.length)
  const match = w.active
  const expected = match ? matchPath(match) : ''
  const matchRoute = ['/match', '/coin', '/veto', '/side', '/result'].includes(section)
  useLayoutEffect(() => {
    const resolvedToss = section === '/coin' && match?.coin
    if (matchRoute && expected && section !== expected && !resolvedToss) go(expected)
  }, [matchRoute, section, expected, match?.coin])
  const record = section.startsWith('/result/') ? w.archive.find(({ id }) => id === section.slice('/result/'.length)) : undefined
  const utility = tools.find((tool) => section === '/tools/' + tool)
  let content
  if (!section) content = <Home />
  else if (section === '/broadcast') content = <Broadcast />
  else if (section.startsWith('/shared/')) content = <SharedResult token={section.slice('/shared/'.length)} />
  else if (utility) content = <Utilities key={utility} tool={utility} />
  else if (record) content = <Summary key={record.id} match={record} saved />
  else if (section === '/maps') content = <Maps />
  else if (section === '/setup' || section === '/quick') content = <Setup quick={section === '/quick'} />
  else if (matchRoute && match) {
    if (!match.roleA || section === '/coin' && match.coin) content = <Order match={match} />
    else if (expected === '/result') content = <Summary key={match.id} match={match} saved={false} />
    else content = <Veto key={match.id + '/' + match.decisions.length + '/' + match.roleA} match={match} />
  } else if (section === '/matches' || matchRoute) content = <Center legacy={legacy} />
  else content = <section><Title title={t('missing')} /><a href={root}>{t('homeTitle')}</a></section>
  return <div className="val-shell">
    {issue && section !== '/broadcast' && !section.startsWith('/shared/') && <p role="alert" className="workspace-alert">{t('error.' + issue, { defaultValue: t('error.invalidMatch') })}</p>}
    {content}
  </div>
}
