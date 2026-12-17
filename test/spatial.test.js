import test from 'node:test'
import assert from 'node:assert/strict'
import * as sphere from '../src/plummer.js'
import * as disc from '../src/miyamoto-nagai.js'
import { step, energy, angularMomentumVector } from '../src/physics.js'

const initial = { x: 1.7, y: -0.3, z: 0.4, vx: 0.1, vy: 0.5, vz: 0.24 }

for (const field of [sphere, disc]) {
  const name = field === sphere ? 'Plummer' : 'Miyamoto–Nagai'
  test(name + ' force is the negative 3D potential gradient', () => {
    const point = [initial.x, initial.y, initial.z]
    const { ax, ay, az } = field.acceleration(...point)
    // Centred finite difference balances O(h²) and machine epsilon / h.
    const h = 1e-5
    for (const [i, a] of [ax, ay, az].entries()) {
      const plus = [...point], minus = [...point]
      plus[i] += h
      minus[i] -= h
      const derivative = (field.potential(...plus) - field.potential(...minus))/(2*h)
      assert.ok(Math.abs(a + derivative) < 1e-9)
    }
  })

  test(name + ' inclined orbit conserves energy and symmetry components', () => {
    const star = { ...initial }
    const E = energy(star, field)
    const L = angularMomentumVector(star)
    const dt = 0.01
    let crossed = false
    for (let n = 0; n < 30000; n++) {
      step(star, dt, field)
      if (star.z < 0) crossed = true
      // The disc's shortest vertical time scale is sqrt(b/(a+b)) at the centre.
      const frequencySquared = field === sphere ? 1 : 5
      assert.ok(Math.abs(energy(star, field)/E - 1) < frequencySquared*dt**2)
      const current = angularMomentumVector(star)
      // Only the symmetry-axis component is invariant for the disc.
      for (let i = field === sphere ? 0 : 2; i < 3; i++) {
        assert.ok(Math.abs(current[i] - L[i]) < 1e-12)
      }
    }
    assert.ok(crossed)
  })
}

test('inclined leapfrog is second order in all six coordinates together', () => {
  function run(n) {
    const star = { ...initial }
    for (let i = 0; i < n; i++) step(star, 8/n, disc)
    return star
  }
  function distance(a, b) {
    return Math.hypot(...Object.keys(a).map(k => a[k]-b[k]))
  }
  const mid = run(800)
  const ratio = distance(run(400), mid)/distance(mid, run(1600))
  assert.ok(Math.abs(ratio - 4) < 0.04)
})

test('the default disc and Plummer sphere agree for planar launches', () => {
  const planar = { x: 1.2, y: -0.5, vx: 0.1, vy: 0.4 }
  const spatial = { ...planar, z: 0, vz: 0 }
  for (let i = 0; i < 2000; i++) {
    step(planar, 0.01, sphere)
    step(spatial, 0.01, disc)
  }
  // The fields sum squared lengths in different orders, allowing roundoff.
  for (const key of Object.keys(planar)) assert.ok(Math.abs(spatial[key]-planar[key]) < 1e-12)
  assert.equal(spatial.z, 0)
  assert.equal(spatial.vz, 0)
})
