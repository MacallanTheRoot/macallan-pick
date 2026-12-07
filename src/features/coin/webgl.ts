let available: boolean | undefined

export function supportsCoinWebGL(): boolean {
  if (available !== undefined) return available

  try {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const context = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    })
    available = !!context && !context.isContextLost()
    context?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    available = false
  }

  return available
}
