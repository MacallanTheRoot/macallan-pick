import { z } from 'zod'

export const coinDesigns = ['game', 'classic', 'team'] as const
export const coinDesignSchema = z.enum(coinDesigns)
export type CoinDesign = z.infer<typeof coinDesignSchema>
