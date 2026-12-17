import test from 'node:test'
import assert from 'node:assert/strict'
import * as field from '../src/plummer.js'
import { step, energy, angularMomentum } from '../src/physics.js'

test('Plummer force vanishes at the centre and points inward', () => {
  for (const [x, y, denominator] of [[0, 0, 1], [1, -2, Math.sqrt(216)], [-3, 4, 26*Math.sqrt(26)]]) {
    const { ax, ay } = field.acceleration(x, y)
    assert.ok(Math.abs(ax + x/denominator) < 1e-15)
    assert.ok(Math.abs(ay + y/denominator) < 1e-15)
  }
})

test('circular orbit at unit radius stays circular over ten periods', () => {
  const omega = 2**(-0.75)
  const star = { x: 1, y: 0, vx: 0, vy: omega }
  const dt = 0.01
  for (let i = 0; i < 10*2*Math.PI/omega/dt; i++) {
    step(star, dt, field)
    // Radial oscillations should be at most of order (omega dt)^2.
    assert.ok(Math.abs(Math.hypot(star.x, star.y) - 1) < (omega*dt)**2)
  }
})

function eccentricStar() {
  return { x: 2, y: 0, vx: 0, vy: 0.3 }
}

test('eccentric orbit has bounded relative energy error', () => {
  const star = eccentricStar()
  const initial = energy(star, field)
  const dt = 0.01
  for (let i = 0; i < 50000; i++) {
    step(star, dt, field)
    // Second order relative to the unit core dynamical time.
    assert.ok(Math.abs(energy(star, field)/initial - 1) < dt**2)
  }
})

test('central kicks and free drifts conserve angular momentum to roundoff', () => {
  const star = eccentricStar()
  for (let i = 0; i < 50000; i++) {
    step(star, 0.01, field)
    assert.ok(Math.abs(angularMomentum(star) - 0.6) < 1e-12)
  }
})

test('halving dt reduces final state differences by a factor of four', () => {
  function integrate(n) {
    const star = eccentricStar()
    for (let i = 0; i < n; i++) step(star, 5/n, field)
    return star
  }
  function distance(a, b) {
    return Math.hypot(a.x-b.x, a.y-b.y, a.vx-b.vx, a.vy-b.vy)
  }
  const medium = integrate(500)
  const ratio = distance(integrate(250), medium) / distance(medium, integrate(1000))
  assert.ok(Math.abs(ratio - 4) < 0.04, 'Allow 1% for higher-order terms')
})
