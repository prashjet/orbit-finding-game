import { collection } from './collection.js'
import { player, representatives } from './showcase.js'

// The native modal makes everything outside it inert, including the canvases.
const stages = {
  arrival: {
    title: 'The Orbit Finding Game',
    context: 'How does the shape of a galaxy influence the motion of its stars?',
    mission: 'Change where a star starts, its direction and its speed. Discover three paths in each galaxy and see your own orbits come to life in Orbit Studio.',
    action: 'Start exploring'
  },
  sphere: {
    label: 'Level 1 · Spherical Galaxy',
    title: 'How do stars move around a galaxy?',
    context: 'Galaxies contain billions of stars, each following its own orbit. Where a star starts, how fast it moves and which way it heads can all change its path.',
    mission: 'Discover three different kinds of stellar orbit. Experiment with the star’s starting position and velocity to match the paths on the cards.',
    action: 'Start exploring'
  },
  disc: {
    label: 'Level 2 · Flattened Galaxy',
    title: 'What if the galaxy changes shape?',
    context: 'Many galaxies, including our Milky Way, have a flattened disc. Does the shape of a galaxy change the kinds of orbits its stars can follow?',
    mission: 'Launch your star out of the galactic plane and discover three different orbital patterns.',
    action: 'Explore the Flattened Galaxy'
  },
  third: {
    label: 'Level 3 · Triaxial Galaxy',
    title: 'What if the galaxy has three different axes?',
    context: 'Until now, our flattened galaxy has looked circular from above. Some galaxies have a different length, width and height. What happens to stellar orbits when we break this symmetry?',
    mission: 'Discover three orbital patterns in a triaxial galaxy. Can stars now circulate around a different axis?',
    action: 'Explore the triaxial galaxy'
  },
  complete: {
    label: 'Mission complete',
    title: 'You’ve explored three galaxies!',
    context: 'Changing a star’s launch changes its path. Changing the galaxy’s shape makes new kinds of paths possible.',
    mission: 'Together, billions of stars following different orbital paths help build the galaxies we see in the Universe.',
    action: 'Enter Orbit Studio'
  }
}

export function missionOpen() {
  return document.querySelector('#mission').open || document.querySelector('#studio')?.open
}

export function showMission(stage, { review = false, onContinue } = {}) {
  const panel = document.querySelector('#mission')
  if (panel.open) return
  const overview=stage==='arrival' || stage==='complete'
  const info = stages[stage]
  panel.className = overview ? 'overview '+stage : ''
  const motion=document.querySelector('#showMotion')
  const extra=document.querySelector('#keepExploring')
  let animation
  if (extra) {
    extra.hidden=stage!=='complete'
    extra.textContent='Keep experimenting'
    extra.onclick=()=>close(false)
  }
  document.querySelector('#missionLabel').textContent = info.label ?? ''
  document.querySelector('#missionTitle').textContent = info.title
  document.querySelector('#missionContext').textContent = info.context
  document.querySelector('#missionGoal').textContent = info.mission
  const action = document.querySelector('#missionAction')
  action.textContent = review ? 'Return to exploring' : info.action
  function close(proceed=true) {
    animation?.stop()
    panel.close()
    if (!proceed) return
    if (stage==='complete') document.querySelector('#spaceTitle .studioLink')?.click()
    return onContinue?.()
  }
  action.onclick = () => close()
  panel.oncancel = event => {
    event.preventDefault()
    close(stage!=='complete')
  }
  document.querySelector('#missionHeading').hidden = overview
  document.querySelector('#shapes').hidden = !overview
  panel.showModal()
  if (overview && motion) {
    animation=player(motion)
    document.querySelectorAll('#shapes canvas').forEach((canvas,i)=>{
      const level=i+1
      const saved=collection.entries.filter(record=>record.level===level)
      // Direct practice links can skip entire levels.
      const records=stage==='complete' && saved.length===3 ? saved : representatives(level)
      animation.add(canvas,records)
    })
  }
}
