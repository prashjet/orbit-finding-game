import test from 'node:test'
import assert from 'node:assert/strict'
import { representatives } from '../src/showcase.js'
import { settingsFor, applyPreset } from '../src/artwork.js'
import { createCollection, trajectory } from '../src/collection.js'
import { dimensions, videoType } from '../src/media.js'
import { pack, unpack, fragment, reconstruct, shareBase, qrMatrix } from '../src/share.js'

const entries=[1,2,3].flatMap(representatives)
const works=[1,2,3].map(level=>{
  const records=representatives(level)
  const style=applyPreset(settingsFor(records),records,'Nebula')
  Object.assign(style,{offsetX:.15,offsetY:-.14,caption:'Model details',yaw:-52.342,zoom:.8})
  return {records,style}
})
test('sharing preserves all nine discoveries, independent artwork, samples and styling',async()=>{
  for (const solo of [true,false]) {
    const expected=solo ? {solo,entries:[],works:[works[1]]} : {solo,entries,works}
    const raw=pack(expected.entries,expected.works,solo)
    assert.deepEqual(unpack(raw),expected)
    const hash=await fragment(raw)
    const restored=await reconstruct(hash)
    assert.deepEqual(restored,expected)
    const store=createCollection()
    store.receive(restored)
    assert.deepEqual(trajectory(store.works[0].records[0]),trajectory(expected.works[0].records[0]))
    assert.throws(()=>store.receive(restored))
    const matrix=await qrMatrix('https://example.org/orbit-finding-game/'+hash)
    assert.ok(matrix.length>=21 && matrix.length<=177)
  }
})
test('links preserve the project path and never use loopback or LAN addresses',()=>{
  assert.equal(shareBase('https://school.github.io/game/?dev#old'),'https://school.github.io/game/')
  for(const origin of ['http://localhost:8766','https://127.0.0.1','https://192.168.1.1']) {
    assert.equal(shareBase(origin),'')
    assert.equal(shareBase(origin,'https://school.example/orbit/'),'https://school.example/orbit/')
  }
})
test('reject invalid, oversized and incompatible transfers before loading a library',async()=>{
  await assert.rejects(reconstruct('#orbit2=bad'))
  await assert.rejects(reconstruct('#orbit1='+'a'.repeat(8000)))
  await assert.rejects(qrMatrix('x'.repeat(1101)))
  const data=JSON.parse(pack(entries,works))
  for (const change of [d=>d[0]++,d=>d[2][0][2]='x',d=>d[3].push(0),d=>d[4][0][1]=[2,200],
    d=>d[4][0][0][0]=5,d=>d[4][0][2]=[0,'bad colour']]) {
    const copy=structuredClone(data)
    change(copy)
    assert.throws(()=>unpack(JSON.stringify(copy)))
  }
})
test('high resolution images and automatic format fallback',()=>{
  assert.deepEqual(dimensions('Landscape','png',true),[3840,2160])
  assert.deepEqual(dimensions('Portrait','png'),[2160,3840])
  assert.deepEqual(dimensions('Square','gif',false),[432,432])
  assert.equal(videoType(),'')
})

test('older automatic combinations resume as drafts without becoming saved pieces',()=>{
  const {records,style}=works[1]
  const raw=JSON.stringify({version:1,level:2,launches:{},
    orbits:Object.fromEntries(records.map(r=>['2/'+r.type,r])),
    styles:{'2/box+loop+tube':style}})
  const c=createCollection({getItem:()=>raw})
  assert.equal(c.works.length,0)
  assert.deepEqual(c.draft(2),{records,style})
})

test('a saved work can be edited without replacing either the original or the galaxy draft',()=>{
  const c=createCollection()
  c.receive({entries,works})
  const {id,records,style}=c.works[0]
  c.saveDraft(records,style)
  const updated=structuredClone(style)
  updated.lines.circular.glow=18
  c.saveDraft(records,updated,id)
  assert.deepEqual(c.works[0],{id,records,style})
  assert.deepEqual(c.draft(1,id).style,updated)
  c.saveWork(records,updated,id)
  assert.equal(c.draft(1,id),undefined)
  assert.deepEqual(c.draft(1).style,style)
  assert.equal(c.works.length,3)
})

test('QR opens a standalone composition under the deployed project path',async()=>{
  const {artworkLink}=await import('../src/take-home.js')
  const url=new URL(await artworkLink(works[2],'https://school.example/orbits/index.html'))
  assert.equal(url.pathname,'/orbits/art.html')
  assert.deepEqual(await reconstruct(url.hash),{solo:true,entries:[],works:[works[2]]})
})

test('all outputs preserve exactly the aspect ratio chosen in Studio',()=>{
  for (const [format,ratio] of Object.entries({Square:1,Portrait:9/16,Landscape:16/9})) {
    for (const kind of ['video','png','gif']) {
      const [width,height]=dimensions(format,kind)
      assert.equal(width/height,ratio)
      assert.equal(Math.min(width,height),{video:1080,png:2160,gif:432}[kind])
    }
  }
})
