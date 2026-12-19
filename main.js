import { collection, startCollection } from './src/collection.js'
import { setupStudio } from './src/studio.js'
import { missionOpen, showMission, showTargets } from './src/missions.js'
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
let lesson = null
const coach = document.querySelector('#coach')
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
let escapeNotice = 0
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

function teach(step) {
  lesson = step
  coach.hidden = !step || step === 'watch'
  if (step === 'velocity') {
    launch = {x:-2,y:0,dx:.6,dy:1.4}
    hint.textContent = '1 / 2   Drag the cyan arrowhead to launch your star. A longer arrow means more speed.'
    view.resize()
  } else if (step === 'position') {
    hint.textContent = '2 / 2   Drag the gold ring to move the starting point. The velocity stays the same.'
  } else if (step === 'watch') {
    hint.textContent = 'Watch how the new starting point changes the path.'
  } else {
    view.resize()
    hint.textContent = 'Find three different paths. Adjust the ring or arrow, or drag elsewhere to start again.'
  }
  redraw()
}

function redraw() {
  if (lesson && !coach.hidden) {
    const tip = lesson === 'velocity'
    const p = drag?.preview ?? launch
    const [x,y] = view.screen({x:p.x+(tip?p.dx:0), y:p.y+(tip?p.dy:0)})
    coach.style.left = x+'px'
    coach.style.top = y+'px'
    coach.style.color = tip ? '#abf5ff' : '#ffda80'
  }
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
  if (lesson && mode !== lesson) return
  const start = view.position(event)
  const preview = mode === 'new' ? { ...start, dx: 0, dy: 0 } : { ...launch }
  drag = { id: event.pointerId, px:event.clientX, py:event.clientY, mode, start, preview, message: hint.textContent }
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

canvas.addEventListener('lostpointercapture', cancelDrag)
function cancelDrag(event) {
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
}

canvas.addEventListener('pointerup', event => {
  if (event.pointerId !== drag?.id) return
  updatePreview(event)
  if (lesson && Math.hypot(event.clientX-drag.px,event.clientY-drag.py)<5) {
    // A tap leaves the highlighted task in place.
    cancelDrag(event)
    return
  }
  view.startTrail(star !== null)
  launch = drag.preview
  drag = null
  canvas.style.cursor = view.hitTest(event, launch) ? 'grab' : 'crosshair'
  launchStar()
  if (lesson === 'velocity') {
    announced = true
    clear.disabled = true
    teach('position')
  } else if (lesson === 'position') {
    announced = true
    clear.disabled = true
    teach('watch')
    if (frame === null) frame = requestAnimationFrame(animate)
  } else {
    collection.visit(1,initial)
  }
})

function launchStar() {
  collection.cancel()
  const { x, y, dx, dy } = launch
  star = { x, y, vx: dx/velocityScale, vy: dy/velocityScale }
  initial = { ...star }
  result = analyse(initial)
  diagnostics()
  elapsed = 0
  escapeNotice = 0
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
  if (lesson === 'watch' && elapsed >= 3) {
    frame = null
    showTargets('sphere', () => {
      star = result = null
      view.startTrail(false)
      diagnostics()
      teach(null)
      collection.visit(1,initial)
    })
    return
  }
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
  if (escaped) {
    const notice = 'Too fast! Your star escaped the galaxy. Try a shorter arrow.'
    if (!escapeNotice) hint.textContent = lesson === 'position'
      ? 'This star escaped! Now drag the gold ring to change where it starts.'
      : notice
    escapeNotice += seconds
    if (lesson === 'position' || escapeNotice >= 4) {
      if (hint.textContent === notice) hint.textContent = instructions
      frame = null
      return
    }
  }
  if (!announced && result.type !== 'escape' && elapsed >= 2.8) {
    announced = true
    discover(result.type, initial)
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
  back.textContent = 'Return to exploring →'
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
const practice = ['1','1-end','2-end','2','3','3-end'].includes(level)
startCollection(practice)
const openTransfer=await setupStudio(practice,async target=>{
  if (target===1) {
    if (inSpace) document.querySelector('#backSphere').click()
    return
  }
  if (!inSpace) {
    if (!resumeSpace && !collection.launch(2) && !collection.launch(3)) {
      continueLevel()
      return
    }
    // A student entering a new galaxy still sees its introduction.
    collection.visit(target===3 && collection.launch(3) ? 3 : 2)
    await enterSpace(true,'resume')
  }
  if (target===2 && !document.querySelector('#thirdCatalogue').hidden) document.querySelector('#backDisc').click()
  if (target===3 && !document.querySelector('#spaceCatalogue').hidden) document.querySelector('#toThird').click()
})
view.resize()
reset()
setupCatalogue()
const saved = collection.launch(1)
if (saved) {
  launch={x:saved.x,y:saved.y,dx:saved.vx*velocityScale,dy:saved.vy*velocityScale}
  redraw()
} else if (collection.returning) {
  launch={x:-2,y:0,dx:.6,dy:1.4}
  redraw()
}
if (openTransfer) openTransfer()
else if (level === '1-end') {
  const { x, y, vx, vy } = seedLevel1()
  launch = { x, y, dx: vx*velocityScale, dy: vy*velocityScale }
  view.startTrail(false)
  launchStar()
  remaining = 30 // Draw a few turns on the first frame.
  announced = true
  hint.textContent = 'All three paths found! Choose Level 2 to see what changes.'
} else if (level === '2-end' || level === '3-end') await enterSpace(true,level)
else if (level === '3') showMission('third', {onContinue:()=>enterSpace(true,level)})
else if (level === '2') showMission('disc', {onContinue:()=>enterSpace(true)})
else if (collection.level===2 && !collection.launch(2)) await enterSpace(true)
else if (collection.level>1) await enterSpace(true,'resume')
else if (!collection.returning || collection.warning) showMission('arrival',{onContinue:()=>teach('velocity')})

document.querySelector('#sphereBrief').onclick = () => {
  if (!drag) showMission('sphere', { review: true })
}
if (!developer.hidden) {
  const skip=document.querySelector('#skipLevel1')
  skip.hidden=false
  skip.onclick=()=>{
    if (drag || lesson) return
    announced=true
    continueLevel()
  }
}
document.querySelector('#continue').onclick = continueLevel
function continueLevel() {
  if (drag) return
  if (resumeSpace) return enterSpace(false)
  if (collection.launch(2)) {
    collection.visit(2)
    return enterSpace(true,'resume')
  }
  showMission('disc', { onContinue: () => enterSpace(false) })
}
