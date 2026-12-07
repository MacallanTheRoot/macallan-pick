import type { TeamIdentity } from './team'

const sources = {
  shattered: 'https://www.counter-strike.net/shatteredweb?l=en',
  riptide: 'https://www.counter-strike.net/riptide',
  faction: 'https://counterstrike.fandom.com/wiki/Category:Factions',
  protocol: 'https://wiki.playvalorant.com/en-us/VALORANT_Protocol',
  legion: 'https://wiki.playvalorant.com/en-us/VALORANT_Legion',
}
type Game = 'cs2' | 'league' | 'valorant'
type Group = 'ct' | 't' | 'region' | 'alpha' | 'omega'
type Slot = 'A' | 'B'
export type IdentityProfile = {
  id: string
  game: Game
  name: string
  shortName: string
  group: Group
  color: string
  emblem: NonNullable<TeamIdentity['emblem']>
  source: string
}
function cs(
  id: string,
  name: string,
  shortName: string,
  group: 'ct' | 't',
  color: string,
  emblem: IdentityProfile['emblem'],
  source = sources.faction,
): IdentityProfile {
  return {
    id: 'cs2-' + id,
    game: 'cs2',
    name,
    shortName,
    group,
    color,
    emblem,
    source,
  }
}
function region(
  id: string,
  name: string,
  shortName: string,
  color: string,
  emblem: IdentityProfile['emblem'],
): IdentityProfile {
  return {
    id: 'league-' + id,
    game: 'league',
    name,
    shortName,
    group: 'region',
    color,
    emblem,
    source: 'https://universe.leagueoflegends.com/en_US/region/' + id + '/',
  }
}
const registry: Record<
  Game,
  readonly [IdentityProfile, IdentityProfile, ...IdentityProfile[]]
> = {
  cs2: [
    cs('sas', 'SAS', 'SAS', 'ct', '#94abc0', 'patrol', sources.shattered),
    cs('phoenix', 'Phoenix Connexion', 'Phoenix', 't', '#c6a273', 'ember'),
    cs('fbi', 'FBI', 'FBI', 'ct', '#8faacb', 'delta', sources.shattered),
    cs('swat', 'SWAT', 'SWAT', 'ct', '#9eb8ae', 'spire'),
    cs('seal', 'SEAL Team 6', 'SEAL', 'ct', '#8ba8ca', 'wave', sources.riptide),
    cs('ksk', 'KSK', 'KSK', 'ct', '#b5b99b', 'ridge', sources.shattered),
    cs(
      'gendarmerie',
      'Gendarmerie Nationale',
      'GN',
      'ct',
      '#9eafd0',
      'beacon',
      sources.riptide,
    ),
    cs(
      'elite',
      'Elite Crew',
      'Elite',
      't',
      '#c9b48d',
      'ridge',
      sources.shattered,
    ),
    cs('professionals', 'The Professionals', 'Pro', 't', '#b6a9cb', 'vector'),
    cs('sabre', 'Sabre', 'Sabre', 't', '#c2a1a0', 'blade', sources.shattered),
    cs(
      'guerrilla',
      'Guerrilla Warfare',
      'GW',
      't',
      '#abb78e',
      'grove',
      sources.riptide,
    ),
  ],
  league: [
    region('demacia', 'Demacia', 'Demacia', '#ddcc9f', 'bulwark'),
    region('noxus', 'Noxus', 'Noxus', '#cf8189', 'blade'),
    region('piltover', 'Piltover', 'Piltover', '#d9bb83', 'beacon'),
    region('zaun', 'Zaun', 'Zaun', '#a8bc89', 'vector'),
    region('ionia', 'Ionia', 'Ionia', '#daadc0', 'grove'),
    region('freljord', 'Freljord', 'Freljord', '#a4c5dc', 'ridge'),
    region('shurima', 'Shurima', 'Shurima', '#ddb674', 'sun'),
    region('bilgewater', 'Bilgewater', 'Bilge', '#bb9c83', 'wave'),
    region('shadow-isles', 'Shadow Isles', 'Isles', '#a1c6bf', 'spire'),
  ],
  valorant: [
    {
      id: 'valorant-protocol',
      game: 'valorant',
      name: 'VALORANT Protocol',
      shortName: 'Protocol',
      group: 'alpha',
      color: '#a7bcce',
      emblem: 'vector',
      source: sources.protocol,
    },
    {
      id: 'valorant-legion',
      game: 'valorant',
      name: 'VALORANT Legion',
      shortName: 'Legion',
      group: 'omega',
      color: '#e58d96',
      emblem: 'beacon',
      source: sources.legion,
    },
  ],
}
export const identityProfiles = registry
export function entrant(
  profile: IdentityProfile,
  seed: TeamIdentity['seed'],
): TeamIdentity {
  return {
    profileId: profile.id,
    name: profile.name,
    tag: profile.shortName,
    color: profile.color,
    emblem: profile.emblem,
    seed,
  }
}
export function defaultEntrant(
  game: Game,
  slot: Slot,
  seed: TeamIdentity['seed'] = slot === 'A' ? 1 : 2,
) {
  return entrant(registry[game][slot === 'A' ? 0 : 1], seed)
}
export function neutralEntrant(
  slot: Slot,
  name: string,
  seed: TeamIdentity['seed'],
): TeamIdentity {
  return {
    name,
    seed,
    color: slot === 'A' ? '#a3b0be' : '#b7b3aa',
    emblem: slot === 'A' ? 'falcon' : 'spire',
  }
}
