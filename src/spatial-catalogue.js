import { collection, trajectory, orbitRecord } from './collection.js'
import { offerReplacement } from './favourite.js'
import { preview3, targets3 } from './level3.js'
import { analyseSpatial } from './spatial-classification.js'

export const targets = {
  equatorial: {
    name: 'Equatorial orbit',
    launch: { x: 1.6, vy: .49 }
  },
  tube: {
    name: 'Tube orbit',
    launch: { x: 1.55, vy: .54, vz: .35 },
    hints: [
      'Compare the hole in the middle with the height of the path.',
      'First get the star travelling around the centre in the face-on view.',
      'Keep that sideways speed and add an upward push in the edge-on view.'
    ],
    explanation: 'The star keeps going around the short axis as gravity pulls it up and down through the disc.'
  },
  box: {
    name: 'Meridional box orbit',
    launch: { x: -.22999739, vx: -.18111567, vz: .46508988 },
    hints: [
      'Can you make the face-on path look like a straight line through the centre?',
      'Try a vertical plane through the centre. Click on the horizontal centreline in the face-on view without dragging.',
      'Now start a little to one side in the edge-on view. Give the star a short diagonal push so it passes near the centre.'
    ],
    explanation: 'The star swings back and forth in a nearly vertical plane through the centre, changing direction and filling a broad patch.'
  },
  loop: {
    name: 'Meridional loop orbit',
    launch: { x: .730420775, vz: .845606465 },
    hints: [
      'Look for a path that surrounds the centre when seen from the side.',
      'Keep the motion in a vertical plane through the centre. Click on the horizontal centreline in the face-on view without dragging.',
      'In the edge-on view, start just beside the centre and aim straight up. Adjust the speed until the path keeps a hole in the middle.'
    ],
    explanation: 'The star keeps circling the centre in one direction within a nearly vertical plane. Seen face-on, its path looks almost like a line.'
  }
}

export const bonuses = {
  banana: {
    name: 'Banana orbit',
    explanation: 'The star oscillates vertically twice for every complete horizontal oscillation. These motions stay synchronised, producing a banana-shaped pattern.'
  },
  fish: {
    name: 'Fish orbit',
    explanation: 'The star completes three vertical oscillations for every two horizontal oscillations. This repeating rhythm produces a fish-shaped pattern.'
  }
}

// The equatorial example remains available for diagnostics and physics tests.
export const { equatorial, ...coreTargets } = targets

export function targetStar(type) {
  return { x:0, y:0, z:0, vx:0, vy:0, vz:0, ...targets[type].launch }
}

export function targetPoints(type,third) {
  return third ? preview3(targets3[type].launch) : analyseSpatial(targetStar(type)).points
}

export function createSpatialCatalogue(message, onComplete, previews, third=false) {
  const families = third ? targets3 : coreTargets
  const total = Object.keys(families).length
  const cards = document.querySelector(third ? '#thirdCards' : '#spaceCards')
  const progress = document.querySelector(third ? '#thirdProgress' : '#spaceProgress')
  const level = third ? 3 : 2
  const demo = new Set()
  const buttons = {}
  let count=0
  for (const [type,target] of Object.entries(families)) {
    const card = document.createElement('button')
    card.innerHTML = '<canvas width="180" height="180" aria-hidden="true"></canvas><strong>?</strong><small>Undiscovered</small><em>Show hint</em>'
    card.setAttribute('aria-label','Show hint for undiscovered path '+(cards.children.length+1))
    const points = targetPoints(type,third)
    previews.set(card.querySelector('canvas'), points, false, third, target.axis)
    let hint = 0
    card.onclick = () => {
      if (demo.has(type) || collection.get(level,type)) {
        message(target.name+' · '+target.explanation)
        return
      }
      if (third) {
        message('Hint · '+target.hint,target.axis)
        return
      }
      message('Hint '+(hint+1)+' of '+target.hints.length+' · '+target.hints[hint])
      hint = (hint+1)%target.hints.length
      card.querySelector('em').textContent = hint ? 'Next hint' : 'Review hints'
    }
    cards.append(card)
    buttons[type] = card
  }

  for (const record of collection.entries) {
    if (record.level===level) reveal(record,true)
  }

  return (result,initial,demonstration=false) => {
    const type = result.type
    if (!third && type === 'equatorial') {
      message('Your star stays close to the galactic plane. In the edge-on view, drag the cyan tip up or down to give it more vertical speed.')
      return
    }
    if (!buttons[type]) return
    if (demonstration) {
      demo.add(type)
      reveal(orbitRecord(level,type,initial),true)
      return
    }
    const {record,replace}=collection.offer(level,type,initial)
    if (record) {
      const target=families[type]
      message(target.name+' discovered! '+target.explanation)
      if (demo.delete(type)) paint(record)
      else reveal(record,false)
    } else if (replace) {
      offerReplacement(buttons[type],replace,saved=>{
        paint(saved)
        message(families[type].name+' updated in Orbit Studio.' + (collection.compositions(saved.level).some(m=>m.includes(saved)) ? ' Your compositions now use this orbit too.' : ''))
      })
    }
  }

  function paint(record) {
    previews.set(buttons[record.type].querySelector('canvas'),trajectory(record),true,third)
  }

  function reveal(record,restoring) {
    const {type}=record
    const card=buttons[type]
    const target=families[type]
    // During restore some later cards may still be waiting to be painted.
    paint(record)
    card.classList.add('found')
    card.removeAttribute('aria-label')
    card.querySelector('strong').textContent = target.name
    card.querySelector('small').textContent = '✓ Discovered'
    card.querySelector('em').textContent = 'Explain orbit'
    count++
    progress.textContent = count+' of '+total+' orbits discovered'
    if (count === total) {
      progress.textContent = '★ All '+total+' orbits discovered!'
      progress.parentElement.classList.add('complete')
      if (!third || !restoring) onComplete()
    }
  }
}
