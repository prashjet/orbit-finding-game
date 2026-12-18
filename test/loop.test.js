import test from 'node:test'
import assert from 'node:assert/strict'
import { settingsFor } from '../src/artwork.js'
import { prepareScene, representatives, sampleOrbit } from '../src/showcase.js'
import { cameraAngle, movingStar, loopPlan, pathMetrics, taper, fps } from '../src/loop.js'

test('taper follows physical distance rather than sample index or projected length',()=>{
  const points=[0,.01,.04,.08,.92,.99,1].map(x=>({x,y:0,z:0}))
  const {arc,closed}=pathMetrics({points,duration:6,interval:1})
  assert.equal(closed,false)
  assert.equal(taper(arc[0]),0)
  assert.equal(taper(arc[2]),.5)
  assert.equal(taper(arc[3]),1)
  assert.ok(Math.abs(taper(arc[1])-taper(arc[5]))<1e-12)
  assert.equal(taper(arc[6]),0)
})

test('circular playback uses whole periods, a position-only crossing does not qualify',()=>{
  const records=representatives(1).slice(0,1)
  const scene=prepareScene(records)
  const orbit=scene.orbits[0]
  const plan=loopPlan(scene,settingsFor(records))
  assert.ok(pathMetrics(orbit).closed)
  assert.equal(plan.tracks[0].span,2*orbit.duration)
  for (let i=0;i<plan.frames;i++) assert.equal(movingStar(orbit,plan,0,i/fps).alpha,1)
  const points=[0,1,2,1,0].map(x=>({x,y:0,z:0}))
  assert.equal(pathMetrics({points,duration:4,interval:1}).period,0)
})

test('star resets on open paths are invisible, and visible samples follow the integrated orbit',()=>{
  const records=representatives(2)
  const scene=prepareScene(records)
  const style=settingsFor(records)
  for(const speed of [.25,1,4]) {
    const plan=loopPlan(scene,{...style,speed})
    scene.orbits.forEach((orbit,i)=>{
      const {phase,span,start}=plan.tracks[i]
      const reset=(1-phase)*plan.seconds
      for(const dt of [-.001,0,.001]) assert.ok(movingStar(orbit,plan,i,reset+dt).alpha<.0001)
      for (let j=0;j<plan.frames;j++) {
        const t=j/fps
        const elapsed=start+((t/plan.seconds+phase)%1)*span
        const star=movingStar(orbit,plan,i,t)
        assert.deepEqual(star.point,sampleOrbit(orbit,elapsed%orbit.duration).point)
      }
    })
  }
})

test('single and mixed loops meet in position, velocity and opacity without a duplicated last frame',()=>{
  for(const level of [1,2,3]) for(const count of [1,3]) {
    const records=representatives(level).slice(0,count)
    const scene=prepareScene(records)
    for(const spin of [0,1,8,23,24,31,36]) {
      const style={...settingsFor(records),rotate:!!spin,spin}
      const plan=loopPlan(scene,style)
      const t=plan.seconds
      assert.equal(t,plan.frames/fps)
      assert.ok(t>=8 && t<=15)
      const angle=time=>cameraAngle(plan,style,time)
      const last=(plan.frames-1)/fps
      assert.ok(last<t)
      assert.ok(Math.abs(angle(t)-angle(0)-(plan.turn?360:0))<1e-9)
      assert.ok(Math.abs((angle(t)-angle(last))-(angle(1/fps)-angle(0)))<1e-8)
      for(const [i,orbit] of scene.orbits.entries()) {
        const at=time=>movingStar(orbit,plan,i,time)
        assert.ok(Math.abs(at(0).alpha-at(t).alpha)<1e-8)
        for(const key of ['x','y','z']) assert.ok(Math.abs(at(0).point[key]-at(t).point[key])<1e-8)
        assert.notDeepEqual(at(last).point,at(0).point)
      }
    }
  }
})
