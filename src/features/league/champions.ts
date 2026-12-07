import { useEffect, useState } from 'react'
import type Snapshot from '../../data/champions/16.23.1.json'

export type Champion = (typeof Snapshot)['champions'][number]
export type Catalog = typeof Snapshot
export type Locale = keyof Champion['names']

const snapshots = import.meta.glob<Catalog>('../../data/champions/[0-9]*.json', { import: 'default' })
export async function loadCatalog(version: string) {
  const load = snapshots[`../../data/champions/${version}.json`]
  if (!load) throw Error('catalogUnavailable')
  return load()
}

export function useCatalog(version: string) {
  const [state, setState] = useState<{ version: string; catalog?: Catalog; error?: boolean }>()
  useEffect(() => {
    let current = true
    loadCatalog(version).then(
      (catalog) => { if (current) setState({ version, catalog }) },
      () => { if (current) setState({ version, error: true }) },
    )
    return () => { current = false }
  }, [version])
  return state?.version === version ? state : undefined
}

export const portraitFiles = import.meta.glob<string>('../../../artifacts/publisher-art/league/*/*.png', {
  query: '?url&no-inline', import: 'default', eager: true,
})
export function portraitUrl(version: string, champion: Champion) {
  return portraitFiles[`../../../artifacts/publisher-art/league/${version}/${champion.portrait.file}`]
}
function normalized(value: string) {
  return value.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '')
}
export function matches(c: Champion, query: string) {
  const term = normalized(query)
  return [c.token, c.names.en_US, c.names.tr_TR, c.titles.en_US, c.titles.tr_TR].some((text) => normalized(text).includes(term))
}
