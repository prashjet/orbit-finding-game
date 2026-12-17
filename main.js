import * as field from './src/plummer.js'
import { step, energy } from './src/physics.js'
import * as view from './src/render.js'

const canvas = document.querySelector('canvas')
const clear = document.querySelector('button')
const hint = document.querySelector('#hint')
const instructions = hint.textContent
const dt = 0.01
const speed = 3  // simulation time units per real second
const velocityScale = 2.4  // world units of drag per unit speed

let star = null
let pointer = null
let aim = null
let frame
let lastTime
let remaining
let unbound

function reset() {
  cancelAnimationFrame(frame)
  pointer = null
  star = null
  aim = null
  view.clearTrail()
  view.draw(star, aim)
  clear.disabled = true
  hint.textContent = instructions
}

function updateAim(event) {
  const end = view.position(event)
  aim = { x: end.x-star.x, y: end.y-star.y }
  view.draw(star, aim)
}

canvas.addEventListener('pointerdown', event => {
  if (pointer !== null || event.button !== 0) return
  reset()
  pointer = event.pointerId
  canvas.setPointerCapture(pointer)
  star = view.position(event)
  clear.disabled = false
  hint.textContent = 'Longer drag gives more speed · Release to launch'
  updateAim(event)
})

canvas.addEventListener('pointermove', event => {
  if (event.pointerId === pointer) updateAim(event)
})

canvas.addEventListener('pointercancel', event => {
  if (event.pointerId === pointer) reset()
})

canvas.addEventListener('pointerup', event => {
  if (event.pointerId !== pointer) return
  updateAim(event)
  star.vx = aim.x/velocityScale
  star.vy = aim.y/velocityScale
  unbound = energy(star, field) >= 0
  pointer = null
  aim = null
  remaining = 0
  lastTime = performance.now()
  frame = requestAnimationFrame(animate)
})

function animate(now) {
  // Limit catch-up after a suspended tab, always taking whole fixed steps.
  remaining += Math.max(0, Math.min((now-lastTime)/1000, 0.1))*speed
  lastTime = now
  while (remaining >= dt) {
    const previous = { x: star.x, y: star.y }
    step(star, dt, field)
    view.trace(previous, star)
    remaining -= dt
  }
  view.draw(star, aim)
  const outside = view.outside(star)
  const outward = star.x*star.vx + star.y*star.vy > 0
  if (outside && outward && unbound) {
    hint.textContent = 'Star escaped · Drag to launch another'
    return
  }
  const message = outside ? 'Star out of view · Drag to relaunch' : 'Drag again to launch a new star'
  if (hint.textContent !== message) hint.textContent = message
  frame = requestAnimationFrame(animate)
}

clear.addEventListener('click', reset)
window.addEventListener('resize', () => {
  view.resize()
  view.draw(star, aim)
})
view.resize()
reset()
