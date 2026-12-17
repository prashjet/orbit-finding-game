import test from 'node:test'
import assert from 'node:assert/strict'
import { triaxial,field } from '../src/triaxial.js'
import { classify,measure,recogniseTriaxial } from '../src/triaxial-classification.js'
import { reference,comparison,targets3,editorScale } from '../src/level3.js'
import { edit,projection } from '../src/projection.js'
import { shapeTransform, visualAxisY } from '../src/galaxy.js'
import { energy } from '../src/physics.js'

function recognise(s) {
  const job=recogniseTriaxial(Object.freeze(s),triaxial)
  let r
  do { r=job.next() } while(!r.done)
  return r.value
}

for (const [type,{launch}] of Object.entries(targets3)) {
  test(type+' is stable across windows and small edits',()=>{
    const ic=Object.values(launch)
    for (const m of measure(ic,triaxial,[16,32,64,200])) assert.equal(m.type,type)
    const result=recognise(launch)
    assert.equal(result.type,type)
    assert.equal(result.w,64)
    const perturbed=Object.fromEntries(Object.entries(launch).map(([k,v])=>[k,v+(k.startsWith('v') ? .005 : .012)]))
    assert.equal(recognise(perturbed).type,type)
  })
}

test('large separation growth is diagnostic only for a box',()=>{
  const m=recognise({x:.5,y:.6,z:.88,vx:.03,vy:.02,vz:-.01})
  assert.ok(m.growth>10)
  assert.equal(m.type,'box')
  assert.equal(classify({...m,wind:[0,.55,0]}),'?')
  assert.equal(classify({...m,sign:[0,.80,0]}),'?')
  assert.equal(classify({...m,cross:[4,3,4]}),'?')
})

test('ambiguous, stationary, unbound, thin and intermediate-axis launches earn nothing',()=>{
  const uncertain={x:.5,y:.6,z:.88,vx:.25,vy:.02,vz:-.01}
  for(const s of [uncertain,reference,{...reference,vy:0},{...reference,vx:3},{...reference,x:0,vy:0}])
    assert.equal(recognise(s).type,'?')
  const m=recognise(targets3.short.launch)
  assert.equal(classify({...m,sign:[0,1,0],wind:[0,1,0],turns:[0,10,0]}),'?')
  assert.equal(classify({...m,thin:.129}),'?')
  assert.equal(classify({...m,error:.002}),'?')
})

test('a three-dimensional release from rest can earn a box without a minimum push',()=>{
  const drop={...targets3.box.launch,vx:0,vy:0,vz:0}
  assert.equal(recognise(drop).type,'box')
  assert.equal(recognise({...drop,vx:1e-8}).type,'box')
  assert.equal(measure(Object.values(drop),triaxial,[200])[0].type,'box')
  for (const axis of ['x','y','z']) {
    assert.equal(recognise({...drop,[axis]:0}).type,'?')
  }
  assert.equal(recognise({...drop,z:.01}).type,'?')
})

test('the third projection edits y-z, preserving x and vx and the other handle',()=>{
  const p={x:1,y:2,z:3,vx:.25,vy:.5,vz:-.5}
  const a={x:0,y:0}, b={x:1.2,y:-2.4}
  const moved=edit(p,'end','position',a,b)
  assert.deepEqual(moved,{...p,y:3.2,z:3-2.4})
  const fired=edit(p,'end','velocity',a,b)
  assert.deepEqual(fired,{...p,vy:1,vz:-1.5})
  assert.deepEqual(edit(p,'end','new',a,b),{...p,y:0,z:0,vy:.5,vz:-1})
  const end=projection(-Math.PI/2,Math.PI/2)(p)
  assert.ok(Math.abs(end.x-p.y)<1e-12 && Math.abs(end.y-p.z)<1e-12)
})

test('the visual squeeze changes only y, from a circular disc to a 0.55 oval',()=>{
  assert.equal(visualAxisY(0),1)
  assert.equal(visualAxisY(.5),.775)
  assert.equal(visualAxisY(1),.55)
})

