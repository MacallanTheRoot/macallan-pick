import { z } from 'zod'
export const imageData = z
  .string()
  .max(260000)
  .regex(/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/)
export const teamSchema = z.object({
  name: z.string().max(48),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  seed: z.number().int().min(1).max(9999).nullable(),
  logo: imageData.optional(),
  tag: z.string().max(8).optional(),
  profileId: z
    .string()
    .max(48)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  emblem: z
    .enum([
      'falcon',
      'spire',
      'wolf',
      'delta',
      'patrol',
      'ember',
      'bulwark',
      'blade',
      'vector',
      'beacon',
      'grove',
      'sun',
      'wave',
      'ridge',
    ])
    .optional(),
})
export type TeamIdentity = z.infer<typeof teamSchema>
