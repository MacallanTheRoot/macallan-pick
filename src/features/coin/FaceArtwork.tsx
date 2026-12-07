import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace, type Mesh } from 'three'
import { marks } from '../cs2/emblems'
import { teamEmblem } from '../cs2/match'
import { defaultEntrant } from '../games/identities'
import { imageData, type TeamIdentity } from '../games/team'
import type { CoinDesign } from '../games/coinDesign'
import type { Game } from '../../routes'

function paintBadge(ctx: CanvasRenderingContext2D, color: string, art: string, image?: HTMLImageElement) {
  ctx.clearRect(0, 0, 256, 256)
  ctx.beginPath()
  ctx.arc(128, 128, 120, 0, Math.PI * 2)
  ctx.fillStyle = '#1c252e'
  ctx.fill()
  ctx.globalAlpha = .3
  ctx.fillStyle = color
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.stroke()
  if (image) {
    const scale = 152 / Math.max(image.naturalWidth, image.naturalHeight)
    const width = image.naturalWidth * scale, height = image.naturalHeight * scale
    ctx.drawImage(image, 128 - width / 2, 125 - height / 2, width, height)
  } else {
    ctx.save()
    ctx.translate(46, 37)
    ctx.scale(3.42, 3.42)
    ctx.fillStyle = '#f0ede5'
    ctx.fill(new Path2D(art), 'evenodd')
    ctx.restore()
  }
}

export function FaceArtwork({ slot, team, game, design }: {
  slot: 'A' | 'B'; team?: TeamIdentity; game: Game; design: CoinDesign
}) {
  const defaults = defaultEntrant(game, slot)
  const emblem = team ? teamEmblem(team, slot) : defaults.emblem!
  const color = team?.color ?? defaults.color
  const logo = imageData.safeParse(team?.logo).data
  const show = design === 'team' || Boolean(logo) || defaults.emblem !== emblem || defaults.color !== color
  const overlay = useRef<Mesh>(null)
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    const material = overlay.current?.material
    if (!(material instanceof MeshBasicMaterial)) return
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    let mounted = true
    function draw(image?: HTMLImageElement) {
      if (!ctx || !mounted) return
      paintBadge(ctx, color, marks[emblem], image)
      texture.needsUpdate = true
      invalidate()
    }
    material.map = texture
    material.needsUpdate = true
    draw()
    if (logo) {
      const image = new Image()
      image.src = logo
      void image.decode().then(() => {
        if (image.naturalWidth && image.naturalHeight) draw(image)
      }).catch(() => {})
    }
    return () => {
      mounted = false
      material.map = null
      texture.dispose()
    }
  }, [show, emblem, color, logo, invalidate])
  if (!show) return null
  // Both faces use the same upright UVs. The back is turned outwards as a whole.
  return <mesh ref={overlay} position={[0, .022, slot === 'A' ? .163 : -.163]}
    rotation={[0, slot === 'A' ? 0 : Math.PI, 0]}>
    <planeGeometry args={[.81, .81]} />
    <meshBasicMaterial color="#ffffff" toneMapped={false} alphaTest={.49} transparent />
  </mesh>
}
