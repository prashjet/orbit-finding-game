import test from 'node:test'
import assert from 'node:assert/strict'
import { representatives, prepareScene } from '../src/showcase.js'
import { createCollection, artworkKey, trajectory } from '../src/collection.js'
import { applyPreset, paintArtwork, presets, settingsFor } from '../src/artwork.js'

test('all four editable looks leave the saved trajectories and parameters intact',()=>{
  const records=representatives(2)
  const original=structuredClone(records)
  const paths=records.map(trajectory)
  const style=settingsFor(records)
  for(const name of Object.keys(presets)) {
    applyPreset(style,records,name)
    assert.equal(new Set(Object.values(style.lines).map(l=>l.trail)).size,3)
    style.lines.tube.radius=8
    style.zoom=.6
    assert.deepEqual(records,original)
    records.forEach((r,i)=>assert.equal(trajectory(r),paths[i]))
  }
})

test('incompatible potentials and duplicate families never share one scene',()=>{
  const [a,b]=representatives(1)
  assert.throws(()=>artworkKey([a,a]),/Duplicate/)
  assert.throws(()=>artworkKey([a,{...b,parameters:{GM:2,b:1}}]),/same galaxy/)
  assert.throws(()=>artworkKey([a,representatives(2)[0]]),/same galaxy/)
  assert.equal(artworkKey([a,b]),artworkKey([b,a]))
})

test('drafts follow favourite replacements but saved copies retain their own launches and styles',()=>{
  let raw=null
  const storage={getItem:()=>raw,setItem:(key,value)=>{raw=value}}
  const c=createCollection(storage)
  const records=representatives(2).map(r=>c.offer(2,r.type,r.initial).record)
  const mix=settingsFor(records)
  mix.lines.loop.trail='#abcdef'
  mix.format='Landscape'
  c.saveDraft(records,mix)
  assert.equal(c.works.length,0)
  const original=c.saveWork(records,mix)
  c.duplicate(original.id)
  mix.format='Square'
  c.saveDraft(records,mix)
  c.offer(2,'loop',{...records[2].initial,x:.74}).replace()
  const restored=createCollection(storage)
  assert.equal(restored.draft(2).records[2].initial.x,.74)
  assert.deepEqual(restored.works[0],original)
  assert.equal(restored.works[0].style.format,'Landscape')
  assert.equal(restored.works.length,2)
  restored.saveWork(records,mix,original.id)
  assert.equal(restored.works[1].style.format,'Landscape')
  restored.deleteWork(original.id)
  assert.equal(createCollection(storage).works.length,1)
  assert.equal(restored.entries.length,3)
})

test('all views fit their stars in the frame and draw only requested annotations',()=>{
  for (const level of [1,2,3]) {
    const records=representatives(level)
    const scene=prepareScene(records)
    for (const [w,h] of [[540,960],[540,540],[960,540]]) {
      const style=settingsFor(records)
      style.zoom=1.1
      style.mode='Hidden'
      style.stars=false
      const labels=[],heads=[]
      let center
      const g=new Proxy({
        translate(x,y){center=[x,y]},
        arc(x,y,r){heads.push([x+center[0],y+center[1],r])},
        fillText(text){labels.push(text)}
      },{get:(g,k)=>g[k]??(()=>{})})
      paintArtwork(g,w,h,scene,records,style,0)
      assert.equal(labels.length,0)
      style.caption='Model details'
      for (let angle=0;angle<360;angle+=45) {
        style.tilt=angle/2-90
        paintArtwork(g,w,h,scene,records,style,angle/20)
      }
      assert.ok(labels.some(label=>label.includes('GM')))
      assert.ok(heads.length>0)
      for(const [x,y,r] of heads) assert.ok(x>=r && x<=w-r && y>=r && y<=h-r)
    }
  }
})

test('adding orbits before a solo keeps its colour and assigns distinct trails',()=>{
  const records=representatives(2)
  const last=records.at(-1)
  const solo=settingsFor([last])
  const mix=settingsFor(records,null,solo)
  assert.equal(new Set(Object.values(mix.lines).map(line=>line.trail)).size,records.length)
  assert.deepEqual(mix.lines[last.type],solo.lines[last.type])
  assert.notEqual(mix.lines[last.type],solo.lines[last.type])
})
