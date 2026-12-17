import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.js'
import {state,measure} from './measure.js'
import * as disc from '../../src/miyamoto-nagai.js'
import {step} from '../../src/physics.js'

const positions=[[0,0,0],[.04,-.03,.01],[-.8,1.1,-.4],[2,0,1.3],[.77,-.32,0]]
test('triaxial force agrees with central numerical derivatives',()=>{
  for(const ay of [0,.2,.4,.5]){
    const f=field(ay)
    for(const p of positions){
      const a=f.acceleration(...p)
      for(const [i,key] of ['ax','ay','az'].entries()){
        const q=[...p],r=[...p],d=1e-6
        q[i]+=d
        r[i]-=d
        // Centred truncation O(d²), cancellation O(machine epsilon/d).
        assert.ok(Math.abs(a[key]+(f.potential(...q)-f.potential(...r))/(2*d))<5e-10)
      }
    }
  }
})
test('zero intermediate flattening recovers Level 2 exactly',()=>{
  const f=field(0)
  for(const p of positions){
    assert.equal(f.potential(...p),disc.potential(...p))
    assert.deepEqual(f.acceleration(...p),disc.acceleration(...p))
    const [x,y,z]=p
    const S=x*x+y*y+z*z+.2**2+.8**2+1.6*Math.sqrt(z*z+.2**2)
    assert.ok(Math.abs(f.potential(...p)+1/Math.sqrt(S))<1e-15)
  }
  const s=state([1,0,.2,0,.45,.12]), t={...s}
  for(let i=0;i<2000;i++){ step(s,.01,f);step(t,.01,disc) }
  assert.deepEqual(s,t)
})
test('principal-plane launches cannot qualify as spatial discoveries',()=>{
  assert.equal(measure([1,0,0,0,.55,0],field(),[8])[0].type,'?')
})

import {examples} from './examples.mjs'
test('the three selected examples retain their labels at half step',()=>{
  for(const [id,type] of [['S1','short'],['L1','long'],['B4','box']]){
    const results=[.01,.005].map(h=>measure(examples[id],field(),[16],h)[0])
    for(const m of results) assert.equal(m.type,type)
    // Peak bounded energy error should decrease quadratically with h.
    assert.ok(results[1].error<.3*results[0].error)
  }
})
test('the box-like counterexample retains its shape while separation grows',()=>{
  const [early,late]=measure([.5,.6,.88,.03,.02,-.01],field(),[16,80])
  assert.equal(early.type,'box')
  assert.equal(late.type,'box')
  assert.ok(early.growth<10)
  assert.ok(late.growth>10)
})
