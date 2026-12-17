import test from 'node:test'
import assert from 'node:assert/strict'
import {parents,resonance,identify,section} from '../src/resonance.js'
import {targets,targetStar} from '../src/spatial-catalogue.js'
import {velocityGuide,hintGeometry,insideHints} from '../src/resonance-hints.js'
import {arrowScale} from '../src/projection.js'

function classify(initial) {
  const job=resonance(Object.freeze(initial))
  let step
  do { step=job.next() } while(!step.done)
  return step.value
}

for (const [type,p] of Object.entries(parents)) {
  test(type+' recognises periodic and trapped launches in any vertical plane',()=>{
    const result=classify(p)
    assert.equal(result.type,type)
    assert.ok(result.count>=96)
    assert.equal(classify({...p,vx:p.vx+.01}).type,type)
    assert.equal(classify({...p,x:0,y:p.x,vx:0,vy:p.vx}).type,type)
    assert.equal(classify({...p,vz:p.vz+.09}).type,null)
    assert.equal(classify({...p,vy:.001}).count,0)
    assert.equal(classify({...p,vz:2}).count,0)
  })

  test(type+' hint geometry follows the edited start and editor scale',()=>{
    const s={...p,x:p.x+.05,z:-.05}
    const guide=velocityGuide(type,s)
    assert.equal(classify({...s,vx:guide.vx,vz:guide.vz}).type,type)
    const aimed={...s,vx:guide.vx,vz:guide.vz}
    assert.deepEqual(insideHints(aimed,{type,level:3}),{position:true,velocity:true})
    assert.equal(insideHints(aimed,{type,level:2}).velocity,false)
    assert.equal(insideHints({...aimed,vz:0},{type,level:3}).velocity,false)
    for (const scale of [20,50]) {
      const g=hintGeometry({cx:200,cy:100,scale},s,type)
      assert.deepEqual(g.start,[200+p.x*scale,100,.15*scale,.12*scale])
      assert.deepEqual(g.origin,[200+s.x*scale,100-s.z*scale])
      const [x,y]=g.origin
      const centre=g.tip(0).map((v,i)=>(v+g.tip(Math.PI)[i])/2)
      assert.ok(Math.abs(centre[0]-x-scale*arrowScale*guide.vx)<1e-10)
      assert.ok(Math.abs(centre[1]-y+scale*arrowScale*guide.vz)<1e-10)
    }
  })
}

test('the 2:1 figure eight and core examples earn no bonuses',()=>{
  const eight={...parents.banana,x:4.594643152,vx:-4.849e-7,vz:.159161043}
  const sample=identify(section(eight,24))
  assert.ok(Math.abs(sample.ratio-2)<.01)
  assert.equal(sample.quadrant,false)
  assert.equal(classify(eight).type,null)
  for(const key in targets) assert.equal(classify(targetStar(key)).type,null)
})
