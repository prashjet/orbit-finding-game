import test from 'node:test'
import assert from 'node:assert/strict'
import { createCollection, orbitRecord, trajectory } from '../src/collection.js'
import { targetStar,coreTargets } from '../src/spatial-catalogue.js'
import { analyseSpatial } from '../src/spatial-classification.js'
import { preview3,targets3 } from '../src/level3.js'

function storage() {
  const values=new Map()
  return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}
}

test('launch records reproduce both spatial catalogues with no rounded coordinates',()=>{
  for (const type of Object.keys(coreTargets)) {
    const initial=targetStar(type)
    const record=orbitRecord(2,type,initial)
    const path=trajectory(record)
    assert.equal(trajectory(record),path)
    assert.deepEqual(path.map(({x,y,z})=>({x,y,z})),analyseSpatial(initial).points)
  }
  for(const [type,{launch}] of Object.entries(targets3)) {
    assert.deepEqual(trajectory(orbitRecord(3,type,launch)),preview3(launch))
  }
})

test('all nine discoveries, last launch and settings survive refresh, including distinct boxes',()=>{
  const db=storage()
  const c=createCollection(db)
  for(const type of ['radial','circular','rosette']) {
    c.offer(1,type,{x:1,y:0,vx:0,vy:{radial:0,circular:.59,rosette:.2}[type]})
  }
  for(const type of Object.keys(coreTargets)) c.offer(2,type,targetStar(type))
  for(const [type,{launch}] of Object.entries(targets3)) c.offer(3,type,launch)
  c.visit(3,targets3.box.launch)
  c.setStyle(2,'box',{palette:'Aurora'})
  const restored=createCollection(db)
  assert.equal(restored.level,3)
  assert.deepEqual(restored.launch(3),targets3.box.launch)
  assert.equal(restored.entries.length,9)
  assert.deepEqual(restored.entries,c.entries)
  assert.deepEqual(restored.style(2,'box'),{palette:'Aurora'})
  assert.deepEqual(restored.style(3,'box'),{})
  restored.clear()
  assert.equal(createCollection(db).returning,false)
  c.visit(1)
  assert.ok(c.warning)
  assert.equal(createCollection(db).entries.length,0)
})

test('replacement is explicit, invalidates old offers and keeps style across all levels',()=>{
  for (const [level,type,initial] of [[1,'radial',{x:1,y:0,vx:0,vy:0}],[2,'tube',targetStar('tube')],[3,'long',targets3.long.launch]]) {
    const db=storage()
    const c=createCollection(db)
    const {record}=c.offer(level,type,initial)
    c.setStyle(level,type,{color:'#12abcd'})
    assert.equal(c.offer(level,type,{...initial,x:initial.x+1e-10}).replace,undefined)
    const stale=c.offer(level,type,{...initial,x:initial.x+.01}).replace
    c.cancel()
    assert.equal(stale(),undefined)
    const next={...initial,x:initial.x+.02}
    const {replace}=c.offer(level,type,next)
    assert.equal(c.get(level,type),record)
    next.x=6
    assert.equal(replace().initial.x,initial.x+.02)
    assert.equal(replace(),undefined)
    const restored=createCollection(db)
    assert.equal(restored.entries.length,1)
    assert.equal(restored.get(level,type).initial.x,initial.x+.02)
    assert.equal(restored.style(level,type).color,'#12abcd')
  }
})

test('unreadable sessions are preserved and storage failures do not block play',()=>{
  for(const raw of ['{','{"version":27}', '{"version":1,"level":1,"orbits":{"1/foo":{}}}']) {
    const db=storage()
    db.setItem('orbit-lab.session',raw)
    const c=createCollection(db)
    assert.ok(c.warning)
    c.offer(2,'tube',targetStar('tube'))
    assert.equal(db.getItem('orbit-lab.session'),raw)
  }
  const c=createCollection({getItem:()=>null,setItem(){throw Error('quota')}})
  c.offer(2,'tube',targetStar('tube'))
  assert.ok(c.warning)
  assert.equal(c.entries.length,1)
})

test('older sessions retain bound discoveries when escape retires',()=>{
  const db=storage()
  const c=createCollection(db)
  c.offer(1,'radial',{x:1,y:0,vx:0,vy:0})
  const data=JSON.parse(db.getItem('orbit-lab.session'))
  data.orbits['1/escape']={type:'escape',level:1,initial:{x:1,y:0,vx:2,vy:0}}
  db.setItem('orbit-lab.session',JSON.stringify(data))
  const restored=createCollection(db)
  assert.equal(restored.warning,'')
  assert.deepEqual(restored.entries,c.entries)
  restored.visit(1)
  assert.deepEqual(JSON.parse(db.getItem('orbit-lab.session')).retiredEscape,data.orbits['1/escape'])
})
