import { paintThumbnail } from './thumbnail.js'
import { step } from './physics.js'
import * as plummer from './plummer.js'

const examples = {
  circular: {
    star: { x: 1, y: 0, vx: 0, vy: 2**(-0.75) },
    duration: 10.57,
    hint: 'Watch the distance to the centre. How does it change as you vary the speed of a sideways launch?',
    explanation: 'Sideways motion and inward gravity keep the star at nearly the same distance from the centre.'
  },
  radial: {
    star: { x: -1.6, y: -1.2, vx: 0, vy: 0 },
    duration: 9,
    hint: 'What happens to the path as you give the star less sideways motion?',
    explanation: 'With little or no sideways motion, gravity pulls the star through or close to the centre and back again.'
  },
  rosette: {
    star: { x: 2, y: 0, vx: 0, vy: 0.215 },
    duration: 45.25,
    hint: 'Try changing the angle of a sideways launch. Watch where the star turns back each time.',
    explanation: 'The star swings in and out. In this extended galaxy, the direction of closest approach shifts, tracing petals over time.'
  },
  escape: {
    star: { x: -2.5, y: -1, vx: 0.95, vy: 0 },
    duration: 6,
    hint: 'Compare two launches from the same spot. How does a longer arrow affect how far the star travels?',
    explanation: 'The star has enough speed to travel away forever, even as gravity slows it down on the way out.'
  }
}

const hint = document.querySelector('#hint')
const progress = document.querySelector('#progress')
const cards = new Map()
const found = new Set()

// Reintegrate a copy so a thumbnail can show more than the first few seconds.
function illustrate(canvas, initial, duration, discovered) {
  const star = { ...initial }
  const points = []
  for (let i = 0; i <= duration/0.01; i++) {
    points.push([star.x, star.y])
    step(star, 0.01, plummer)
  }
  paintThumbnail(canvas, points, discovered)
}

function name(type) {
  return type[0].toUpperCase() + type.slice(1) + ' orbit'
}

export function setupCatalogue() {
  for (const [type, example] of Object.entries(examples)) {
    const card = document.createElement('button')
    card.innerHTML = `<canvas width="180" height="180" aria-hidden="true"></canvas>
      <strong>?</strong><small>Undiscovered</small><em>Show hint</em>`
    card.setAttribute('aria-label', 'Show hint for undiscovered path ' + (cards.size + 1))
    illustrate(card.querySelector('canvas'), example.star, example.duration, false)
    card.onclick = () => {
      hint.textContent = found.has(type)
        ? name(type) + ' · ' + example.explanation
        : 'Hint · ' + example.hint
    }
    document.querySelector('#cards').append(card)
    cards.set(type, card)
  }
}

export function seedLevel1() {
  for (const [type, example] of Object.entries(examples)) discover(type, example.star)
  return examples.rosette.star
}

export function discover(type, initial) {
  if (!cards.has(type)) return
  if (found.has(type)) {
    hint.textContent = name(type) + ' · Adjust the ring or arrow to try another orbit'
    return
  }
  found.add(type)
  const card = cards.get(type)
  const example = examples[type]
  const radius = Math.hypot(initial.x, initial.y)
  // Use roughly one local circular period, or several for a rosette.
  const period = 2*Math.PI*(1 + radius**2)**0.75
  const duration = type === 'escape' ? 6 : Math.min(150, type === 'rosette' ? Math.max(45, 3*period) : period)
  illustrate(card.querySelector('canvas'), initial, duration, true)
  card.classList.add('found')
  card.removeAttribute('aria-label')
  card.querySelector('strong').textContent = name(type)
  card.querySelector('small').textContent = '✓ Discovered'
  card.querySelector('em').textContent = 'Explain orbit'
  progress.textContent = found.size + ' of 4 orbits discovered'
  hint.textContent = name(type) + ' discovered! ' + example.explanation
  if (found.size === cards.size) {
    progress.textContent = '★ All 4 orbits discovered!'
    document.querySelector('#sphereGoal').textContent =
      'You found very different paths in the same galaxy just by changing the star’s starting position and velocity.'
    document.querySelector('#continue').hidden = false
    document.querySelector('aside').scrollTop = 0
    document.querySelector('aside').classList.add('complete')
  }
}
