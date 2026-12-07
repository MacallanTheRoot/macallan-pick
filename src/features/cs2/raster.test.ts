import { expect, test } from 'vitest'
import { rasterSize } from './raster'
import { upload } from './upload'

test('checks signatures and declared dimensions before decoding an upload', async () => {
  const png = new Uint8Array(32)
  const header = new DataView(png.buffer)
  header.setUint32(0, 0x89504e47)
  header.setUint32(4, 0x0d0a1a0a)
  header.setUint32(12, 0x49484452)
  header.setUint32(16, 5000)
  header.setUint32(20, 4000)
  expect(rasterSize(png, 'image/png')).toEqual([5000, 4000])
  expect(() => rasterSize(png, 'image/jpeg')).toThrow()
  await expect(
    upload(new File([png], 'photo.png', { type: 'image/png' })),
  ).rejects.toThrow('badImage')
})

test('reads a progressive JPEG frame following an application marker', () => {
  const frame = Uint8Array.of(
    255,
    216,
    255,
    224,
    0,
    4,
    0,
    0,
    255,
    194,
    0,
    11,
    8,
    0,
    100,
    0,
    200,
    1,
    1,
    17,
    0,
  )
  expect(rasterSize(frame, 'image/jpeg')).toEqual([200, 100])
  expect(() => rasterSize(frame.subarray(0, 12), 'image/jpeg')).toThrow()
})
