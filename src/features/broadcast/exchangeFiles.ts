import { rasterSize } from '../cs2/raster'

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
export function downloadJSON(value: unknown, name: string) {
  downloadBlob(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }),
    name,
  )
}
export async function validateExchangeImages(images: Iterable<string | undefined>) {
  for (const src of images) {
    if (!src) continue
    const bytes = Uint8Array.from(atob(src.split(',')[1]), (c) =>
      c.charCodeAt(0),
    )
    const [width, height] = rasterSize(bytes, 'image/webp')
    if (!width || !height || Math.max(width, height) > 600)
      throw new Error('badImage')
    const bitmap = await createImageBitmap(
      new Blob([bytes], { type: 'image/webp' }),
    )
    try {
      if (Math.max(bitmap.width, bitmap.height) > 600)
        throw new Error('badImage')
    } finally {
      bitmap.close()
    }
  }
}
