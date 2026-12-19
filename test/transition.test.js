import test from 'node:test'
import assert from 'node:assert/strict'

// Run the actual event handlers and animation clock without a browser.
// Record only star positions, handle positions and pointer captures.
function canvas(width = 500, height = 240) {
  const handles = []
  const context = {
    createRadialGradient: () => ({ addColorStop() {} }),
    drawImage(image, x, y, w, h) {
      if (w === 36 || w === 56) this.star = [x+w/2, y+h/2]
    },
    ellipse(x,y,rx,ry) { this.aspect = ry/rx },
    arc(x, y, r) {
      if (r === 4 || r === 11) handles.push([x, y])
    }
  }
  const brush = new Proxy(context, { get: (obj, key) => obj[key] ?? (() => {}) })
  return {
    classList:element().classList, clientWidth: width, clientHeight: height, handles, context, style: {},
    addEventListener(name,fn){ this['on'+name]=fn },
    getContext: () => brush,
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    setPointerCapture() { this.captured = true },
    setAttribute() {}
  }
}

function element() {
  const classes = new Set()
  return {
    hidden: true, setAttribute(){},
    classList: {
      add: (...keys) => keys.forEach(key => classes.add(key)),
      remove: key => classes.delete(key),
      toggle: (key,on) => on ? classes.add(key) : classes.delete(key),
      contains: key => classes.has(key)
    }
  }
}

test('end of Level 1 checkpoint opens with a live orbit', t => runTransition(t,'sphere'))
test('end of Level 2 checkpoint leads into the full comparison', t => runTransition(t,'end'))
test('ending replay shows all three discoveries and returns to a live scene', t => runTransition(t,'ending'))
test('direct Level 3 link runs the reduced motion comparison and opens all three editors', t => runTransition(t,3))
test('direct Level 2 link opens the flattened galaxy', t => runTransition(t,true))
test('one continuous reveal, then camera exploration before editing', t => runTransition(t,false))

test('developer skips advance without adding discoveries', t => runTransition(t,'skip'))

