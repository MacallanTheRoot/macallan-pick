import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'
import {
  CanvasTexture, Euler, Group, Mesh, MeshBasicMaterial, OrthographicCamera, PMREMGenerator,
  Quaternion, Vector3, type Material, type Object3D, type Texture,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { CoinDesign } from '../games/coinDesign'
import type { TeamIdentity } from '../games/team'
import { orientCoin } from './orientation'
import { FaceArtwork } from './FaceArtwork'
import { coinPose, coinSupport, coinTiming, type CoinFace, type CoinFlight } from './timing'

export type CoinSceneProps = {
  model: 'cs2' | 'valorant' | 'league' | 'classic'
  face: CoinFace | null
  flight: CoinFlight | null
  teams?: Record<'A' | 'B', TeamIdentity>
  design: CoinDesign
  onReady: () => void
  onFailure: () => void
}

function disposeCoin(model: Group) {
  const materials = new Set<Material>(), textures = new Set<Texture>()
  model.traverse((node) => {
    if (!(node instanceof Mesh)) return
    node.geometry.dispose()
    for (const material of (Array.isArray(node.material) ? node.material : [node.material])) materials.add(material)
  })
  for (const material of materials) {
    for (const value of Object.values(material)) if (value?.isTexture) textures.add(value)
    material.dispose()
  }
  const bitmaps = new Set<ImageBitmap>()
  for (const texture of textures) {
    if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap)
      bitmaps.add(texture.image)
    texture.dispose()
  }
  bitmaps.forEach((bitmap) => bitmap.close())
}

function softShadow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(0,0,0,.85)')
  gradient.addColorStop(.5, 'rgba(0,0,0,.37)')
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  return new CanvasTexture(canvas)
}

function Studio() {
  const { gl, scene, invalidate } = useThree()
  useEffect(() => {
    const room = new RoomEnvironment()
    const generator = new PMREMGenerator(gl)
    const target = generator.fromScene(room, .09, .1, 60, { size: 64 })
    const previous = scene.environment
    scene.environment = target.texture
    scene.environmentIntensity = 1.18
    room.dispose()
    generator.dispose()
    invalidate()
    return () => {
      scene.environment = previous
      target.dispose()
    }
  }, [gl, scene, invalidate])
  return <>
    <hemisphereLight args={['#dde5ee', '#2a2520', .38]} />
    <directionalLight color="#fff0da" intensity={1.8} position={[-3, 4.4, 4]} />
    <directionalLight color="#b3ccff" intensity={1.55} position={[2.6, 2.1, -4]} />
    <directionalLight color="#f5f6f7" intensity={.34} position={[2, .2, 3]} />
  </>
}

const floor = -1.02
const up = new Vector3(0, 0, 1)

