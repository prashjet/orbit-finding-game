import test from 'node:test'
import assert from 'node:assert/strict'

// Exercise the real Level 1 clock and catalogue with a minimal canvas stand-in.
test('a mission review pauses the launch and preserves discovery progress', async t => {
  const events = {}
  const brush = new Proxy({
    createRadialGradient: () => ({addColorStop(){}})
  }, {get: (target,key) => target[key] ?? (()=>{})})
  const canvas = {
    clientWidth:800, clientHeight:800, style:{}, getContext:()=>brush,
    addEventListener(key,handler){ events[key]=handler },
    setPointerCapture(){}
  }
  const panel = {
    open:false,
    showModal(){ this.open=true },
    close(){ this.open=false }
  }
  const nodes = {
    '#shapes':{}, '#missionHeading':{},
    '#coach':{style:{}}, '#sky':canvas, '#mission':panel, '#clear':{addEventListener(){}},
    '#hint':{textContent:'Launch'}, '#cards':{append(){}},
    '#progress':{}, '#developer':{}, '#sphereBrief':{}, '#continue':{hidden:true},
    '#missionAction':{}, '#missionLabel':{},
    '#missionTitle':{}, '#missionContext':{}, '#missionGoal':{}
  }
  let frame
  const globals = {
    location:{search:''}, devicePixelRatio:1,
    ResizeObserver:class { observe(){} },
    requestAnimationFrame(fn){ frame=fn; return 1 },
    cancelAnimationFrame(){},
    document:{
      querySelector:key=>nodes[key],
      createElement:tag=>tag==='canvas' ? canvas : {
        setAttribute(){}, removeAttribute(){}, classList:new Set(),
        querySelector:key=>key==='canvas' ? canvas : {}
      }
    }
  }
  Object.assign(globalThis,globals)
  t.after(()=>{for(const key of Object.keys(globals)) delete globalThis[key]})
  await import('../main.js')
  const action=nodes['#missionAction']
  assert.ok(panel.open)
  assert.equal(nodes['#missionTitle'].textContent,'The Orbit Finding Game')
  assert.ok(!nodes['#shapes'].hidden)
  assert.equal(action.textContent,'Start exploring')
  action.onclick()
  assert.ok(!panel.open)
  const click={clientX:600,clientY:400,pointerId:1,button:0}
  assert.match(nodes['#hint'].textContent,/cyan arrowhead/)
  events.pointerdown(click)
  events.pointerup(click)
  assert.equal(nodes['#coach'].hidden,false)
  events.pointerdown({...click,clientX:260,clientY:260})
  events.pointerup({...click,clientX:200,clientY:280})
  assert.match(nodes['#hint'].textContent,/gold ring/)
  events.pointerdown({...click,clientX:200})
  events.pointerup({...click,clientX:240})
  assert.equal(nodes['#coach'].hidden,true)
  const start=performance.now()
  for(let i=1;i<=29;i++) frame(start+i*100)
  assert.ok(!panel.open)
  frame(start+3100)
  assert.ok(panel.open && nodes['#shapes'].hidden)
  assert.equal(nodes['#missionTitle'].textContent,'Your mission')
  assert.match(nodes['#missionGoal'].textContent,/three of these paths/)
  assert.equal(nodes['#missionContext'].hidden,true)
  action.onclick()
  const {collection}=await import('../src/collection.js')
  assert.equal(collection.launch(1).vy,.5)
  assert.equal(collection.launch(1).x,-1.6)
  const {frozenPlane}=await import('../src/render.js')
  assert.equal(frozenPlane().path.length,0)
  assert.equal(collection.entries.length,0)
  events.pointerdown({...click,clientX:240})
  events.pointerup({...click,clientX:250})
  let time=performance.now()
  function watch(n) {
    for(let i=0;i<n;i++) frame(time+=100)
  }
  watch(10)
  const samples=frozenPlane().path.length
  assert.ok(samples>0)
  nodes['#sphereBrief'].onclick()
  assert.equal(action.textContent,'Return to exploring')
  watch(100)
  assert.equal(frozenPlane().path.length,samples)
  panel.oncancel({preventDefault(){}})
  watch(10)
  assert.ok(nodes['#continue'].hidden)
  assert.doesNotMatch(nodes['#hint'].textContent,/discovered/)
  watch(10)
  assert.equal(nodes['#progress'].textContent,'1 of 3 orbits discovered')
  assert.ok(!panel.open)
  nodes['#sphereBrief'].onclick()
  action.onclick()
  assert.equal(nodes['#progress'].textContent,'1 of 3 orbits discovered')
})

test('only the first briefing advances the stage', async t=>{
  const {showMission}=await import('../src/missions.js')
  const panel={showModal(){ this.open=true },close(){ this.open=false }}
  const action={}
  const nodes={'#mission':panel,'#missionAction':action}
  globalThis.document={querySelector:key=>nodes[key]??{}}
  t.after(()=>{delete globalThis.document})
  let transitions=0
  showMission('disc',{onContinue:()=>transitions++})
  assert.equal(action.textContent,'Explore the Flattened Galaxy')
  assert.equal(transitions,0)
  action.onclick()
  showMission('disc',{review:true})
  action.onclick()
  assert.equal(transitions,1)
  assert.ok(!panel.open)
})
