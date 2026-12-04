import { useEffect, useRef } from 'react'

const COLS = 22
const ROWS = 18

/**
 * Animated Emerald & Liquid Gold 3D perspective hexagonal mesh backdrop.
 * Renders a living emerald wireframe hex grid accented with shimmering molten-gold highlights and
 * glowing golden node sparks that gently undulate toward the vanishing point. Respects
 * `prefers-reduced-motion` by falling back to a single high-gloss static frame.
 */
export default function MeshBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let cssW = 0
    let cssH = 0
    let rafId = 0
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const project = (
      fx: number,
      fy: number,
      w: number,
      h: number,
      t: number,
    ): [number, number] => {
      const vpX = w * 0.5
      const vpY = h * 0.14

      const depth = Math.max(0, Math.min(1, fy))
      const spread = 1 - depth * 0.84
      const x = vpX + (fx - 0.5) * w * 1.44 * spread
      const y = vpY + (1 - depth) * (h * 1.06 - vpY)

      const wave1 = Math.sin(t * 0.9 + fx * 5 + fy * 3) * 9 * (1 - depth * 0.5)
      const wave2 = Math.sin(t * 0.55 + fx * 3 - fy * 7) * 5.5 * (1 - depth * 0.6)
      const wave3 = Math.cos(t * 0.35 + fx * 8 + fy * 2) * 3.5 * (1 - depth * 0.4)
      const wave4 = Math.sin(t * 1.1 + fx * 12 + fy * 5) * 2 * (1 - depth * 0.7)

      return [x + wave3 * 0.7 + wave4 * 0.3, y + wave1 + wave2]
    }

    const hexH = 1 / ROWS
    const hexW = 1 / COLS
    const rowH = hexH * 0.75

    type Edge = [[number, number], [number, number], boolean]
    const edges: Edge[] = []
    const sparks: [number, number, number][] = []

    const rx = hexW * 0.55
    const ry = hexH * 0.5
    const extraCols = 3
    const extraRows = 3

    for (let r = -extraRows; r <= ROWS + extraRows; r++) {
      for (let c = -extraCols; c <= COLS + extraCols; c++) {
        const offset = r % 2 !== 0 ? hexW * 0.5 : 0
        const cx = c * hexW + hexW * 0.5 + offset
        const cy = r * rowH + hexH * 0.5

        const v: [number, number][] = [
          [cx, cy - ry],
          [cx + rx, cy - ry * 0.5],
          [cx + rx, cy + ry * 0.5],
          [cx, cy + ry],
          [cx - rx, cy + ry * 0.5],
          [cx - rx, cy - ry * 0.5],
        ]

        // Alternate subtle gold-accented facets among lush emerald hex cells
        const isGoldCell = (Math.abs(r * 7 + c * 13) % 5) === 0
        edges.push([v[0], v[1], isGoldCell])
        edges.push([v[1], v[2], isGoldCell])
        edges.push([v[2], v[3], isGoldCell])

        if (isGoldCell && (Math.abs(r + c) % 2 === 0)) {
          sparks.push([v[0][0], v[0][1], (r * 0.7 + c * 1.3)])
        }
      }
    }

    const ALPHA_STEPS = 64
    const emeraldCache: string[] = Array.from({ length: ALPHA_STEPS })
    const goldCache: string[] = Array.from({ length: ALPHA_STEPS })
    for (let i = 0; i < ALPHA_STEPS; i++) {
      const a = i / (ALPHA_STEPS - 1)
      emeraldCache[i] = `rgba(0, 158, 79, ${a})`
      goldCache[i] = `rgba(229, 174, 16, ${a})`
    }

    const draw = (t: number) => {
      const w = cssW
      const h = cssH
      ctx.clearRect(0, 0, w, h)

      for (let i = 0; i < edges.length; i++) {
        const [a, b, isGold] = edges[i]
        const [x1, y1] = project(a[0], a[1], w, h, t)
        const [x2, y2] = project(b[0], b[1], w, h, t)

        const avgDepth = Math.max(0, Math.min(1, (a[1] + b[1]) * 0.5))
        const nearness = 1 - avgDepth
        const shimmer = isGold ? 0.55 + 0.45 * Math.sin(t * 2.2 + a[0] * 10 + a[1] * 8) : 1
        const alpha = Math.min(1, (0.1 + nearness * (isGold ? 0.52 : 0.38)) * shimmer)
        const lw = (isGold ? 0.75 : 0.45) + nearness * (isGold ? 1.1 : 0.75)

        const alphaIdx = Math.round(alpha * (ALPHA_STEPS - 1))
        ctx.strokeStyle = isGold ? goldCache[alphaIdx] : emeraldCache[alphaIdx]
        ctx.lineWidth = lw
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.stroke()
      }

      // Shimmering gold vertex sparkles
      for (let i = 0; i < sparks.length; i++) {
        const [sx, sy, phase] = sparks[i]
        const [px, py] = project(sx, sy, w, h, t)
        const nearness = 1 - Math.max(0, Math.min(1, sy))
        const pulse = 0.4 + 0.6 * Math.sin(t * 2.6 + phase)
        const radius = (1.1 + nearness * 2.1) * (0.75 + pulse * 0.4)
        ctx.fillStyle = `rgba(255, 215, 0, ${(0.25 + nearness * 0.65) * pulse})`
        ctx.beginPath()
        ctx.arc(px, py, radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const startTime = performance.now()
    const tick = (now: number) => {
      const t = (now - startTime) * 0.001
      draw(t)
      rafId = requestAnimationFrame(tick)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      cssW = rect.width
      cssH = rect.height
      const dpr = window.devicePixelRatio || 1
      canvas.width = cssW * dpr
      canvas.height = cssH * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(reduceMotion ? 0.6 : (performance.now() - startTime) * 0.001)
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()

    if (!reduceMotion) {
      rafId = requestAnimationFrame(tick)
    }

    return () => {
      ro.disconnect()
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  )
}
