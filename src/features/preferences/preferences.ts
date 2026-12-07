import { create } from 'zustand'
import { z } from 'zod'
import { read, write } from '../../persistence/local'
import { durationSchema } from '../games/turnClock'

import { coinDesignSchema } from '../games/coinDesign'

const schema = z.object({
  sound: z.boolean().catch(false),
  volume: z.number().finite().min(0).max(1).catch(0.5),
  warning: z.boolean().catch(true),
  motion: z.enum(['system', 'reduced']).catch('system'),
  timer: durationSchema.catch(0),
  coin: coinDesignSchema.catch('game'),
  coinPresentation: z.enum(["3d", "lightweight"]).catch("3d"),
})
type Preferences = z.infer<typeof schema>
const key = 'preferences.v1'

function load(): Preferences {
  try {
    return schema.parse(JSON.parse(read(key) || '{}'))
  } catch {
    return schema.parse({})
  }
}

export const usePreferences = create<Preferences>(() => load())

export function updatePreferences(patch: Partial<Preferences>) {
  const state = schema.parse({ ...usePreferences.getState(), ...patch })
  if (!write(key, JSON.stringify(state))) return false
  usePreferences.setState(state)
  return true
}

export function motionReduced() {
  return usePreferences.getState().motion === 'reduced' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
}
