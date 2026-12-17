import { angularMomentum, energy } from './physics.js'
import * as plummer from './plummer.js'

export const thresholds = { radial: 0.05, circular: 0.95 }

export function classify(E, circularity) {
  if (E >= 0) return 'escape'
  if (circularity === null) return 'stationary'
  if (circularity < thresholds.radial) return 'radial'
  if (circularity > thresholds.circular) return 'circular'
  return 'rosette'
}

// For a circular orbit q = 1/sqrt(1+r²), -2E = q + q³.
// Solve for the smaller of q and 1-q to preserve precision at both ends.
function circularMomentum(star, E) {
  const { x, y, vx, vy } = star
  const r2 = x*x + y*y
  const s = Math.sqrt(1 + r2)
  const core = E < -0.5
  // Rationalize 1 - 1/s instead of subtracting nearly equal numbers.
  const target = core ? vx*vx + vy*vy + 2*r2/(s*(s+1)) : -2*E
  let low = 0
  let high = target
  for (let i = 0; i < 55; i++) {
    const m = (low + high)/2
    const value = core ? m*(4 - 3*m + m*m) : m + m**3
    if (value < target) low = m
    else high = m
  }
  const u = core ? high : 1-high
  const q = core ? 1-high : high
  return u*(1+q)/Math.sqrt(q)
}

export function analyse(star) {
  const E = energy(star, plummer)
  let circularity = null
  if (E < 0) {
    const Lcirc = circularMomentum(star, E)
    if (Lcirc > 0) {
      circularity = Math.min(1, Math.abs(angularMomentum(star))/Lcirc)
    }
  }
  return { E, circularity, type: classify(E, circularity) }
}
