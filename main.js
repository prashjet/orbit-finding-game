import { collection, startCollection } from './src/collection.js'
import { setupStudio } from './src/studio.js'
import { missionOpen, showMission } from './src/missions.js'
import * as field from './src/plummer.js'
import { step } from './src/physics.js'
import * as view from './src/render.js'

import { analyse } from './src/classification.js'
import { setupCatalogue, discover, seedLevel1 } from './src/catalogue.js'

const canvas = document.querySelector('#sky')
const clear = document.querySelector('#clear')
const hint = document.querySelector('#hint')
const instructions = hint.textContent
const dt = 0.01
const speed = 6  // simulation time units per real second
const velocityScale = 2.4  // world units of drag per unit speed

// The launch vector is stored in world units, independently of the moving star.
let inSpace = false
let loadingSpace = false
let launch = null
let star = null
let drag = null
let frame = null
let lastTime
let remaining
let initial
let result
let elapsed
let escaped
let announced
const developer = document.querySelector('#developer')
developer.hidden = !new URLSearchParams(location.search).has('dev')

function diagnostics() {
  if (developer.hidden) return
  if (!result) {
    developer.textContent = 'Plummer potential · Launch a star'
    return
  }
  const { E, circularity, type } = result
  developer.textContent = [
    'Plummer potential',
    'Energy        ' + E.toPrecision(6),
    'Circularity   ' + (circularity === null ? '—' : circularity.toPrecision(6)),
    'Orbit         ' + type
  ].join('\n')
}

function redraw() {
  view.draw(drag ? null : star, drag ? drag.preview : launch)
}

function reset() {
  cancelAnimationFrame(frame)
  frame = null
  drag = null
  star = null
  launch = null
  result = null
  diagnostics()
  view.startTrail(false)
  redraw()
  clear.disabled = true
  canvas.style.cursor = 'crosshair'
  hint.textContent = instructions
}

function updatePreview(event) {
  const point = view.position(event)
  const dx = point.x - drag.start.x
  const dy = point.y - drag.start.y
  // Use pointer displacement so grabbing just off centre doesn't move a handle.
  if (drag.mode === 'position') {
    drag.preview.x = launch.x + dx
    drag.preview.y = launch.y + dy
  } else {
    drag.preview.dx = (drag.mode === 'velocity' ? launch.dx : 0) + dx
    drag.preview.dy = (drag.mode === 'velocity' ? launch.dy : 0) + dy
  }
}

canvas.addEventListener('pointerdown', event => {
  if (inSpace || loadingSpace || drag || event.button !== 0) return
  collection.cancel()
  const mode = view.hitTest(event, launch) ?? 'new'
  const start = view.position(event)
  const preview = mode === 'new' ? { ...start, dx: 0, dy: 0 } : { ...launch }
  drag = { id: event.pointerId, mode, start, preview, message: hint.textContent }
  cancelAnimationFrame(frame)
  canvas.setPointerCapture(event.pointerId)
  canvas.style.cursor = 'grabbing'
  hint.textContent = mode === 'position'
    ? 'Move the starting point · Velocity stays fixed'
    : 'Longer arrow gives more speed · Release to launch'
  redraw()
})

canvas.addEventListener('pointermove', event => {
  if (!drag) {
    canvas.style.cursor = view.hitTest(event, launch) ? 'grab' : 'crosshair'
  } else if (event.pointerId === drag.id) {
    updatePreview(event)
    redraw()
  }
})

canvas.addEventListener('lostpointercapture', event => {
  if (event.pointerId !== drag?.id) return
  // A cancelled gesture leaves both trails and the running orbit intact.
  hint.textContent = drag.message
  drag = null
  canvas.style.cursor = 'crosshair'
  redraw()
  if (frame !== null) {
    lastTime = performance.now()
    frame = requestAnimationFrame(animate)
  }
})

canvas.addEventListener('pointerup', event => {
  if (event.pointerId !== drag?.id) return
  updatePreview(event)
  view.startTrail(launch !== null)
  launch = drag.preview
  drag = null
  canvas.style.cursor = view.hitTest(event, launch) ? 'grab' : 'crosshair'
  launchStar()
  collection.visit(1,initial)
})

