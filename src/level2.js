import { collection } from './collection.js'
import { triaxial } from './triaxial.js'
import { recogniseTriaxial } from './triaxial-classification.js'
import { reference, sphericalReference, comparisonTime, comparison, diagnostics3, editorScale, targets3 } from './level3.js'
import { createPreviews } from './previews.js'
import { missionOpen, showMission, showTargets } from './missions.js'
import { analyseSpatial } from './spatial-classification.js'
import { resonance } from './resonance.js'
import { createSpatialCatalogue, targetStar, targets, coreTargets, bonuses } from './spatial-catalogue.js'
import { energy, step } from './physics.js'
import * as disc from './miyamoto-nagai.js'
import { arrowScale, edit, planar, components } from './projection.js'
import { pickHandle } from './render.js'
import { viewport, drawOrbit } from './spatial-view.js'

const dt = 0.01
const speed = 6
const homeTilt = 1.05

function ease(t) {
  t = Math.max(0, Math.min(1, t))
  return t*t*(3 - 2*t)
}

export function startLevel2(frozen, onSphere, entry) {
  const section = document.querySelector('#space')
  const scene = document.querySelector('#scene')
  const intro = document.querySelector('#intro')
  const guide = document.querySelector('#guide')
  const next = document.querySelector('#nextStage')
  const reset = document.querySelector('#resetView')
  const model = document.querySelector('#model')
  const panels = { y: document.querySelector('#face'), z: document.querySelector('#edge'), end: document.querySelector('#end') }
  const endPanel = document.querySelector('#endPanel')
  const discCatalogue = document.querySelector('#spaceCatalogue')
  const thirdCatalogue = document.querySelector('#thirdCatalogue')
  const toThird = document.querySelector('#toThird')
  let active = true
  let animationFrame
  let third = false
  let morph = null
  let discScene, thirdScene, discoverThird
  section.hidden = false
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let main
  const views = {}
  function resize() {
    main = viewport(scene)
    for (const axis of Object.keys(panels)) {
      if (axis === 'end' && endPanel.hidden) continue
      const view = viewport(panels[axis])
      if (!endPanel.hidden) view.scale = editorScale(view.width,view.height)
      views[axis] = view
    }
  }
  resize()
  window.addEventListener('resize', resize)

  // Direct Level 2 entry uses the same circle and centred edge-on dot as the tour.
  const example = { x: -2.05, y: .65, vx: .55/arrowScale, vy: -1.35/arrowScale }
  const initial = planar(frozen?.initial ?? (entry==='3' ? example : reference))
  const star = planar(frozen?.star ?? initial)
  let state = {
    initial, star, path: [...(frozen?.path ?? []), star], previous: frozen?.previous ?? [],
    flatten: 0, recolour: 0, comparison: 1, brightness: 1, marker: 1
  }
  let yaw = 0, tilt = 0
  let drag = null, rotation = null
  let remaining = 0, steps = 0
  let stage = 'transition'
  let started = performance.now()
  const cameraPrompt = 'Drag the main view to look at your orbit from different angles.'
  let explainingPath = false
  let circleComplete = false
  let relaunched
  let last = started

  const diagnostics = document.querySelector('#spaceDiagnostics')
  const developer = new URLSearchParams(window.location.search).has('dev')
  const previews = createPreviews()
  let discover = null
  let upcomingMission = null
  let practice = null
  const escapeNotice = 'Too fast! This star is escaping the galaxy. Try a shorter arrow.'
  let pending = null
  let check = null

  function review(stage) {
    if (!drag && !rotation) showMission(stage, { review: true })
  }
  document.querySelector('#discBrief').onclick = () => review('disc')
  function unlockThird() {
    document.querySelector('#discGoal').hidden = true
    toThird.hidden = false
    discCatalogue.scrollTop = 0
  }

  // The collection owns discoveries. Keep the two live scenes separate
  // so revisiting a level within the same page preserves its animation.
  function snapshot() {
    return {state, yaw, tilt, steps, remaining, pending, check, debug:diagnostics.textContent}
  }

  function highlight(axis) {
    state.guideAxis = axis
    previews.highlight(axis)
    const cards = document.querySelector('#thirdCards').children
    Object.values(targets3).forEach((target,i) => {
      const card = cards[i]
      if (!card || !target.axis || card.classList.contains('found')) return
      const label = axis === target.axis ? 'Hide hint' : 'Show hint'
      card.querySelector('em').textContent = label
      card.setAttribute('aria-label',label+' for undiscovered path '+(i+1))
    })
    panels.y.classList.toggle('hinted',axis==='z')
    panels.end.classList.toggle('hinted',axis==='x')
  }

  function displayLevel(isThird) {
    collection.cancel()
    highlight(null)
    third = isThird
    section.classList.toggle('third',third)
    section.classList.add('editable','playing')
    section.classList.remove('comparing')
    section.setAttribute('aria-label',third ? 'Level 3 · Triaxial Galaxy' : 'Level 2 · Flattened Galaxy')
    thirdCatalogue.hidden = !third
    discCatalogue.hidden = third
    endPanel.hidden = !third
    model.textContent = third ? 'Triaxial Galaxy' : 'Flattened Galaxy'
    stage = 'edit'
    reset.hidden = false
    diagnostics.hidden = !developer
    resize()
  }

  function restore(saved,isThird) {
    ;({state,yaw,tilt,steps,remaining,pending,check} = saved)
    diagnostics.textContent = saved.debug
    displayLevel(isThird)
    collection.visit(isThird ? 3 : 2)
    guide.classList.add('dismissed')
  }

  function openThird() {
    if (drag || rotation || morph) return
    if (thirdScene) {
      discScene = snapshot()
      restore(thirdScene,true)
    } else if (collection.launch(3)) {
      discScene=snapshot()
      resumeThird()
    } else showMission('third',{onContinue:beginComparison})
  }

  function beginComparison() {
    discScene = snapshot()
    collection.cancel()
    state = {...state}
    morph = {seconds:0, from:state, yaw:yaw%(2*Math.PI), tilt:tilt%(2*Math.PI)}
    stage = 'compare'
    check = pending = null
    diagnostics.hidden = reset.hidden = true
    section.classList.add('comparing')
    discCatalogue.inert = true
    intro.hidden = false
    next.hidden = true
  }

  function compareFrame(seconds) {
    morph.seconds += seconds
    const time = comparisonTime(morph.seconds,reduced)
    const sample = comparison(time,morph.from,morph.yaw,morph.tilt)
    state = sample.state
    yaw = sample.yaw
    tilt = sample.tilt
    if (sample.revealEnd && endPanel.hidden) {
      endPanel.hidden = false
      section.classList.add('third')
      resize()
    }
    if (morph.match !== sample.match) {
      morph.match = sample.match
      for (const view of ['face','edge','end']) {
        section.classList.toggle('match-'+view,view===sample.match)
      }
    }
    if (intro.textContent !== sample.text) message(sample.text)
    if (state.triaxial && model.textContent !== 'Triaxial Galaxy') model.textContent = 'Triaxial Galaxy'
    if (!sample.done) return
    morph = null
    discCatalogue.inert = false
    steps = remaining = 0
    displayLevel(true)
    collection.visit(3,state.initial)
    setupThird()
    upcomingMission='third'
  }

  function setupThird() {
    function thirdMessage(text,axis) {
      const hide = axis && state.guideAxis === axis
      highlight(hide ? null : axis)
      if (hide) guide.classList.add('dismissed')
      else message(text)
    }
    discoverThird = createSpatialCatalogue(thirdMessage, () => {
      showMission('complete', { pullback: true })
    },previews,true)
  }

  function resumeThird() {
    state={...state,initial:collection.launch(3) ?? reference,triaxial:1,path:[]}
    displayLevel(true)
    setupThird()
    yaw=-.6
    readyToLaunch()
  }

  if (developer) {
    const skipDisc=document.querySelector('#skipLevel2')
    const skipThird=document.querySelector('#skipLevel3')
    skipDisc.hidden=skipThird.hidden=false
    skipDisc.onclick=()=>{
      if (drag || rotation || morph) return
      pending=check=null
      openThird()
    }
    skipThird.onclick=()=>{
      if (drag || rotation || morph) return
      pending=check=null
      showMission('complete',{pullback:true})
    }
  }
  toThird.onclick = openThird
  document.querySelector('#thirdBrief').onclick = () => review('third')
  document.querySelector('#backDisc').onclick = () => {
    if (drag || rotation) return
    thirdScene = snapshot()
    restore(discScene,false)
    discCatalogue.scrollTop = 0
  }
  document.querySelector('#backSphere').onclick = () => {
    if (drag || rotation || !onSphere) return
    active = false
    cancelAnimationFrame(animationFrame)
    discCatalogue.hidden = thirdCatalogue.hidden = section.hidden = true
    document.querySelector('main').inert = document.querySelector('aside').inert = false
    onSphere()
  }

  function runCheck() {
    // Limit work between paints. A fresh launch replaces the iterator.
    const start = performance.now()
    do {
      const part = check.job.next()
      if (part.done) {
        const r = part.value
        if (third) {
          if (developer) diagnostics.textContent = diagnostics3(r)
          if (r.type !== '?') {
            const delay = Math.min(9,Math.max(4,3*r.T/speed))
            pending = {result:r, delay}
          }
          check = null
          return
        }
        if (developer) {
          const label = bonuses[r.type]?.name ?? 'No lock'
          diagnostics.textContent += r.count ? [
            '', 'Bonus · '+label+' · '+r.count+' returns',
            'Vertical / horiz. '+(r.ratio?.toFixed(3) ?? '—'),
            'Widths 2:1, 3:2  '+r.bananaWidth.toFixed(3)+', '+r.fishWidth.toFixed(3),
            'Quadrants '+r.quadrant+' · Fork '+r.fork,
            'Reversal '+r.reversed+' · Tight '+r.narrow
          ].join('\n') : '\nResonance · ineligible'
        }
        check = null
        return
      }
    } while (performance.now()-start < 1.5)
  }

  function message(text) {
    intro.textContent = text
    guide.classList.remove('dismissed')
  }

  function recognise() {
    collection.cancel()
    pending = null
    check = null
    if (third) {
      check = {job:recogniseTriaxial(state.initial,triaxial)}
      if (developer) diagnostics.textContent = 'Checking triaxial orbit…'
      return
    }
    if (!discover && !developer) return
    const result = analyseSpatial(state.initial)
    if (developer) {
      const number = value => value == null ? '—' : value.toFixed(4)
      diagnostics.hidden = false
      diagnostics.textContent = [
        'Miyamoto–Nagai potential',
        'Energy      ' + number(result.E),
        '|Lz| / Lc   ' + number(result.lz),
        'Height      ' + number(result.height),
        'Thickness   ' + number(result.thickness),
        'Winding     ' + number(result.winding),
        'Turns z     ' + number(result.azimuth),
        'Turns plane ' + number(result.turns),
        'Travel      ' + number(result.travel),
        'Approach    ' + number(result.approach),
        'Coverage    ' + number(result.coverage),
        'Core · '+(targets[result.type]?.name ?? 'Unclassified')
      ].join('\n')
    }
    if (developer) {
      check = { job:resonance(state.initial) }
    }
    if (discover && result.type) {
      const periods = result.type === 'box' ? 3 : 1.5
      const delay = Math.min(8, Math.max(3, periods*result.period/speed))
      pending = { result, delay }
    }
  }

  function startDisc(now) {
    // Change the force only after flattening. Re-launch from the original
    // state, keeping the old Plummer curve solely as a reference.
    state.previous = state.path
    state.star = { ...state.initial }
    state.path = [state.initial]
    state.flatten = 1
    state.recolour = 0
    state.comparison = 1
    state.marker = 0
    state.brightness = 0
    model.textContent = 'Flattened Galaxy'
    stage = 'look'
    if (frozen) collection.visit(2)
    recognise()
    relaunched = now
    reset.hidden = false
    explainingPath = Boolean(frozen)
    intro.textContent = explainingPath
      ? 'Same launch, same path! In these two galaxies, gravity in the middle plane is identical.'
      : cameraPrompt
    intro.hidden = false
  }

  next.onclick = () => {
    if (stage !== 'look' || next.hidden) return
    stage = 'edit'
    next.hidden = true
    section.classList.add('editable', 'highlight')
    panels.y.setAttribute('aria-label', 'Edit position and velocity in x and y')
    panels.z.setAttribute('aria-label', 'Edit position and velocity in x and z')
    readyToLaunch()
    practice = 'z'
    intro.textContent = '1 / 2   Both views control the same star. In the edge-on view, drag the cyan dot up or down to launch it out of the plane.'
    intro.hidden = false
  }

  reset.onclick = () => {
    yaw = third ? -.6 : 0
    tilt = homeTilt
  }

  scene.onpointerdown = event => {
    if (stage === 'transition' || morph || rotation || drag || event.button !== 0) return
    rotation = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, tilt }
    scene.setPointerCapture(event.pointerId)
    scene.style.cursor = 'grabbing'
  }
  scene.onpointermove = event => {
    if (event.pointerId !== rotation?.id) return
    const dx = event.clientX - rotation.x, dy = event.clientY - rotation.y
    yaw = rotation.yaw + dx*.009
    tilt = rotation.tilt + dy*.009
    // A turn of about 17 degrees distinguishes exploration from a stray click.
    if (Math.hypot(yaw, tilt-homeTilt) >= .3) rotation.explored = true
  }
  scene.onlostpointercapture = () => {
    if (stage === 'look' && rotation?.explored) {
      intro.hidden = true
      next.hidden = false
    }
    rotation = null
    scene.style.cursor = 'grab'
  }

  function pointer(event, axis) {
    const { canvas, cx, cy, scale } = views[axis]
    const rect = canvas.getBoundingClientRect()
    return { x: (event.clientX-rect.left-cx)/scale, y: (cy-event.clientY+rect.top)/scale }
  }

  function hit(event, axis) {
    const { x, y } = pointer(event, axis)
    const { scale } = views[axis]
    const launch = state.initial
    const [u,v] = components(axis)
    return pickHandle((x-launch[u])*scale, (launch[v]-y)*scale,
      launch['v'+u]*arrowScale*scale, -launch['v'+v]*arrowScale*scale, event.pointerType)
  }

  function readyToLaunch() {
    state.star = null
    state.path = []
    state.previous = []
    steps = remaining = 0
    check = pending = null
    diagnostics.textContent = 'Drag a ring or arrow to launch a star.'
    message('Drag a gold ring or cyan arrow in any small view to launch your star.')
  }

  function relaunch() {
    state.star = { ...state.initial }
    state.previous = state.path
    state.path = [state.initial]
    steps = 0
    remaining = 0
    if (discover) guide.classList.add('dismissed')
    recognise()
    if (energy(state.initial, third ? triaxial : disc) >= 0) {
      message(escapeNotice)
    }
  }

  for (const [axis, panel] of Object.entries(panels)) {
    panel.onpointerdown = event => {
      if (practice && practice !== axis) return
      if (stage !== 'edit' || drag || rotation || event.button !== 0) return
      collection.cancel()
      const start = pointer(event, axis)
      const mode = hit(event, axis) ?? 'new'
      drag = { id: event.pointerId, start, mode, original: state.initial }
      state.initial = edit(drag.original, axis, mode, start, start)
      panel.setPointerCapture(event.pointerId)
      panel.style.cursor = 'grabbing'
    }
    panel.onpointermove = event => {
      if (stage !== 'edit') return
      if (!drag) {
        panel.style.cursor = hit(event, axis) ? 'grab' : 'crosshair'
      } else if (event.pointerId === drag.id) {
        state.initial = edit(drag.original, axis, drag.mode, drag.start, pointer(event, axis))
      }
    }
    panel.onpointerup = event => {
      if (event.pointerId !== drag?.id) return
      state.initial = edit(drag.original, axis, drag.mode, drag.start, pointer(event, axis))
      const original = drag.original
      drag = null
      panel.style.cursor = 'grab'
      // Keep the guided handles in reach after a tap or a sideways drag.
      if (practice === 'z' && state.initial.vz === 0) {
        state.initial = original
        return
      }
      if (practice && Object.keys(original).every(key=>state.initial[key] === original[key])) return
      relaunch()
      if (practice === 'z') {
        practice = 'y'
        section.classList.remove('highlight')
        section.classList.add('face-practice')
        message('2 / 2   Now drag the cyan arrow or gold ring in the face-on view. Watch what changes in both views.')
      } else if (practice === 'y') {
        practice = 'watch'
        section.classList.remove('face-practice')
        message('Watch the same orbit from all three angles.')
      } else if (discover) collection.visit(third ? 3 : 2,state.initial)
    }
    panel.onlostpointercapture = event => {
      if (event.pointerId !== drag?.id) return
      state.initial = drag.original
      drag = null
      panel.style.cursor = 'crosshair'
    }
  }

  function advance(seconds) {
    remaining += seconds*speed
    while (remaining >= dt) {
      step(state.star, dt, third ? triaxial : disc)
      remaining -= dt
      steps++
      // Retain world points so both paths can be reprojected after camera moves.
      if (steps % 4 === 0) {
        const { x, y, z } = state.star
        state.path.push({ x, y, z })
        if (state.path.length > 3600) state.path.shift()
      }
    }
  }

  function frame(now) {
    if (!active) return
    const elapsedMs = Math.max(0,now-last)
    const seconds = Math.min(.1, elapsedMs/1000)
    last = now
    if (missionOpen() && !section.classList.contains('pullback')) {
      started += elapsedMs
      if (relaunched !== undefined) relaunched += elapsedMs
      animationFrame = requestAnimationFrame(frame)
      return
    }
    const elapsed = Math.max(0, now-started)/1000
    // Reduced motion holds stills of the same two shapes.
    const finish = 13
    const time = !frozen ? finish : reduced
      ? [3.5, 6, 10, finish][Math.min(3,Math.floor(elapsed/2.5))]
      : elapsed
    const height = main.height*.65
    const scale = Math.min(main.width, height)/8

    if (stage === 'transition') {
      // One camera move for the cloud, orbit and launch marker. The force
      // changes only when the visual transition is complete.
      const move = ease((time-.4)/1.8)
      // Finish the circle face-on, then hold the x–z view through the squeeze.
      const turn = ease((time-3.6)/2)
      const returnView = ease((time-10.7)/1.8)
      tilt = Math.PI/2*turn + (homeTilt-Math.PI/2)*returnView
      section.classList.toggle('match-edge',time>=5.6 && time<10.7)
      section.classList.toggle('introducing',time<finish)
      main.cx = main.width/2
      main.cy = height/2
      main.scale = scale
      if (frozen) {
        main.cx = frozen.cx + (main.cx-frozen.cx)*move
        main.cy = frozen.cy + (main.cy-frozen.cy)*move
        main.scale = frozen.scale + (scale-frozen.scale)*move
      }
      // Fade the student's final trail, even if the star has already escaped.
      // Draw the same reference launch used for the next comparison.
      if (frozen && time < 1.4) {
        state.opacity = state.brightness = 1-ease((time-.4)/1)
      } else if (frozen && !circleComplete) {
        state.initial = { ...reference }
        state.previous = []
        Object.assign(state, sphericalReference((time-1.4)/2))
        state.opacity = state.brightness = 1
        circleComplete = time >= 3.4
      }
      // Lock the camera before compressing along z.
      const fade = 1-ease((time-10.1)/.6)
      state.outline = ease((time-2.8)/.6)*fade
      state.wireframe = ease((time-2.8)/.6)*(1-ease((time-6.2)/.6))
      state.squeezeGuide = ease((time-6.3)/.6)*fade
      state.flatten = ease((time-7)/2.6)
      if (time >= 3.4) state.opacity = 1-.65*(turn-returnView)
      if (time >= .4 && time < finish) {
        const text = time < 3.6
          ? 'Our galaxy is still a sphere. Let’s launch a new star on a circular orbit.'
          : time < 6.3
          ? 'Watch the orbit narrow to a line as we turn edge-on. The galaxy stays round.'
          : time < 10.7
          ? 'Watch the galaxy flatten along the blue z-axis. The dashed circle marks its original shape.'
          : 'Let’s look at the flattened galaxy from an angle.'
        if (intro.textContent !== text) intro.textContent = text
        intro.hidden = false
      }
      if (time >= 9.6 && model.textContent !== 'Flattened Galaxy') model.textContent = 'Flattened Galaxy'
      state.marker = state.comparison = 1-ease((time-.4)/1)
      state.recolour = ease((time-12.5)/.5)
      if (time >= 1.4) state.brightness = 1-state.recolour
      if (time >= 1.55) section.classList.add('ready')
      if (time >= finish) startDisc(now)
    } else if (morph) {
      compareFrame(seconds)
      main.cx = main.width/2
      main.cy = height/2
      main.scale = scale
    } else {
      main.cx = main.width/2
      main.cy = height/2
      main.scale = scale
      if (explainingPath && now-relaunched >= 3500) {
        explainingPath = false
        if (stage === 'look' && !intro.hidden) intro.textContent = cameraPrompt
      }
      state.brightness = ease((now-relaunched)/300)
      if (!drag && state.star) advance(seconds)
      if (practice === 'watch' && !rotation && steps*dt >= 3*speed) {
        practice = null
        section.classList.add('playing')
        discCatalogue.hidden = false
        discover = createSpatialCatalogue(message,unlockThird,previews)
        collection.visit(2,state.initial)
        resize()
        upcomingMission='disc'
      }
      if (steps*dt >= 4*speed && intro.textContent === escapeNotice) guide.classList.add('dismissed')
      if (!drag && check) runCheck()
      if (!drag && !rotation && pending && steps*dt >= pending.delay*speed) {
        if (third) discoverThird(pending.result,state.initial)
        else discover(pending.result,state.initial)
        pending = null
      }
    }

    if (discover || third) previews.draw(seconds)
    drawOrbit(main, state, yaw, tilt)
    if (stage === 'transition' && time < .4) {
      // Blend identical framing before moving the camera. Preserve even
      // subpixel trail details from the accumulated Level 1 canvas.
      main.g.save()
      main.g.globalAlpha = 1-ease(time/.4)
      main.g.drawImage(frozen.canvas, 0, 0, 2*frozen.cx, 2*frozen.cy)
      main.g.restore()
    }
    if (time >= 1.55) {
      drawOrbit(views.y, state, 0, 0, 'y', stage === 'edit')
      drawOrbit(views.z, state, 0, Math.PI/2, 'z', stage === 'edit')
      if (!endPanel.hidden) drawOrbit(views.end, state, -Math.PI/2, Math.PI/2, 'end', stage === 'edit')
    }
    // Opening the sidebar resizes and clears the canvases. Pause only after
    // drawing the new layout so the orbit stays visible behind the mission.
    if (upcomingMission) {
      showTargets(upcomingMission,readyToLaunch)
      upcomingMission=null
    }
    animationFrame = requestAnimationFrame(frame)
  }

  section.classList.add('visible')
  frame(started)
  // Prevent keyboard interaction with the Level 1 controls behind the scene.
  document.querySelector('main').inert = true
  document.querySelector('aside').inert = true
  if (entry === '3' || entry === '2-end' || entry === '3-end' || entry === 'resume') {
    section.classList.add('playing','editable')
    discCatalogue.hidden = false
    toThird.hidden = entry !== '3'
    panels.y.setAttribute('aria-label','Edit position and velocity in x and y')
    panels.z.setAttribute('aria-label','Edit position and velocity in x and z')
    discover = createSpatialCatalogue(message,unlockThird,previews)
    resize()
    if (entry === '3-end') {
      // A replay of the ending, with no example discoveries saved to Studio.
      displayLevel(false)
      for (const type of Object.keys(coreTargets)) discover({type},targetStar(type),true)
      discScene=snapshot()
      state={...state,initial:targets3.long.launch,triaxial:1,flatten:1,path:[]}
      displayLevel(true)
      setupThird()
      yaw=-.6
      tilt=homeTilt
      relaunch()
      advance(4)
      check=null
      intro.hidden=false
      for (const type of ['short','box','long']) discoverThird({type},targets3[type].launch,true)
      message('Long-axis tube orbit discovered! '+targets3.long.explanation)
      showMission('complete',{pullback:true})
    } else if (entry === 'resume') {
      const level=collection.level
      displayLevel(false)
      state.initial=collection.launch(2) ?? reference
      readyToLaunch()
      if (level===3) {
        discScene=snapshot()
        resumeThird()
      } else collection.visit(2)
    } else if (entry === '3') beginComparison()
    else {
      // Playtest checkpoint. Use the normal discovery handlers so progress,
      // cards and return navigation all behave like a completed Level 2.
      stage = 'edit'
      for (const type of Object.keys(coreTargets)) discover({type},targetStar(type),true)
      state.initial = targetStar('tube')
      state.path = []
      relaunch()
      pending=null
      advance(4)
      message('All three orbits discovered! Choose Level 3 to see what happens when we change the shape of the disc.')
    }
  }
  return function resume() {
    active = true
    collection.visit(third ? 3 : 2)
    document.querySelector('main').inert = document.querySelector('aside').inert = true
    section.hidden = false
    displayLevel(third)
    last = performance.now()
    frame(last)
  }
}
