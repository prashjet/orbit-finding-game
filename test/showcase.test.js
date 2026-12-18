import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareScene, representatives, sampleOrbit } from '../src/showcase.js'
import { collection } from '../src/collection.js'
import { analyse } from '../src/classification.js'
import { analyseSpatial } from '../src/spatial-classification.js'
import { recogniseTriaxial } from '../src/triaxial-classification.js'
import { triaxial } from '../src/triaxial.js'

function classify(level,initial) {
  if (level===1) return analyse(initial).type
  if (level===2) return analyseSpatial(initial).type
  const job=recogniseTriaxial(initial,triaxial)
  let r
  do { r=job.next() } while (!r.done)
  return r.value.type
}

test('the opening three scenes show nine verified paths without awarding discoveries',()=>{
  for (const level of [1,2,3]) {
    const records=representatives(level)
    const scene=prepareScene(records)
    assert.equal(new Set(records.map(r=>r.type)).size,3)
    assert.equal(new Set(scene.orbits.map(o=>o.color)).size,3)
    for (const r of records) assert.equal(classify(level,r.initial),r.type)
    for (const orbit of scene.orbits) {
      assert.ok(orbit.points.every(p=>Math.hypot(p.x,p.y,p.z)<=scene.extent))
      assert.equal(sampleOrbit(orbit,orbit.duration).alpha,0)
      assert.notDeepEqual(sampleOrbit(orbit,1).point,sampleOrbit(orbit,2).point)
    }
    assert.equal(prepareScene(records).orbits[0].points,scene.orbits[0].points)
  }
  assert.equal(collection.entries.length,0)
  assert.throws(()=>prepareScene([representatives(1)[0],representatives(2)[0]]),/one galaxy/)
})

test('the moving star follows the final partial sample without closing an open path',()=>{
  const orbit={points:[{x:0,y:0,z:0},{x:1,y:2,z:3},{x:4,y:3,z:2}],interval:1,duration:1.5}
  assert.deepEqual(sampleOrbit(orbit,1.25).point,{x:2.5,y:2.5,z:2.5})
  assert.deepEqual(sampleOrbit(orbit,1.5).point,orbit.points[0])
})

test('the conclusion offers Studio and continued exploration independently',async t=>{
  const {showMission}=await import('../src/missions.js')
  const panel={open:false, showModal(){this.open=true},close(){this.open=false}}
  const primary={},secondary={}
  let opened=0
  const nodes={'#mission':panel,'#missionAction':primary,'#keepExploring':secondary,
    '#thirdCatalogue .studioLink':{click(){opened++}},'#showMotion':null}
  globalThis.document={querySelector:key=>key in nodes ? nodes[key] : {}}
  t.after(()=>delete globalThis.document)
  showMission('complete')
  assert.equal(primary.textContent,'Enter Orbit Studio')
  assert.equal(secondary.hidden,false)
  secondary.onclick()
  assert.equal(panel.open,false)
  assert.equal(opened,0)
  showMission('complete')
  primary.onclick()
  assert.equal(opened,1)
  assert.equal(panel.open,false)
})
