// Archived UI. Kept executable for the catalogue tests.
import { parents } from '../src/resonance.js'
import { analyseSpatial } from '../src/spatial-classification.js'
import { bonuses } from '../src/spatial-catalogue.js'

// Optional cards have a separate count and never change core progress.
export function createBonusCatalogue(message, state, previews) {
  const panel = document.querySelector('#bonus')
  const cards = document.querySelector('#bonusCards')
  const progress = document.querySelector('#bonusProgress')
  const buttons = {}
  const found = new Set()
  panel.hidden = false
  let suggested = false

  function clearHint() {
    state.hint = null
    for (const card of Object.values(buttons)) card.classList.remove('active')
  }

  for (const [type,target] of Object.entries(bonuses)) {
    const card = document.createElement('button')
    card.innerHTML = '<canvas width="180" height="180" aria-hidden="true"></canvas><strong>?</strong><small>Undiscovered</small><em>Show hint</em>'
    card.setAttribute('aria-label','Show visual hint for optional path '+(cards.children.length+1))
    const sample = analyseSpatial(parents[type])
    previews.set(card.querySelector('canvas'), sample.points, false)
    buttons[type] = card
    cards.append(card)
    card.onclick = () => {
      const level = state.hint?.type === type ? state.hint.level+1 : 1
      clearHint()
      for (const [key,button] of Object.entries(buttons)) {
        if (!found.has(key)) button.querySelector('em').textContent = 'Show hint'
      }
      if (found.has(type)) {
        message(target.name+' · '+target.explanation)
        return
      }
      if (!state.restricted && !suggested) {
        suggested = true
        message('Try restricting motion to a vertical plane first, or select the card again to see the hint without it.')
        return
      }
      if (level>3) {
        message('Hints hidden. Select a card to try again.')
        return
      }
      state.hint = {type,level}
      card.classList.add('active')
      card.querySelector('em').textContent = level===3 ? 'Hide hints' : 'Next hint'
      const instructions = [
        'Move the starting ring into the pink patch in the edge-on view. The ring turns green inside.',
        'Keep the ring in the pink patch and aim inside the blue fan.',
        'Try placing the arrowhead inside the green patch. Small adjustments can change the pattern.'
      ]
      message(instructions[level-1])
    }
  }

  return result => {
    const {type} = result
    if (!bonuses[type] || found.has(type)) return
    const card = buttons[type]
    found.add(type)
    if (state.hint?.type === type) clearHint()
    previews.set(card.querySelector('canvas'), result.points, true)
    card.classList.add('found')
    card.removeAttribute('aria-label')
    card.querySelector('strong').textContent = bonuses[type].name
    card.querySelector('small').textContent = '✓ Discovered'
    card.querySelector('em').textContent = 'Explain orbit'
    progress.textContent = found.size===2 ? '★ Both optional orbits found!' : '1 of 2 orbits discovered'
    if (found.size===2) {
      document.querySelector('#bonusGoal').textContent =
        'You found orbital resonance. Horizontal and vertical motions stay in sync, creating distinctive repeating patterns.'
    }
    message(bonuses[type].name+' discovered! '+bonuses[type].explanation)
  }
}