async function runTransition(t,direct) {
  const scene = canvas(1100, 800), face = canvas(), edge = canvas()
  const space = element(), intro = element(), next = element()
  const cards = []
  const catalogue = element()
  const diagnostics = element()
  const nodes = {
    '#skipLevel1':element(), '#skipLevel2':element(), '#skipLevel3':element(),
    '#clear':{addEventListener(){}}, '#developer':element(), '#hint':{textContent:''},
    '#sphereGoal':element(), '#cards':{append(){}},  '#progress':{}, '#sphereBrief':element(), '#continue':element(),
    '#shapes':element(),'#missionHeading':element(),
    '#thirdCards':{children:[],append(card){this.children.push(card)}},
    '#thirdCatalogue':element(), '#thirdProgress':{parentElement:element()},
    '#backSphere':element(), '#backDisc':element(), '#thirdBrief':element(),
    '#toThird':element(), '#endPanel':element(), '#end':canvas(),
    '#discBrief':element(), '#discGoal':element(),
    '#mission':{open:false, showModal(){this.open=true}, close(){this.open=false}},
    '#missionLabel':{}, '#missionTitle':{}, '#missionContext':{}, '#missionGoal':{},
    '#missionAction':{},
    '#spaceCatalogue': catalogue, '#spaceProgress': { parentElement: catalogue },
    '#spaceCards': { children: cards, append: card => cards.push(card) },
    '#spaceDiagnostics': diagnostics,
    '#space': space, '#scene': scene, '#face': face, '#edge': edge,
    '#intro': intro, '#nextStage': next, '#guide': element(), '#resetView': element(),
    '#model': element(), '#coach':{style:{}}, '#sky': canvas(800,800), main: element(), aside: element()
  }
  let frame
  const globals = {
    location:{search:direct==='skip'?'?level=1&dev':direct==='ending'?'?level=3-end':direct==='sphere'?'?level=1-end':direct==='end'?'?level=2-end':direct===3?'?level=3':direct?'?level=2':''}, ResizeObserver:class {observe(){} disconnect(){}},
    cancelAnimationFrame(){},
    window: { location: { search: "?dev" }, addEventListener() {} }, devicePixelRatio: 1,
    document: { querySelector: key => nodes[key], createElement(tag) {
      if (tag === 'canvas') return canvas()
      const parts = { canvas: canvas(), small: {}, strong: {}, em: {} }
      return { ...element(), setAttribute() {}, removeAttribute() {}, querySelector: key => parts[key] }
    } },
    IntersectionObserver: class { observe(){} },
    matchMedia: () => ({ matches: direct===3 }),
    requestAnimationFrame: callback => { frame = callback }
  }
  Object.assign(globalThis, globals)
  t.after(() => { for (const key of Object.keys(globals)) delete globalThis[key] })

  const panel=nodes['#mission']
  const action=nodes['#missionAction']
  if (direct==='ending') {
    await import('../main.js?ending')
    assert.ok(panel.open && !nodes['#shapes'].hidden)
    assert.equal(action.textContent,'Enter Orbit Studio')
    assert.match(nodes['#thirdProgress'].textContent,/All 3/)
    panel.oncancel({preventDefault(){}})
    frame(performance.now()+50)
    assert.ok(!panel.open && scene.context.star)
    assert.ok(!space.classList.contains('pullback'))
    return
  }
  if (direct==='sphere') {
    await import('../main.js?sphere')
    frame(performance.now()+50)
    assert.ok(!panel.open && !nodes['#continue'].hidden)
    assert.match(nodes['#progress'].textContent,/All 3/)
    assert.ok(nodes['#sky'].context.star)
    nodes['#continue'].onclick()
    assert.equal(action.textContent,'Explore the Flattened Galaxy')
    return
  }
  if (direct==='end') {
    await import('../main.js?checkpoint')
    assert.ok(!panel.open && !nodes['#toThird'].hidden)
    assert.equal(cards.length,3)
    assert.ok(cards.every(c=>c.classList.contains('found')))
    nodes['#toThird'].onclick()
    assert.equal(action.textContent,'Explore the triaxial galaxy')
    action.onclick()
    const start=performance.now()
    for(let i=1;i<=235;i++) {
      frame(start+i*100)
      if(i===35) assert.match(intro.textContent,/flattened like a disc/)
      if(i===65) assert.match(intro.textContent,/viewed from above/i)
      if(i===85) {
        assert.match(intro.textContent,/squeeze/)
        assert.ok(space.classList.contains('match-face'))
        assert.ok(!nodes['#endPanel'].hidden)
        assert.equal(nodes['#end'].handles.length,0)
      }
      if(i===170) assert.ok(space.classList.contains('match-edge'))
      if(i===200) assert.ok(space.classList.contains('match-end'))
      if(i===130) assert.match(intro.textContent,/Same starting velocity/)
    }
    assert.ok(!nodes['#thirdCatalogue'].hidden)
    assert.ok(!space.classList.contains('match-end'))
    return
  }
  if (direct===3) {
    await import('../main.js?direct3')
    assert.equal(action.textContent,'Explore the triaxial galaxy')
    await action.onclick()
    const start=performance.now()
    for(let i=1;i<=180;i++) frame(start+i*100)
    assert.equal(nodes['#model'].textContent,'Triaxial Galaxy')
    assert.ok(!nodes['#endPanel'].hidden && !nodes['#thirdCatalogue'].hidden)
    assert.ok(nodes['#thirdCards'].children.every(c=>!c.classList.contains('found')))
    assert.equal(nodes['#missionTitle'].textContent,'Your mission')
    action.onclick()
    delete scene.context.star
    for(let i=181;i<=250;i++) frame(start+i*100)
    assert.equal(scene.context.star,undefined)
    assert.match(diagnostics.textContent,/launch a star/)
    assert.equal(nodes['#skipLevel3'].hidden,false)
    nodes['#skipLevel3'].onclick()
    assert.equal(action.textContent,'Enter Orbit Studio')
    assert.ok(nodes['#thirdCards'].children.every(c=>!c.classList.contains('found')))
    assert.equal((await import('../src/collection.js')).collection.entries.length,0)
    return
  }
  if (direct===true) {
    await import('../main.js?direct')
    assert.equal(action.textContent,'Explore the Flattened Galaxy')
    await action.onclick()
    assert.ok(!space.hidden && !panel.open && !intro.hidden)
    assert.equal(nodes['#model'].textContent,'Flattened Galaxy')
    assert.match(intro.textContent,/Drag the main view/)
    return
  }
  const skipping=direct==='skip'
  await import(skipping ? '../main.js?skip' : '../main.js')
  assert.equal(nodes['#skipLevel1'].hidden,!skipping)
  action.onclick()
  assert.ok(!panel.open)
  const sky=nodes['#sky']
  sky.onpointerdown({button:0,pointerId:1,clientX:260,clientY:260})
  sky.onpointerup({pointerId:1,clientX:210,clientY:240})
  sky.onpointerdown({button:0,pointerId:1,clientX:200,clientY:400})
  sky.onpointerup({pointerId:1,clientX:200,clientY:360})
  const tutorialStart=performance.now()
  for(let i=1;i<=29;i++) frame(tutorialStart+i*100)
  assert.ok(!panel.open)
  assert.ok((await import('../src/render.js')).frozenPlane().path.length > 10)
  frame(tutorialStart+3100)
  assert.ok(panel.open)
  assert.equal(nodes['#missionTitle'].textContent,'Your mission')
  action.onclick()
  nodes[skipping ? '#skipLevel1' : '#continue'].onclick()
  assert.equal(action.textContent,'Explore the Flattened Galaxy')
  assert.ok(panel.open && space.hidden)
  assert.equal(nodes['#missionGoal'].hidden,true)
  assert.match(nodes['#missionTitle'].textContent,/changes shape/)
  await action.onclick()
  assert.ok(!panel.open && !space.hidden && nodes.main.inert)
  const beginning = performance.now()
  frame(beginning + 1800)
  assert.ok(space.classList.contains('ready'))
  assert.ok(!intro.hidden && next.hidden)
  assert.match(intro.textContent,/still a sphere/)
  frame(beginning + 3500)
  assert.ok(!space.classList.contains('match-edge'))
  frame(beginning + 6000)
  assert.ok(space.classList.contains('match-edge'))
  assert.match(intro.textContent,/edge-on/)
  const frozenStar = scene.context.star
  for (const view of [scene,face,edge]) assert.ok(Math.abs(view.context.aspect-1)<1e-10)
  frame(beginning + 8300)
  assert.ok(Math.abs(scene.context.aspect-edge.context.aspect)<1e-10)
  assert.ok(scene.context.aspect>.2 && scene.context.aspect<1)
  frame(beginning + 9900)
  assert.equal(face.context.aspect,1)
  assert.ok(Math.abs(edge.context.aspect-.2)<1e-10)
  assert.equal(scene.context.aspect,edge.context.aspect)
  assert.match(intro.textContent,/blue z-axis/)
  assert.deepEqual(scene.context.star, frozenStar)
  let start = beginning + 10500
  frame(start + 2600)
  assert.ok(!space.classList.contains('match-edge'))
  assert.match(intro.textContent,/same path/)
  assert.deepEqual(edge.context.star, [286, 120])
  assert.deepEqual(face.context.star, [286, 120])
  assert.ok(!intro.hidden && next.hidden)
  assert.equal(edge.handles.length + face.handles.length, 0)

  const event = (clientX, clientY) => ({ pointerId: 1, button: 0, clientX, clientY })
  function rotate(dx) {
    scene.onpointerdown(event(100, 100))
    scene.onpointermove(event(100+dx, 100))
    scene.onlostpointercapture()
  }
  edge.onpointerdown(event(286, 120))
  assert.ok(!edge.captured)
  rotate(3)
  assert.ok(next.hidden)
  const before = scene.context.star
  rotate(90)
  frame(start + 2600) // Same time isolates camera movement from integration.
  assert.notDeepEqual(scene.context.star, before)
  assert.deepEqual(edge.context.star, [286, 120])
  assert.deepEqual(face.context.star, [286, 120])
  assert.ok(intro.hidden && !next.hidden)

  next.onclick()
  frame(start + 2600)
  assert.ok(!intro.hidden && next.hidden)
  assert.ok(space.classList.contains('highlight'))
  assert.deepEqual(edge.handles.at(-1), [286, 120])
  assert.ok(Math.abs(face.handles.at(-1)[1] - (120-96*.576744655)) < 1e-8)
  delete scene.context.star
  rotate(80)
  frame(start + 2600)
  assert.equal(scene.context.star,undefined)
  assert.ok(catalogue.hidden)
  assert.equal(cards.length,0)
  edge.onpointerdown(event(286, 120))
  assert.ok(!panel.open)
  edge.onpointerup(event(286, 90))
  frame(start + 2650)
  assert.ok(edge.context.star[1] < 120)
  assert.ok(!panel.open && catalogue.hidden)
  assert.match(intro.textContent,/face-on/)
  for(let i=1;i<=40;i++) frame(start+2650+100*i)
  start+=4000
  assert.ok(!panel.open && catalogue.hidden)
  const [x,y]=face.handles.at(-1)
  face.onpointerdown(event(x,y))
  face.onpointerup(event(x,y+3))
  for(let i=1;i<=29;i++) frame(start+2650+100*i)
  assert.ok(!panel.open && catalogue.hidden)
  frame(start+5650)
  start+=3100
  frame(start+2650)
  assert.ok(panel.open)
  assert.equal(nodes['#missionTitle'].textContent,'Your mission')
  assert.equal(nodes['#missionContext'].hidden,true)
  action.onclick()
  delete edge.context.star
  frame(start+2650)
  assert.equal(edge.context.star,undefined)
  assert.ok(!space.classList.contains('highlight'))
  assert.ok(!catalogue.hidden)
  assert.equal(cards.length,3)
  assert.ok(!diagnostics.hidden)
  assert.equal(nodes['#model'].textContent,'Flattened Galaxy')
  assert.match(diagnostics.textContent,/launch a star/)
  assert.ok(cards.every(card => !card.classList.contains('found')))
  if (skipping) {
    assert.equal(nodes['#skipLevel2'].hidden,false)
    nodes['#skipLevel2'].onclick()
    assert.equal(action.textContent,'Explore the triaxial galaxy')
    assert.equal((await import('../src/collection.js')).collection.entries.length,0)
    return
  }
  // Relaunch before the first announcement. Restore zero vertical velocity.
  edge.onpointerdown(event(286,90))
  edge.onpointerup(event(286,120))
  for (let i=1;i<=29;i++) frame(start+2650+100*i)
  assert.ok(cards.every(card => !card.classList.contains('found')))
  for (let i=30;i<=60;i++) frame(start+2650+100*i)
  assert.ok(cards.every(card=>!card.classList.contains('found')))
  assert.match(intro.textContent,/vertical speed/)
  assert.ok(nodes['#toThird'].hidden)

  // A fast launch gives feedback even before the star leaves the frame.
  edge.onpointerdown(event(170,120))
  edge.onpointerup(event(10,120))
  assert.match(intro.textContent,/escaping/)
  edge.onpointerdown(event(10,120))
  edge.onpointerup(event(170,120))
  // Remove sideways motion directly in the face-on editor.
  face.onpointerdown(event(200,120))
  face.onpointerup(event(200,120))
  edge.onpointerdown(event(170,120))
  edge.onpointerup(event(200,90))
  frame(start+8700)
  assert.match(diagnostics.textContent,/Lz.*0\.0000/)
  assert.deepEqual(edge.handles.slice(-2),[[170,120],[200,90]])
  edge.onpointerdown(event(170,120))
  edge.onpointerup(event(190,130))
  frame(start+8700)
  assert.deepEqual(edge.handles.slice(-2),[[190,130],[220,100]])
  const beforeRotation=scene.context.star
  rotate(95)
  frame(start+8700)
  assert.notDeepEqual(scene.context.star,beforeRotation)
  edge.onpointerdown(event(220,100))
  edge.onpointerup(event(230,110))
  frame(start+8700)
  assert.deepEqual(edge.handles.slice(-2),[[190,130],[230,110]])
  assert.deepEqual(face.handles.slice(-2),[[190,120],[230,120]])
  face.onpointerdown(event(190,120))
  assert.ok(face.captured)

  face.onlostpointercapture(event(0,0))
  const {targetStar}=await import('../src/spatial-catalogue.js')
  let time=start+8700
  function watch(frames) {
    for(let i=0;i<frames;i++) frame(time+=100)
  }
  function launch(panel,x,vx,v) {
    const base=250+40*x
    panel.onpointerdown(event(base,120))
    panel.onpointerup(event(base+96*vx,120-96*v))
  }
  const tube=targetStar('tube')
  launch(face,tube.x,0,tube.vy)
  edge.onpointerdown(event(312,130))
  edge.onpointerup(event(312,120))
  edge.onpointerdown(event(312,110))
  edge.onpointerup(event(312,110-96*(tube.vz-10/96)))
  watch(90)
  assert.ok(cards[0].classList.contains('found'))
  launch(face,-2,0,0) // Clear vy while retaining the vertical velocity.
  for (const type of ['box','loop']) {
    assert.ok(nodes['#toThird'].hidden && !panel.open)
    const p=targetStar(type)
    launch(edge,-2,0,0) // Move away so closely spaced examples miss the previous handles.
    launch(edge,p.x,p.vx,p.vz)
    watch(90)
  }
  assert.ok(!panel.open && !nodes['#toThird'].hidden)
  nodes['#toThird'].onclick()
  assert.equal(action.textContent,'Explore the triaxial galaxy')
  action.onclick()
  watch(40)
  assert.ok(nodes['#endPanel'].hidden)
  assert.ok(!panel.open)
  watch(195)
  assert.ok(panel.open)
  assert.equal(nodes['#missionTitle'].textContent,'Your mission')
  action.onclick()
  assert.equal(nodes['#model'].textContent,'Triaxial Galaxy')
  assert.ok(!nodes['#endPanel'].hidden)
  const thirdCards=nodes['#thirdCards'].children
  assert.equal(thirdCards.length,3)
  thirdCards[1].onclick()
  assert.match(intro.textContent,/end-on/)
  const end=nodes['#end']
  assert.ok(end.classList.contains('hinted'))
  watch(1)
  thirdCards[0].onclick()
  assert.match(intro.textContent,/blue z-axis/)
  assert.ok(face.classList.contains('hinted') && !end.classList.contains('hinted'))
  thirdCards[0].onclick()
  assert.ok(!face.classList.contains('hinted'))
  thirdCards[1].onclick()
  thirdCards[2].onclick()
  assert.ok(!end.classList.contains('hinted'))
  end.onpointerdown(event(...end.handles.at(-1)))
  end.onpointerup(event(265,89))
  watch(1)
  assert.deepEqual(end.handles.at(-1),[265,89])
  assert.ok(Math.abs(face.handles.at(-1)[1]-105)<1e-8)
  assert.ok(Math.abs(edge.handles.at(-1)[1]-89)<1e-8)

  const {targets3}=await import('../src/level3.js')
  function tryThird(type) {
    // Complete the box challenge using clicks alone in both projections.
    const launchState=targets3[type].launch
    const p=type==='box' ? {...launchState,vx:0,vy:0,vz:0} : launchState
    // Empty locations avoid grabbing a previous handle.
    launch(end,-2,0,0)
    face.onpointerdown(event(158,120-40*p.y))
    face.onpointerup(event(158,120-40*p.y-96*p.vy))
    edge.onpointerdown(event(250+40*p.x,120-40*p.z))
    edge.onpointerup(event(250+40*p.x+96*p.vx,120-40*p.z-96*p.vz))
  }
  tryThird('short')
  watch(15)
  tryThird('long')
  watch(100)
  assert.ok(!thirdCards[0].classList.contains('found'))
  assert.ok(thirdCards[1].classList.contains('found'),diagnostics.textContent)
  nodes['#backDisc'].onclick()
  assert.ok(!catalogue.hidden && nodes['#endPanel'].hidden)
  assert.ok(cards.every(c=>c.classList.contains('found')))
  const position=edge.context.star
  nodes['#discBrief'].onclick()
  assert.ok(panel.open)
  assert.equal(nodes['#missionTitle'].textContent,'Your mission')
  watch(120)
  assert.deepEqual(edge.context.star,position)
  action.onclick()
  nodes['#toThird'].onclick()
  assert.equal(thirdCards.length,3)
  assert.ok(thirdCards[1].classList.contains('found'))
  for (const type of ['box','short']){
    tryThird(type)
    watch(110)
  }
  assert.ok(thirdCards.every(c=>c.classList.contains('found')),diagnostics.textContent)
  assert.ok(thirdCards.every(c=>c.querySelector('em').textContent==='Explain orbit'))
  assert.ok(panel.open && !nodes['#shapes'].hidden)
  action.onclick()
  nodes['#backSphere'].onclick()
  assert.ok(!nodes.main.inert && space.hidden)
  await nodes['#continue'].onclick()
  assert.ok(!space.hidden && thirdCards.every(c=>c.classList.contains('found')))
  nodes['#backDisc'].onclick()
  assert.ok(cards.every(c=>c.classList.contains('found')))
}
