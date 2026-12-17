const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
// Cache the galaxy and accumulate trails without storing an ever-growing path.
const sky = document.createElement('canvas')
const trail = document.createElement('canvas')
const ink = trail.getContext('2d')
let cx, cy, scale

export function position(event) {
  return { x: (event.clientX-cx)/scale, y: (cy-event.clientY)/scale }
}

function screen({ x, y }) {
  return [cx + x*scale, cy - y*scale]
}

export function outside(star) {
  const [x, y] = screen(star)
  return x < -10 || x > 2*cx+10 || y < -10 || y > 2*cy+10
}

function galaxy() {
  const g = sky.getContext('2d')
  const glow = g.createRadialGradient(cx, cy, 0, cx, cy, scale*5)
  for (const [radius, color] of [
    [0, '#fff9e9'], [.035, '#ffe4d7'], [.09, '#dbb9fb'], [.17, '#9274df'],
    [.28, '#493e96'], [.45, '#202052'], [.72, '#0f102b'], [1, '#070817']
  ]) glow.addColorStop(radius, color)
  g.fillStyle = glow
  g.fillRect(0, 0, cx*2, cy*2)

  // A faint background sky and a spherical cloud with Plummer projected density.
  for (let i = 0; i < cx*cy/160; i++) {
    g.fillStyle = 'rgba(207,217,255,' + Math.random()**3*0.8 + ')'
    const size = 0.5 + Math.random()**5*1.5
    g.fillRect(Math.random()*2*cx, Math.random()*2*cy, size, size)
  }
  g.fillStyle = '#fff2ff35'
  for (let i = 0; i < 25000; i++) {
    const r = scale*Math.sqrt(1/Math.random() - 1)
    const angle = Math.random()*2*Math.PI
    const size = 0.4 + Math.random()**4*1.3
    g.fillRect(cx + r*Math.cos(angle), cy + r*Math.sin(angle), size, size)
  }
}

export function resize() {
  const old = document.createElement('canvas')
  old.width = trail.width
  old.height = trail.height
  old.getContext('2d').drawImage(trail, 0, 0)
  const previousScale = scale
  const previousX = cx
  const previousY = cy
  cx = canvas.clientWidth/2
  cy = canvas.clientHeight/2
  scale = Math.min(cx, cy)/4
  const ratio = Math.min(devicePixelRatio, 2)
  for (const layer of [canvas, sky, trail]) {
    layer.width = 2*cx*ratio
    layer.height = 2*cy*ratio
    layer.getContext('2d').scale(ratio, ratio)
  }
  if (previousScale) {
    const k = scale/previousScale
    ink.drawImage(old, cx-previousX*k, cy-previousY*k, 2*previousX*k, 2*previousY*k)
  }
  galaxy()
}

export function clearTrail() {
  ink.clearRect(0, 0, 2*cx, 2*cy)
}

export function trace(from, to) {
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

function drawStar(x, y) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, 28)
  light.addColorStop(0, '#ffffed')
  light.addColorStop(.18, '#fffbd0')
  light.addColorStop(.24, '#ffb52e')
  light.addColorStop(.4, '#ff9d2199')
  light.addColorStop(1, '#ff821000')
  ctx.fillStyle = light
  ctx.fillRect(x-28, y-28, 56, 56)
}

function arrow(x, y, dx, dy, demo) {
  const length = Math.hypot(dx, dy)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.atan2(dy, dx))
  ctx.strokeStyle = '#ffda80'
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'
  if (demo) {
    ctx.beginPath()
    ctx.arc(0, 0, 17, 0, 2*Math.PI)
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.lineWidth = 2.5
    ctx.setLineDash([6, 7])
  }
  ctx.beginPath()
  ctx.moveTo(demo ? 24 : 0, 0)
  ctx.lineTo(length, 0)
  ctx.stroke()
  ctx.setLineDash([])
  const head = Math.min(12, length/2)
  ctx.beginPath()
  ctx.moveTo(length-head, -head*.55)
  ctx.lineTo(length, 0)
  ctx.lineTo(length-head, head*.55)
  ctx.stroke()
  ctx.restore()
}

export function draw(star, aim) {
  ctx.drawImage(sky, 0, 0, 2*cx, 2*cy)
  ctx.drawImage(trail, 0, 0, 2*cx, 2*cy)
  const [x, y] = screen(star ?? { x: -2.05, y: 0.65 })
  if (!star) arrow(x, y, scale*.55, scale*1.35, true)
  if (aim) arrow(x, y, aim.x*scale, -aim.y*scale, false)
  drawStar(x, y)
}
