import test from 'node:test'
import assert from 'node:assert/strict'
import {integrate,launch,sample,limit} from './orbit.js'
import {energy} from '../src/physics.js'
import * as disc from '../src/miyamoto-nagai.js'

test('signed section covers both sides and obeys the energy constraint',()=>{
  const E=-.6
  const states=sample(E,100)
  assert.ok(states.some(s=>s.x<0) && states.some(s=>s.x>0))
  for(const s of states){
    assert.ok(s.vz>0 && Math.abs(energy(s,disc)-E)<1e-14)
  }
  assert.throws(()=>launch(E,limit(E)+.01,0))
  assert.throws(()=>sample(0,100))
})

test('banana alternates between two section points and repeats after one x cycle',()=>{
  const s=launch(-.6,.6676833691823291,.5213519225622155)
  for(const h of [.01,.005]){
    const {points,maxError}=integrate(s,40,h)
    assert.equal(points.length,40)
    for(const [k,[x,v,phase,time]] of points.entries()){
      assert.ok(Math.hypot(x-(-1)**(k+1)*s.x,v-(-1)**(k+1)*s.vx)<.0003)
      assert.ok(Math.abs(phase-Math.atan2(s.x,s.vx)/(2*Math.PI)-(k+1)/2)<.0001)
      assert.ok(time>0 && (k===0 || time>points[k-1][3]))
    }
    assert.ok(maxError<h*h)
  }
})
