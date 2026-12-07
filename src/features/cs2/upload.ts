import { rasterSize } from './raster'
// Re-encode decoded pixels. No SVG, remote URLs, or original file metadata enter storage.
export async function upload(file: File) {
  if (
    file.size > 3 * 1024 * 1024 ||
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
  )
    throw new Error('badImage')
  const [width, height] = rasterSize(
    new Uint8Array(await file.arrayBuffer()),
    file.type,
  )
  if (!width || !height || width * height > 16_000_000)
    throw new Error('badImage')
  const bitmap = await createImageBitmap(file)
  try {
    if (bitmap.width * bitmap.height > 16000000) throw new Error('badImage')
    const scale = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas
      .getContext('2d')!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/webp', 0.76)
    if (!data.startsWith('data:image/webp;base64,') || data.length > 260000)
      throw new Error('badImage')
    return data
  } finally {
    bitmap.close()
  }
}
