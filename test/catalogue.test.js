import test from 'node:test'
import assert from 'node:assert/strict'

// Stand in for the browser so the real card click and discovery handlers run.
function makeCard() {
  const noop = () => {}
  const context = {
    clearRect: noop, save: noop, translate: noop, fillRect: noop, beginPath: noop,
    lineTo: noop, stroke: noop, arc: noop, fill: noop, restore: noop,
    createRadialGradient: () => ({ addColorStop: noop })
  }
  const parts = { canvas: { getContext: () => context }, strong: {}, small: {}, em: {} }
  return {
    classList: Object.assign(new Set(), {remove: Set.prototype.delete}),
    querySelector: key => parts[key],
    setAttribute(key, value) { this[key] = value },
    removeAttribute(key) { delete this[key] }
  }
}

test('hints are immediately available and only a discovery reveals a name', async t => {
  const cards = []
  const hint = {}
  const progress = {}
  const elements = { '#sphereGoal': {}, '#continue': {hidden:true}, aside: {classList:new Set()}, '#cards': { append: card => cards.push(card) }, '#hint': hint, '#progress': progress }
  globalThis.document = { createElement: makeCard, querySelector: key => elements[key] }
  t.after(() => { delete globalThis.document })
  const { setupCatalogue, discover } = await import('../src/catalogue.js')
  setupCatalogue()
  assert.equal(cards.length, 3)
  const names = /circular|radial|rosette|escape/i
  for (const card of cards) {
    assert.match(card.innerHTML, /<strong>\?<\/strong>/)
    assert.doesNotMatch(card.innerHTML + card['aria-label'], names)
    card.onclick()
    assert.match(hint.textContent, /^Hint · .+/)
    assert.doesNotMatch(hint.textContent, names)
  }
  discover('escape',{x:2,y:0,vx:3,vy:0})
  assert.ok(cards.every(c=>!c.classList.has('found')))
  discover('radial', { x: 2, y: 0, vx: 0, vy: 0 })
  const revealed = cards.filter(card => card.classList.has('found'))
  assert.equal(revealed.length, 1)
  assert.equal(revealed[0].querySelector('strong').textContent, 'Radial orbit')
  assert.equal(progress.textContent, '1 of 3 orbits discovered')
  assert.match(hint.textContent, /^Radial orbit discovered! .+/)
  assert.equal(revealed[0].querySelector('em').textContent,'Explain orbit')
  revealed[0].onclick()
  assert.match(hint.textContent, /^Radial orbit · .+/)
  for(const type of ['rosette','circular']) {
    assert.ok(elements['#continue'].hidden)
    discover(type,{ x:2, y:0, vx:0, vy:.5 })
  }
  assert.equal(elements['#continue'].hidden,false)
  assert.match(elements['#sphereGoal'].textContent,/same galaxy/)
})

test('Level 2 hints progress independently and first successful paths persist', async t => {
  const cards = []
  const progress = { parentElement: { classList:new Set() } }
  const elements = {
    '#spaceCards': { children:cards, append:card=>cards.push(card) },
    '#spaceProgress': progress
  }
  globalThis.document = { createElement:makeCard, querySelector:key=>elements[key] }
  t.after(() => { delete globalThis.document })
  const {createSpatialCatalogue, targetStar, targets} = await import('../src/spatial-catalogue.js')
  const {analyseSpatial} = await import('../src/spatial-classification.js')
  let text
  let unlocks=0
  const previews = new Map()
  const discover = createSpatialCatalogue(message => { text=message },()=>unlocks++,previews)
  assert.equal(cards.length,3)
  for (const card of cards) {
    assert.match(card.innerHTML, /<strong>\?<\/strong>/)
    for (let i=1;i<=3;i++) {
      card.onclick()
      assert.ok(text.startsWith('Hint '+i))
      assert.doesNotMatch(text,/equatorial|tube orbit|meridional (box|loop)/i)
    }
  }
  discover(analyseSpatial(targetStar('equatorial')))
  assert.match(text,/vertical speed/)
  assert.ok(cards.every(card=>!card.classList.has('found')))
  for (const type of ['loop','tube','box']) {
    assert.equal(unlocks,0)
    discover(analyseSpatial(targetStar(type)),targetStar(type))
    assert.ok(text.includes(targets[type].name))
    const card = cards.find(c=>c.querySelector('strong').textContent===targets[type].name)
    assert.equal(card.querySelector('em').textContent,'Explain orbit')
    const saved = previews.get(card.querySelector('canvas'))
    assert.ok(saved.length>0)
    discover(analyseSpatial(targetStar(type)),targetStar(type))
    assert.equal(previews.get(card.querySelector('canvas')),saved)
    card.onclick()
    assert.ok(text.includes(targets[type].explanation))
  }
  assert.equal(unlocks,1)
  assert.match(progress.textContent,/All 3/)
})

test('optional hints leave launch intact and bonus progress is separate', async t=>{
  const cards=[]
  const elements={'#bonusGoal':{},'#bonus':{hidden:true},'#bonusCards':{children:cards,append:c=>cards.push(c)},'#bonusProgress':{}}
  globalThis.document={createElement:makeCard,querySelector:key=>elements[key]}
  t.after(()=>{delete globalThis.document})
  const {createBonusCatalogue}=await import('../exploration/bonus-catalogue.js')
  const {bonuses}=await import('../src/spatial-catalogue.js')
  const {analyseSpatial}=await import('../src/spatial-classification.js')
  const {parents}=await import('../src/resonance.js')
  const initial=Object.freeze({...parents.fish})
  const state={initial,restricted:false}
  let text
  const discover=createBonusCatalogue(m=>{text=m},state,new Map())
  assert.equal(cards.length,2)
  assert.equal(elements['#bonus'].hidden,false)
  cards[0].onclick()
  assert.match(text,/vertical plane/)
  assert.equal(state.hint,null)
  for(const [i,type] of Object.keys(bonuses).entries()){
    const card=cards[i]
    assert.doesNotMatch(card.innerHTML+card['aria-label'],/banana|fish/i)
    for(let level=1;level<=3;level++){
      card.onclick()
      assert.deepEqual(state.hint,{type,level})
      assert.equal(state.initial,initial)
    }
    discover({...analyseSpatial(parents[type]),type})
    assert.equal(state.hint,null)
    assert.equal(card.querySelector('em').textContent,'Explain orbit')
    assert.ok(text.includes(bonuses[type].explanation))
    state.restricted=true
  }
  assert.match(elements['#bonusProgress'].textContent,/Both/)
  assert.match(elements['#bonusGoal'].textContent,/orbital resonance/)
})
