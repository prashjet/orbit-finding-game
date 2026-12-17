import { paintGalaxy } from './galaxy.js'
import { projection } from './projection.js'

const canvas = document.querySelector('#sky')
const ctx = canvas.getContext('2d')
// Cache the galaxy and accumulate trails without storing an ever-growing path.
const sky = document.createElement('canvas')
const trail = document.createElement('canvas')
const previousTrail = document.createElement('canvas')
const starSprite = document.createElement('canvas')
const glowRadius = 28
const ink = trail.getContext('2d')
let cx, cy, scale
let path = [], previous = []
let stride = 4, samples = 0

export function position(event) {
  return { x: (event.clientX-cx)/scale, y: (cy-event.clientY)/scale }
}

export function screen({ x, y }) {
  return [cx + x*scale, cy - y*scale]
}

export function outside(star) {
  const [x, y] = screen(star)
  return Math.abs(x - cx) >= cx + glowRadius || Math.abs(y - cy) >= cy + glowRadius
}

export function resize() {
  const previousScale = scale
  const previousX = cx
  const previousY = cy
  cx = canvas.clientWidth/2
  cy = canvas.clientHeight/2
  scale = Math.min(cx, cy)/4
  const ratio = Math.min(devicePixelRatio, 2)
  for (const layer of [canvas, sky, trail, previousTrail]) {
    const preserve = previousScale && (layer === trail || layer === previousTrail)
    const old = document.createElement('canvas')
    if (preserve) {
      old.width = layer.width
      old.height = layer.height
      old.getContext('2d').drawImage(layer, 0, 0)
    }
    layer.width = 2*cx*ratio
    layer.height = 2*cy*ratio
    const context = layer.getContext('2d')
    context.scale(ratio, ratio)
    if (preserve) {
      const k = scale/previousScale
      context.drawImage(old, cx-previousX*k, cy-previousY*k, 2*previousX*k, 2*previousY*k)
    }
  }
  paintGalaxy({ g: sky.getContext('2d'), cx, cy, scale, width: 2*cx, height: 2*cy }, projection(0, 0), 1)
  prepareStar(ratio)
}

// Replace the comparison layer only when a launch is committed.
export function startTrail(keepPrevious) {
  previous = keepPrevious ? path : []
  path = []
  stride = 4
  samples = 0
  const muted = previousTrail.getContext('2d')
  muted.clearRect(0, 0, 2*cx, 2*cy)
  if (keepPrevious) {
    muted.drawImage(trail, 0, 0, 2*cx, 2*cy)
    muted.save()
    muted.globalCompositeOperation = 'source-in'
    muted.fillStyle = '#a4baff99'
    muted.fillRect(0, 0, 2*cx, 2*cy)
    muted.restore()
  }
  ink.clearRect(0, 0, 2*cx, 2*cy)
}

export function trace(from, to) {
  // Keep the entire shape for rotation without unbounded history.
  if (samples++ % stride === 0) path.push({ x: from.x, y: from.y, z: 0 })
  if (path.length >= 16000) {
    path = path.filter((_, i) => i % 2 === 0)
    stride *= 2
  }
  ink.beginPath()
  ink.moveTo(...screen(from))
  ink.lineTo(...screen(to))
  ink.strokeStyle = '#ffcb65'
  ink.lineWidth = 2.4
  ink.lineCap = 'round'
  ink.shadowColor = '#ff9615'
  ink.shadowBlur = 5
  ink.stroke()
}

// Render the full gradient once so canvas edges only clip a finished image.
function prepareStar(ratio) {
  const r = glowRadius
  starSprite.width = starSprite.height = Math.ceil(2*r*ratio)
  const g = starSprite.getContext('2d')
  g.scale(ratio, ratio)
  const light = g.createRadialGradient(r, r, 0, r, r, r)
  light.addColorStop(0, '#ffffed')
  light.addColorStop(.18, '#fffbd0')
  light.addColorStop(.24, '#ffb52e')
  light.addColorStop(.4, '#ff9d2199')
  light.addColorStop(1, '#ff821000')
  g.fillStyle = light
  g.fillRect(0, 0, 2*r, 2*r)
}

