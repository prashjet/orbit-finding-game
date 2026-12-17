import test from 'node:test'
import assert from 'node:assert/strict'
import { analyseSpatial, classifySpatial, limits } from '../src/spatial-classification.js'
import { targets, targetStar } from '../src/spatial-catalogue.js'

function rotate(s, angle) {
  const c=Math.cos(angle), d=Math.sin(angle)
  return {...s, x:c*s.x-d*s.y, y:d*s.x+c*s.y, vx:c*s.vx-d*s.vy, vy:d*s.vx+c*s.vy}
}

for (const type of Object.keys(targets)) {
  test(type+' is rotation invariant and stable under timestep refinement', () => {
    const initial = targetStar(type)
    const result = analyseSpatial(initial)
    assert.equal(result.type,type)
    assert.deepEqual(initial,targetStar(type))
    const turned = analyseSpatial(rotate(initial,1.27), {...limits,step:.005,stride:8})
    assert.equal(turned.type,type)
    assert.ok(Math.abs(turned.height-result.height)<.001)
    assert.ok(Math.abs(turned.thickness-result.thickness)<.001)
    assert.equal(analyseSpatial({...initial,vy:-initial.vy,vz:-initial.vz}).type,type)
  })
}

test('small unintended azimuthal speeds preserve vertical-plane discoveries', () => {
  for (const type of ['box','loop']) {
    const s = targetStar(type)
    for (const vy of [-.015,.015]) {
      for (const dvx of [-.01,0,.01]) {
        for (const dvz of [-.01,0,.01]) {
          const trial = rotate({...s, vy, vx:s.vx+dvx, vz:s.vz+dvz},.82)
          const r = analyseSpatial(trial)
          assert.ok(r.lz>0 && r.thickness>0)
          assert.equal(r.type,type)
        }
      }
    }
  }
  const precessing = analyseSpatial({...targetStar('loop'),vy:.04})
  assert.ok(precessing.lz<limits.maxPlaneLz && precessing.thickness>limits.maxThickness)
  assert.equal(precessing.type,null)
})

test('stationary, escaping, axis-only and marginal-height launches earn nothing', () => {
  const origin={x:0,y:0,z:0,vx:0,vy:0,vz:0}
  for (const s of [origin, {...origin,vx:1,vy:1}, {...origin,vz:2}, {...origin,vz:.5},
    {...origin,x:1}, {...origin,x:1,z:.5}, {...targetStar('tube'),vz:.15}]) {
    assert.equal(analyseSpatial(s).type,null)
  }
  assert.equal(analyseSpatial({...origin,vz:2}).points.length,0)
})

test('the surveyed thin periodic parents do not earn box discoveries', () => {
  for (const [x,vx,vz] of [[.667683,.521352,.437621],[.474813,.610130,.913470],[.564678,.355972,.845466]]) {
    assert.equal(analyseSpatial({x,y:0,z:0,vx,vy:0,vz}).type,null)
  }
})

test('thresholds are inclusive with explicit ambiguity gaps', () => {
  const c=limits
  const boundary={
    E:-.4, lz:c.minTubeLz, azimuth:c.minTurns, height:c.maxFlatHeight,
    horizontal:c.minHorizontal, thickness:c.maxThickness, turns:c.minTurns,
    winding:c.minLoopWinding, travel:c.minBoxTravel, approach:c.maxBoxApproach,
    coverage:c.minCoverage
  }
  const tube={...boundary,height:c.minHeight}
  const loop={...tube,lz:c.maxPlaneLz}
  const box={...loop,winding:c.maxBoxWinding}
  for(const [metrics,type] of [[boundary,'equatorial'],[tube,'tube'],[loop,'loop'],[box,'box']])
    assert.equal(classifySpatial(metrics),type)
  const eps=1e-8
  for(const m of [
    {...boundary,height:c.maxFlatHeight+eps}, {...tube,height:c.minHeight-eps},
    {...tube,lz:c.minTubeLz-eps}, {...tube,azimuth:c.minTurns-eps}, {...tube,E:0},
    {...loop,lz:c.maxPlaneLz+eps}, {...loop,turns:c.minTurns-eps},
    {...loop,winding:c.minLoopWinding-eps}, {...box,winding:c.maxBoxWinding+eps},
    {...loop,thickness:c.maxThickness+eps}, {...box,approach:c.maxBoxApproach+eps},
    {...box,travel:c.minBoxTravel-eps}, {...box,coverage:c.minCoverage-eps},
    {...box,horizontal:c.minHorizontal-eps}
  ]) assert.equal(classifySpatial(m),null)
})