function Model({ model, face, flight, design, teams, onReady, onFailure }: CoinSceneProps) {
  const group = useRef<Group>(null)
  const shadow = useRef<Mesh>(null)
  const modelRef = useRef<Object3D | null>(null)
  const announced = useRef(false)
  const callback = useRef<number>(0)
  const yaw = useRef(new Quaternion())
  const normal = useRef(new Vector3())
  const toCamera = useRef(new Vector3())
  const euler = useRef(new Euler())
  const { gl, invalidate, size } = useThree()
  // These callbacks are refreshed after commit without restarting a download.
  const report = useRef({ onReady, onFailure })
  useLayoutEffect(() => { report.current = { onReady, onFailure } }, [onReady, onFailure])

  useEffect(() => {
    const container = group.current
    const abort = new AbortController()
    let loaded: Group | undefined
    let lost = false
    const contextLost = (event: Event) => {
      event.preventDefault()
      lost = true
      report.current.onFailure()
    }
    gl.domElement.addEventListener('webglcontextlost', contextLost)
    void (async () => {
      try {
        const response = await fetch(import.meta.env.BASE_URL + 'coins/' + model + '.glb', { signal: abort.signal })
        if (!response.ok) throw Error('Coin model unavailable')
        const parsed = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '')
        if (!container || abort.signal.aborted || lost) { disposeCoin(parsed.scene); return }
        loaded = parsed.scene
        modelRef.current = loaded
        container.add(loaded)
        invalidate()
      } catch {
        if (!abort.signal.aborted) report.current.onFailure()
      }
    })()
    return () => {
      abort.abort()
      gl.domElement.removeEventListener('webglcontextlost', contextLost)
      cancelAnimationFrame(callback.current)
      if (loaded) {
        container?.remove(loaded)
        disposeCoin(loaded)
      }
      modelRef.current = null
      announced.current = false
    }
  }, [gl, invalidate, model])

  useEffect(() => {
    const surface = shadow.current?.material
    if (!(surface instanceof MeshBasicMaterial)) return
    const texture = softShadow()
    surface.map = texture
    surface.needsUpdate = true
    invalidate()
    return () => { surface.map = null; texture.dispose() }
  }, [invalidate])

  useLayoutEffect(() => invalidate(), [face, flight, invalidate, size])

  useFrame(({ camera }) => {
    const piece = group.current
    if (!piece) return
    const elapsed = flight ? Math.max(0, performance.now() - flight.started) : coinTiming.reveal
    const pose = coinPose(face, flight?.from ?? null, elapsed, flight?.variation ?? 0)
    orientCoin(piece.quaternion, euler.current, yaw.current, pose)
    const normalY = normal.current.copy(up).applyQuaternion(piece.quaternion).y
    piece.position.y = floor + coinSupport(normalY) + pose.lift
    if (shadow.current && shadow.current.material instanceof MeshBasicMaterial) {
      const size = 1 + pose.lift * .58
      shadow.current.scale.set(size, size * .75, 1)
      shadow.current.material.opacity = .48 / size
    }
    if (camera instanceof OrthographicCamera) {
      const zoom = Math.min(size.width / 2.58, size.height / (2.60 + pose.lift * .18))
      if (camera.zoom !== zoom) {
        camera.zoom = zoom
        camera.updateProjectionMatrix()
      }
      const track = pose.lift * .71
      camera.position.set(.10, 1.65 + pose.camera * 3.1 + track, 6 - pose.camera * 1.9)
      camera.lookAt(0, .13 - pose.camera * .58 + track, 0)
    }
    if (modelRef.current && (!flight || elapsed >= coinTiming.reveal)) {
      const facing = normal.current.dot(toCamera.current.subVectors(camera.position, piece.position))
      gl.domElement.dataset.visibleFace = facing >= 0 ? 'heads' : 'tails'
    } else if (gl.domElement.dataset.visibleFace) delete gl.domElement.dataset.visibleFace
    if (modelRef.current && !announced.current) {
      announced.current = true
      callback.current = requestAnimationFrame(() => report.current.onReady())
    }
    if (flight && elapsed < coinTiming.reveal) invalidate()
  })
  return <>
    <group ref={group}>
      {model !== 'classic' && <>
        <FaceArtwork slot="A" team={teams?.A} game={model} design={design} />
        <FaceArtwork slot="B" team={teams?.B} game={model} design={design} />
      </>}
    </group>
    <mesh position={[0, floor - .014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[1.52, 72]} />
      <meshBasicMaterial color={model === 'league' ? '#2c3037' : model === 'valorant' ? '#28353f' : '#343835'}
        toneMapped={false} />
    </mesh>
    <mesh ref={shadow} position={[0, floor, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3.5, 3.5]} />
      <meshBasicMaterial color="#0a0b0f" transparent opacity={0} depthWrite={false} />
    </mesh>
  </>
}

export default function CoinCanvas(props: CoinSceneProps) {
  return <Canvas orthographic camera={{ position: [.10, 1.65, 6], near: .1, far: 30 }}
    frameloop="demand" dpr={[1, 1.35]} gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
    resize={{ scroll: false }}>
    <Studio />
    <Model {...props} />
  </Canvas>
}