test('glow has distinct face, edge and end ratios and follows the camera',()=>{
  for (const [yaw,tilt,width,height] of [[0,0,1,.55],[0,Math.PI/2,1,.2],[-Math.PI/2,Math.PI/2,.55,.2]]){
    const g={transform(a,b,c,d){assert.ok(Math.abs(a-width)+Math.abs(d-height)+Math.abs(b)<1e-12)}}
    shapeTransform(g,projection(yaw,tilt),.2,1)
  }
})

test('comparison always restarts the fixed reference in a static potential',()=>{
  const old={initial:targets3.long.launch}
  assert.equal(comparison(0,old,2,1).state.initial,old.initial)
  for(const time of [3.8,4,6.5,7.8,9,10,12,14,17,20,23]){
    const {state,done}=comparison(time,old,2,1)
    assert.deepEqual(state.initial,reference)
    const model=field(time<11.2 ? 0 : .4)
    assert.ok(Math.abs(energy(state.star,model)-energy(reference,model))<.00002)
    assert.equal(done,time===23)
    assert.ok(state.path.every(p=>p.z===0))
  }
})

test('all representative launches survive pixel rounding in the three-panel layout',()=>{
  for (const [width,height] of [[100,190],[124,198],[260,240],[345,266]]) {
    const scale=editorScale(width,height)
    assert.ok(scale>=20)
    const rounded=x=>Math.round(x*scale)/scale
    for(const [type,{launch}] of Object.entries(targets3)){
      const ic={}
      for(const axis of ['x','y','z']){
        const base=launch[axis], tip=base+2.4*launch['v'+axis]
        ic[axis]=rounded(base)
        ic['v'+axis]=(rounded(tip)-ic[axis])/2.4
        assert.ok(Math.max(Math.abs(base),Math.abs(tip))*scale+11<Math.min(width,height)/2)
      }
      assert.equal(recognise(ic).type,type)
    }
  }
})

test('the circle is established on an inclined disc before the face-on view and deformation',()=>{
  const inclined=comparison(3.8,{},0,0)
  const face=comparison(6.6,{},0,0)
  assert.ok(inclined.tilt>1)
  assert.equal(face.tilt,0)
  assert.equal(inclined.state.flatten,1)
  assert.equal(face.state.triaxial,0)
  assert.deepEqual(inclined.state.path,face.state.path)
  assert.ok(face.state.path.every(p=>Math.abs(Math.hypot(p.x,p.y)-.9)<1e-4))
  assert.ok(comparison(9,{},0,0).state.triaxial>0)
})

test('the squeeze and the three matched camera views are separate',()=>{
  const sample=t=>comparison(t,{},0,0)
  for(const time of [7.8,9,10,11.2]){
    const {yaw,tilt,match}=sample(time)
    assert.deepEqual([yaw,tilt,match],[0,0,'face'])
  }
  assert.ok(!sample(8).revealEnd && sample(9).revealEnd)
  const edge=sample(17),end=sample(20)
  assert.deepEqual([edge.yaw,edge.tilt,edge.match],[0,Math.PI/2,'edge'])
  assert.deepEqual([end.yaw,end.tilt,end.match],[-Math.PI/2,Math.PI/2,'end'])
  assert.deepEqual(edge.state.path,sample(14.8).state.path)
  assert.deepEqual(end.state.path,edge.state.path)
  assert.equal(sample(23).match,null)
})

test('squeezing freezes the circle, pauses, then launches afresh in the final field',()=>{
  const at=t=>comparison(t,{},0,0).state
  const original=at(7)
  for(const t of [8,9,10.25,11.19]){
    const s=at(t)
    assert.deepEqual(s.star,original.star)
    assert.deepEqual(s.path,original.path)
    assert.ok(s.squeezeGuide>0)
    assert.equal(s.comparison,0)
  }
  assert.equal(at(10.25).triaxial,1)
  assert.equal(at(11.2).squeezeGuide,0)
  assert.deepEqual(at(11.2).star,reference)
  assert.equal(at(11.2).path.length,1)
  assert.deepEqual(at(12).previous,original.path)
  assert.notDeepEqual(at(12).star,reference)
})
