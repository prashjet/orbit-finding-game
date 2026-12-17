import test from 'node:test'
import assert from 'node:assert/strict'
import { projection } from '../src/projection.js'
import { projectedAspect } from '../src/galaxy.js'
import { preparePath, previewCamera, createPreviews } from '../src/previews.js'
import { targetStar, targets } from '../src/spatial-catalogue.js'
import { analyseSpatial } from '../src/spatial-classification.js'
import { parents } from '../src/resonance.js'

test('the galaxy projects from a circle to its intrinsic thickness', () => {
  for (const yaw of [0,.5,1.3]) {
    assert.ok(Math.abs(projectedAspect(projection(yaw,0),.2)-1)<1e-12)
    assert.equal(projectedAspect(projection(yaw,Math.PI/2),.2),.2)
    assert.ok(Math.abs(projectedAspect(projection(yaw,.75),1)-1)<1e-12)
  }
})

test('fixed framing fits all six paths and preserves meridional shapes throughout the sweep', () => {
  const starts = [...Object.keys(targets).map(targetStar), ...Object.values(parents)]
  const paths = starts.map(s => preparePath(analyseSpatial(s).points))
  for (let t=0; t<=26; t+=.25) {
    const project = previewCamera(t,false)
    // Projected area of a unit x-z square. A side-on collapse has zero area.
    const x = project({x:1,y:0,z:0})
    const z = project({x:0,y:0,z:1})
    assert.ok(Math.abs(x.x*z.y-x.y*z.x)>.5)
    for (const path of paths) {
      for (const point of path) {
        const p = project(point)
        assert.ok(Math.hypot(p.x,p.y)<80)
      }
    }
  }
})

function canvas() {
  const frames = []
  const g = new Proxy({
    clearRect(){ frames.push([]) },
    createRadialGradient(){ return {addColorStop(){}} },
    lineTo(x,y){ frames.at(-1).push([x,y]) }
  },{get:(obj,key)=>obj[key]??(()=>{})})
  return {frames,getContext:()=>g}
}

test('late arrivals share phase, hidden cards skip drawing and reduced motion stops updates', t => {
  const motion = {matches:false}
  let notify
  globalThis.matchMedia = () => motion
  globalThis.IntersectionObserver = class {
    constructor(fn){ notify=fn }
    observe(){}
  }
  t.after(()=>{
    delete globalThis.matchMedia
    delete globalThis.IntersectionObserver
  })
  const previews = createPreviews()
  const a=canvas(), b=canvas()
  const path = [parents.banana,{x:0,y:.5,z:.1}]
  previews.set(a,path,false)
  notify([{target:a,isIntersecting:true}])
  previews.draw(.05)
  previews.set(b,path,false)
  previews.draw(.1)
  assert.equal(b.frames.length,0)
  assert.notDeepEqual(a.frames[0],a.frames[1])
  notify([{target:b,isIntersecting:true}])
  previews.draw(.1)
  assert.deepEqual(a.frames.at(-1),b.frames.at(-1))
  notify([{target:a,isIntersecting:false}])
  motion.matches=true
  previews.draw(.1)
  const count=b.frames.length
  for(let i=0;i<60;i++) previews.draw(.1)
  assert.equal(b.frames.length,count)
  assert.equal(a.frames.length,3)
  previews.set(b,path,true)
  previews.draw(.1)
  assert.equal(b.frames.length,count+1)
  assert.deepEqual(b.frames.at(-1),b.frames.at(-2))
  motion.matches=false
  previews.draw(.1)
  assert.notDeepEqual(b.frames.at(-1),b.frames.at(-2))
})

test('Level 3 holds the face-on and end-on views, then returns smoothly', async () => {
  const {tubeCamera}=await import('../src/previews.js')
  const p={x:1,y:2,z:3}
  for(const time of [0,1.5,3,18]){
    assert.deepEqual(tubeCamera(time,false)(p),{x:1,y:2})
  }
  for(const time of [9,10.5,12]){
    const end=tubeCamera(time,false)(p)
    assert.ok(Math.abs(end.x-2)+Math.abs(end.y-3)<1e-12)
  }
  assert.deepEqual(tubeCamera(6,false)(p),tubeCamera(15,false)(p))
  assert.deepEqual(tubeCamera(6,true,'z')(p),tubeCamera(0,false)(p))
  assert.deepEqual(tubeCamera(6,true,'x')(p),tubeCamera(9,false)(p))
})

test('hint axis is a coloured line from the side and a bullseye along the axis', async ()=>{
  const {axisGuide}=await import('../src/axis-guide.js')
  for(const [axis,color] of [['z','#76adff'],['x','#ff777d']]){
    for(const mini of [true,false]){
      const marks=[]
      const g=new Proxy({
        lineTo(x,y){marks.push(Math.hypot(x,y))},
        arc(x,y,r){marks.push(r)},
        fillText(text){assert.equal(text,axis);assert.equal(this.fillStyle,color)}
      },{get:(obj,key)=>obj[key]??(()=>{})})
      axisGuide(g,projection(0,0),axis,75,mini)
      assert.equal(marks[0],axis==='x'?75:mini?10:8)
    }
  }
})
