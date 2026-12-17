import { collection, trajectory, orbitRecord } from './collection.js'
import { offerReplacement } from './favourite.js'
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

let hint, progress
const cards = new Map()
const demo = new Set()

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
  cards.clear()
  demo.clear()
  hint = document.querySelector('#hint')
  progress = document.querySelector('#progress')
  for (const [type, example] of Object.entries(examples)) {
    const card = document.createElement('button')
    card.innerHTML = `<canvas width="180" height="180" aria-hidden="true"></canvas>
      <strong>?</strong><small>Undiscovered</small><em>Show hint</em>`
    card.setAttribute('aria-label', 'Show hint for undiscovered path ' + (cards.size + 1))
    illustrate(card.querySelector('canvas'), example.star, example.duration, false)
    card.onclick = () => {
      hint.textContent = collection.get(1,type) || demo.has(type)
        ? name(type) + ' · ' + example.explanation
        : 'Hint · ' + example.hint
    }
    document.querySelector('#cards').append(card)
    cards.set(type, card)
  }
  for (const record of collection.entries) if (record.level===1) reveal(record)
}

export function seedLevel1() {
  for (const [type, example] of Object.entries(examples)) discover(type, example.star, true)
  return examples.rosette.star
}

export function discover(type, initial, demonstration=false) {
  const card = cards.get(type)
  if (!card) return
  if (demonstration) {
    demo.add(type)
    reveal(orbitRecord(1,type,initial))
    return
  }
  const {record,replace} = collection.offer(1,type,initial)
  if (record) {
    reveal(record)
    hint.textContent = name(type) + ' discovered! ' + examples[type].explanation
  } else {
    hint.textContent = name(type) + ' · Adjust the ring or arrow to try another orbit'
    if (replace) offerReplacement(card,replace,saved=>{
      paintSaved(saved)
      hint.textContent = name(type) + ' updated in Orbit Studio.'
    })
  }
}

function paintSaved(record) {
  const points=trajectory(record).map(p=>[p.x,p.y])
  paintThumbnail(cards.get(record.type).querySelector('canvas'),points,true)
}

function reveal(record) {
  const {type}=record
  const card=cards.get(type)
  const count=[...cards.keys()].filter(t=>demo.has(t) || collection.get(1,t)).length
  paintSaved(record)
  card.classList.add('found')
  card.removeAttribute('aria-label')
  card.querySelector('strong').textContent = name(type)
  card.querySelector('small').textContent = '✓ Discovered'
  card.querySelector('em').textContent = 'Explain orbit'
  progress.textContent = count + ' of 4 orbits discovered'
  if (count === cards.size) {
    progress.textContent = '★ All 4 orbits discovered!'
    document.querySelector('#sphereGoal').textContent =
      'You found very different paths in the same galaxy just by changing the star’s starting position and velocity.'
    document.querySelector('#continue').hidden = false
    document.querySelector('aside').scrollTop = 0
    document.querySelector('aside').classList.add('complete')
  }
}
