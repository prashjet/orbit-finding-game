import test from 'node:test'
import assert from 'node:assert/strict'
import { step } from '../src/physics.js'
import * as disc from '../src/miyamoto-nagai.js'
import { projection, edit, arrowScale, planar, projectedAxes } from '../src/projection.js'

const initial = { x: 1, y: 2, z: 3, vx: 0.1, vy: 0.2, vz: 0.3 }
const start = { x: 0, y: 0 }
const end = { x: arrowScale, y: -arrowScale }

test('face-on and edge-on projections share x and leave the state untouched', () => {
  const copy = { ...initial }
  assert.deepEqual(projection(0, 0)(initial), { x: 1, y: 2 })
  assert.deepEqual(projection(0, Math.PI/2)(initial), { x: 1, y: 3 })
  assert.deepEqual(initial, copy)
})

for (const axis of ['y', 'z']) {
  test('x-' + axis + ' handle edits preserve perpendicular components', () => {
    const moved = edit(initial, axis, 'position', start, end)
    assert.deepEqual(moved, { ...initial, x: initial.x + end.x, [axis]: initial[axis] + end.y })
    const v = 'v' + axis
    const aimed = edit(initial, axis, 'velocity', start, end)
    assert.deepEqual(aimed, { ...initial, vx: initial.vx+1, [v]: initial[v]-1 })
    const fresh = edit(initial, axis, 'new', start, end)
    assert.deepEqual(fresh, { ...initial, x: 0, [axis]: 0, vx: 1, [v]: -1 })
  })
}

test('positive axes follow yaw and tilt with physical up opposite canvas down', () => {
  const close = (point, x, y) => assert.ok(Math.hypot(point.x-x, point.y-y) < 1e-14)
  const face = projectedAxes(projection(0, 0))
  close(face.x, 1, 0)
  close(face.y, 0, 1)
  close(face.z, 0, 0)
  const edge = projectedAxes(projection(0, Math.PI/2))
  close(edge.x, 1, 0)
  close(edge.y, 0, 0)
  close(edge.z, 0, 1)
  const rotated = projectedAxes(projection(Math.PI/2, -Math.PI/4))
  close(rotated.x, 0, Math.SQRT1_2)
  close(rotated.y, -1, 0)
  close(rotated.z, 0, -Math.SQRT1_2)
})

test('orbit, arrow and triad use the same orthographic basis', () => {
  const project = projection(1.7, 0.83)
  const basis = projectedAxes(project)
  const p = project(initial)
  const v = project({ x: initial.vx, y: initial.vy, z: initial.vz })
  const tip = project({
    x: initial.x + arrowScale*initial.vx,
    y: initial.y + arrowScale*initial.vy,
    z: initial.z + arrowScale*initial.vz
  })
  for (const axis of ['x', 'y']) {
    const expected = initial.x*basis.x[axis] + initial.y*basis.y[axis] + initial.z*basis.z[axis]
    assert.ok(Math.abs(p[axis]-expected) < 1e-14)
    assert.ok(Math.abs(tip[axis] - p[axis] - arrowScale*v[axis]) < 1e-14)
  }
})

test('a carried launch stays planar until an edge-on velocity edit', () => {
  const original = { x: -1.5, y: 0.4, vx: 0.1, vy: -0.5 }
  const launch = planar(original)
  assert.deepEqual(launch, { ...original, z: 0, vz: 0 })
  const star = { ...launch }
  for (let i = 0; i < 5000; i++) {
    step(star, 0.01, disc)
    assert.equal(star.z, 0)
    assert.equal(star.vz, 0)
  }
  const lifted = edit(launch, 'z', 'velocity', start, { x: 0, y: 0.6 })
  assert.deepEqual(lifted, { ...launch, vz: 0.25 })
  step(lifted, 0.01, disc)
  assert.ok(lifted.z > 0)
  assert.equal(launch.vz, 0)
})