export function arrow(x, y, dx, dy, demo, context = ctx) {
  const length = Math.hypot(dx, dy)
  context.save()
  context.translate(x, y)
  context.rotate(Math.atan2(dy, dx))
  context.strokeStyle = demo ? '#ffda80' : '#abf5ff'
  if (!demo) {
    context.shadowColor = '#11132f'
    context.shadowBlur = 4
    context.setLineDash([6, 5])
  }
  context.lineWidth = 2.5
  context.lineCap = 'round'
  if (demo) {
    context.beginPath()
    context.arc(0, 0, 17, 0, 2*Math.PI)
    context.lineWidth = 1
    context.stroke()
    context.lineWidth = 2.5
    context.setLineDash([6, 7])
  }
  context.beginPath()
  context.moveTo(demo ? 24 : 0, 0)
  context.lineTo(length, 0)
  context.stroke()
  context.setLineDash([])
  const head = Math.min(12, length/2)
  context.beginPath()
  context.moveTo(length-head, -head*.55)
  context.lineTo(length, 0)
  context.lineTo(length-head, head*.55)
  context.stroke()
  context.restore()
}

export function hitTest(event, launch) {
  if (!launch) return null
  const [x, y] = screen(launch)
  const dx = launch.dx*scale
  const dy = -launch.dy*scale
  const px = event.clientX - x
  const py = event.clientY - y
  return pickHandle(px, py, dx, dy, event.pointerType)
}

export function pickHandle(px, py, dx, dy, pointerType) {
  const base = Math.hypot(px, py)
  const tip = Math.hypot(px-dx, py-dy)
  const radius = pointerType === 'touch' ? 23 : 16
  // For a very short arrow the centre dot and outer ring remain distinct.
  if (Math.hypot(dx, dy) < 8 && base <= radius) {
    return tip <= 7 ? 'velocity' : 'position'
  }
  if (tip <= radius && tip < base) return 'velocity'
  if (base <= radius) return 'position'
  // The shaft remains usable if moving the launch point pushed the tip offscreen.
  const fraction = (px*dx + py*dy)/(dx*dx + dy*dy)
  if (fraction > 0 && fraction < 1 && Math.hypot(px-fraction*dx, py-fraction*dy) < 8) {
    return 'velocity'
  }
  return null
}

export function handle(x, y, radius, color, context = ctx) {
  context.beginPath()
  context.arc(x, y, radius, 0, 2*Math.PI)
  context.fillStyle = '#10142bc9'
  context.fill()
  context.strokeStyle = color
  context.lineWidth = 2.5
  context.stroke()
}

export function draw(star, launch) {
  ctx.drawImage(sky, 0, 0, 2*cx, 2*cy)
  ctx.drawImage(previousTrail, 0, 0, 2*cx, 2*cy)
  ctx.drawImage(trail, 0, 0, 2*cx, 2*cy)
  if (launch) {
    const [x, y] = screen(launch)
    const dx = launch.dx*scale
    const dy = -launch.dy*scale
    arrow(x, y, dx, dy, false)
    handle(x, y, 13, '#ffda80')
    handle(x+dx, y+dy, 4, '#abf5ff')
  } else {
    arrow(...screen({ x: -2.05, y: 0.65 }), scale*.55, scale*1.35, true)
  }
  if (star && outside(star)) return
  const [x, y] = screen(star ?? launch ?? { x: -2.05, y: 0.65 })
  const r = glowRadius
  if (star || !launch) ctx.drawImage(starSprite, x-r, y-r, 2*r, 2*r)
}

// The level transition tilts only the frozen orbital plane, not the sky.
export function frozenPlane() {
  return { canvas, cx, cy, scale, path, previous }
}

export function paintStar(context, x, y, radius) {
  context.drawImage(starSprite, x-radius, y-radius, 2*radius, 2*radius)
}
