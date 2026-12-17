import test from 'node:test'
import assert from 'node:assert/strict'
import { analyse, classify, thresholds } from '../src/classification.js'

test('circularity is one for either direction from the core to large radii', () => {
  for (const x of [1e-10, 0.1, 1, 2, 1e5]) {
    for (const sign of [-1, 1]) {
      const vy = sign*x/(1+x*x)**0.75
      const result = analyse({ x, y: 0, vx: 0, vy })
      assert.ok(Math.abs(result.circularity - 1) < 1e-14)
      assert.equal(result.type, 'circular')
    }
  }
})

test('at circular speed, circularity equals the transverse speed fraction', () => {
  const speed = 2/5**0.75
  for (const [fraction, type] of [[0,'radial'], [0.02,'radial'], [0.6,'rosette'], [0.97,'circular']]) {
    const result = analyse({ x: 2, y: 0, vx: speed*Math.sqrt(1-fraction**2), vy: -speed*fraction })
    assert.ok(Math.abs(result.circularity - fraction) < 1e-14)
    assert.equal(result.type, type)
  }
})

test('rosette includes both exact thresholds', () => {
  const { radial, circular } = thresholds
  assert.equal(classify(-0.4, radial-Number.EPSILON), 'radial')
  assert.equal(classify(-0.4, radial), 'rosette')
  assert.equal(classify(-0.4, circular), 'rosette')
  assert.equal(classify(-0.4, circular+Number.EPSILON), 'circular')
})

test('zero energy escapes, just below zero remains bound', () => {
  for (const vx of [1, 2]) {
    const result = analyse({ x: 0, y: 0, vx, vy: 1 })
    assert.equal(result.type, 'escape')
    assert.equal(result.circularity, null)
  }
  assert.equal(analyse({ x: 0, y: 0, vx: 1-Number.EPSILON, vy: 1 }).type, 'radial')
})

test('only the stationary centre has undefined bound circularity', () => {
  const centre = { x: 0, y: 0, vx: 0, vy: 0 }
  assert.deepEqual(analyse(centre), { E: -1, circularity: null, type: 'stationary' })
  assert.equal(analyse({ ...centre, x: 1 }).type, 'radial')
  assert.equal(analyse({ ...centre, vy: 0.1 }).type, 'radial')
})