function launchStar() {
  collection.cancel()
  const { x, y, dx, dy } = launch
  star = { x, y, vx: dx/velocityScale, vy: dy/velocityScale }
  initial = { ...star }
  result = analyse(initial)
  diagnostics()
  elapsed = 0
  escaped = false
  announced = false
  hint.textContent = 'Drag the ring or arrow · Drag elsewhere for a new star'
  clear.disabled = false
  if (result.type === 'stationary') {
    frame = null
    hint.textContent = 'Gravity balances at the centre. Move the ring or give the star a push.'
    redraw()
    return
  }
  remaining = 0
  lastTime = performance.now()
  frame = requestAnimationFrame(animate)
}

function animate(now) {
  if (missionOpen()) {
    lastTime = now
    frame = requestAnimationFrame(animate)
    return
  }
  // Limit catch-up after a suspended tab, always taking whole fixed steps.
  const seconds = Math.max(0, Math.min((now-lastTime)/1000, 0.1))
  elapsed += seconds
  lastTime = now
  if (!escaped) {
    remaining += seconds*speed
    while (remaining >= dt) {
      const previous = { x: star.x, y: star.y }
      step(star, dt, field)
      view.trace(previous, star)
      remaining -= dt
    }
    redraw()
    const outward = star.x*star.vx + star.y*star.vy > 0
    escaped = result.type === 'escape' && outward && view.outside(star)
  }
  // Count visible animation time, including a pause on a completed escape trail.
  if (!announced && elapsed >= 2.8) {
    announced = true
    discover(result.type, initial)
  }
  if (escaped && announced) {
    frame = null
    return
  }
  frame = requestAnimationFrame(animate)
}

clear.addEventListener('click', () => {
  collection.cancel()
  collection.visit(1,null)
  reset()
})
// The continue button can change the canvas height on portrait screens.
const layout = new ResizeObserver(() => {
  if (inSpace) return
  view.resize()
  redraw()
})
layout.observe(canvas)

let resumeSpace
function revisitSphere() {
  inSpace = false
  collection.cancel()
  collection.visit(1)
  view.resize()
  redraw()
  layout.observe(canvas)
  clear.disabled = !launch
  const back = document.querySelector('#continue')
  back.hidden = false
  back.textContent = 'Return to Level 3 →'
  if (frame !== null) {
    lastTime = performance.now()
    frame = requestAnimationFrame(animate)
  }
}

async function enterSpace(direct,entry) {
  if (inSpace || loadingSpace || drag) return
  loadingSpace = true
  collection.cancel()
  try {
    // Keep Level 1 usable if the browser cannot load a Level 2 dependency.
    if (resumeSpace) resumeSpace()
    else {
      const { startLevel2 } = await import('./src/level2.js')
      const frozen = direct ? null : { ...view.frozenPlane(), star, initial: star ? initial : null }
      resumeSpace = startLevel2(frozen,revisitSphere,entry)
    }
  } catch (error) {
    console.error('Level 2 failed to start', error)
    document.querySelector('#space').hidden = true
    hint.textContent = 'Level 2 could not load. Refresh the page to try again.'
    return
  } finally {
    loadingSpace = false
  }
  inSpace = true
  layout.disconnect()
  cancelAnimationFrame(frame)
  clear.disabled = true
}

const level = new URLSearchParams(location.search).get('level')
const practice = ['1-end','2-end','2','3'].includes(level)
startCollection(practice)
await setupStudio(practice)
view.resize()
reset()
setupCatalogue()
const saved = collection.launch(1)
if (saved) {
  launch={x:saved.x,y:saved.y,dx:saved.vx*velocityScale,dy:saved.vy*velocityScale}
  launchStar()
}
if (level === '1-end') {
  const { x, y, vx, vy } = seedLevel1()
  launch = { x, y, dx: vx*velocityScale, dy: vy*velocityScale }
  view.startTrail(false)
  launchStar()
  remaining = 30 // Draw a few turns on the first frame.
  announced = true
  hint.textContent = 'All four paths found! Choose Level 2 to see what changes.'
} else if (level === '2-end') await enterSpace(true,level)
else if (level === '3') showMission('third', {onContinue:()=>enterSpace(true,level)})
else if (level === '2') showMission('disc', {onContinue:()=>enterSpace(true)})
else if (collection.level===2 && !collection.launch(2)) await enterSpace(true)
else if (collection.level>1) await enterSpace(true,'resume')
else if (!collection.returning || collection.warning) showMission('sphere')

document.querySelector('#sphereBrief').onclick = () => {
  if (!drag) showMission('sphere', { review: true })
}
document.querySelector('#continue').onclick = () => {
  if (drag) return
  if (resumeSpace) return enterSpace(false)
  if (collection.launch(2)) return enterSpace(true,'resume')
  showMission('disc', { onContinue: () => enterSpace(false) })
}
