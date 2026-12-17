// The native modal makes everything outside it inert, including the canvases.
const stages = {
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
    context: 'Until now, our flattened galaxy has looked circular from above. Some galaxies are elongated in one direction, with three different principal axes. What happens to stellar orbits when we break this symmetry?',
    mission: 'Discover three orbital patterns in a triaxial galaxy. Can stars now circulate around a different axis?',
    action: 'Explore the triaxial galaxy'
  },
  complete: {
    label: 'All three galaxies explored',
    title: 'You’ve explored the hidden structure of galaxies!',
    context: 'You discovered how changing a star’s starting position and velocity changes its orbit, and how the shape of a galaxy changes the kinds of motion that are possible.',
    mission: 'Together, billions of stars following different orbital paths help build the galaxies we see in the Universe.',
    action: 'Keep experimenting'
  }
}

export function missionOpen() {
  return document.querySelector('#mission').open || document.querySelector('#studio')?.open
}

export function showMission(stage, { review = false, onContinue } = {}) {
  const panel = document.querySelector('#mission')
  if (panel.open) return
  const info = stages[stage]
  document.querySelector('#missionLabel').textContent = info.label
  document.querySelector('#missionTitle').textContent = info.title
  document.querySelector('#missionContext').textContent = info.context
  document.querySelector('#missionGoal').textContent = info.mission
  const action = document.querySelector('#missionAction')
  action.textContent = review ? 'Return to exploring' : info.action
  function close() {
    panel.close()
    return onContinue?.()
  }
  action.onclick = close
  panel.oncancel = event => {
    event.preventDefault()
    close()
  }
  document.querySelector('#missionHeading').hidden = stage === 'complete'
  document.querySelector('#shapes').hidden = stage !== 'complete'
  panel.showModal()
}
