import { step, energy, angularMomentum } from './physics.js'
import * as disc from './miyamoto-nagai.js'

// Provisional morphology cuts. Gaps deliberately leave borderline launches open.
export const limits = {
  maxPlaneLz: .08, minTubeLz: .16, maxThickness: .20,
  maxFlatHeight: .075, minHeight: .14, minHorizontal: .15,
  minTurns: 2, minLoopWinding: .85, maxBoxWinding: .32,
  minBoxTravel: 2, maxBoxApproach: .15, gridSize: 24, minCoverage: .38,
  periods: 6, maxTime: 120, step: .01, stride: 4
}

// In the equator the field is Plummer with core length a+b.
// q = (a+b)/sqrt(R²+(a+b)²) gives a unique circular orbit at energy E.
export function circular(E) {
  const { a, b, GM } = disc.parameters
  const length = a+b
  let lo = 0, hi = 1
  for (let i=0; i<54; i++) {
    const q = (lo+hi)/2
    if (q+q**3 < -2*E*length/GM) lo = q
    else hi = q
  }
  return {
    momentum: Math.sqrt(GM*length/hi)*(1-hi*hi),
    period: 2*Math.PI*Math.sqrt((length/hi)**3/GM)
  }
}

export function classifySpatial(m, cuts = limits) {
  if (!(m.E < 0) || m.lz == null) return null
  if (m.lz >= cuts.minTubeLz && m.azimuth >= cuts.minTurns) {
    if (m.height <= cuts.maxFlatHeight) return 'equatorial'
    if (m.height >= cuts.minHeight) return 'tube'
  }
  if (m.lz <= cuts.maxPlaneLz && m.thickness <= cuts.maxThickness &&
      m.height >= cuts.minHeight && m.horizontal >= cuts.minHorizontal) {
    if (m.winding >= cuts.minLoopWinding && m.turns >= cuts.minTurns) return 'loop'
    if (m.winding <= cuts.maxBoxWinding && m.travel >= cuts.minBoxTravel &&
        m.approach <= cuts.maxBoxApproach && m.coverage >= cuts.minCoverage) return 'box'
  }
  return null
}

const turn = 2*Math.PI

// Advance a private copy once per launch. Keep the samples for the discovery card.
export function analyseSpatial(initial, cuts = limits) {
  const E = energy(initial, disc)
  const { a, b, GM } = disc.parameters
  if (!(E < 0 && E > -GM/(a+b))) return { E, type: null, points: [] }
  const { momentum, period } = circular(E)
  if (!momentum) return { E, type: null, points: [] }
  const lz = Math.abs(angularMomentum(initial))/momentum
  const s = { ...initial }
  const points = []
  let xx=0, xy=0, yy=0, zz=0, azimuth=0
  const steps = Math.ceil(Math.min(cuts.maxTime, period*cuts.periods)/cuts.step)
  for (let i=0; i<=steps; i++) {
    if (i%cuts.stride === 0) {
      const {x,y,z} = s
      xx+=x*x
      xy+=x*y
      yy+=y*y
      zz+=z*z
      const p = points.at(-1)
      if (p) azimuth += Math.atan2(p.x*y-p.y*x, p.x*x+p.y*y)
      points.push({x,y,z})
    }
    if (i<steps) step(s,cuts.step,disc)
  }

  // Major direction of the uncentred horizontal second moment. The fitted
  // vertical plane must contain the symmetry axis, even for an offset arc.
  const angle = .5*Math.atan2(2*xy,xx-yy)
  const c = Math.cos(angle), d = Math.sin(angle)
  let residual=0, signed=0, travel=0, near=Infinity, far=0
  let u0, z0, umax=0, zmax=0
  for (const {x,y,z} of points) {
    const u = c*x+d*y
    umax = Math.max(umax,Math.abs(u))
    zmax = Math.max(zmax,Math.abs(z))
    residual += (c*y-d*x)**2
    const radius2 = u*u+z*z
    near = Math.min(near,radius2)
    far = Math.max(far,radius2)
    if (u0 !== undefined) {
      const delta = Math.atan2(u0*z-z0*u,u0*u+z0*z)
      signed += delta
      travel += Math.abs(delta)
    }
    u0=u
    z0=z
  }
  // Exclude thin retracing curves with low net winding. Scale each axis
  // separately so this measures filling rather than aspect ratio.
  let coverage = 0
  if (umax && zmax) {
    const n = cuts.gridSize
    const cells = new Uint8Array(n*n)
    const bin = t => Math.round((t+1)*(n-1)/2)
    for (const {x,y,z} of points) {
      cells[bin((c*x+d*y)/umax)*n + bin(z/zmax)] = 1
    }
    coverage = cells.reduce((sum,value) => sum+value,0)/(n*n)
  }
  const result = {
    E, lz, period, points, angle, coverage,
    azimuth: lz ? Math.abs(azimuth)/turn : 0,
    height: Math.sqrt(zz/(xx+yy+zz)),
    horizontal: Math.sqrt((xx+yy)/(xx+yy+zz)),
    thickness: xx+yy ? Math.sqrt(residual/(xx+yy)) : 1,
    turns: Math.abs(signed)/turn, travel: travel/turn,
    winding: travel ? Math.abs(signed)/travel : 0,
    approach: far ? Math.sqrt(near/far) : 1
  }
  // Treat a release with no velocity as a drop, even if it later accelerates.
  const atRest = initial.vx === 0 && initial.vy === 0 && initial.vz === 0
  result.type = atRest ? null : classifySpatial(result,cuts)
  return result
}
