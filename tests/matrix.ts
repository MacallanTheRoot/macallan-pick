import { test } from '@playwright/test'

export const viewports = [
  [320, 568],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
] as const

export function evidence() {
  return 'artifacts/lore-identity/after/' + test.info().project.name
}
