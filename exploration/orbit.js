import { step, energy } from '../src/physics.js'
import * as field from '../src/miyamoto-nagai.js'

export const limit = E => Math.sqrt(E**-2 - 1)
export const vmax = (E, x) => Math.sqrt(Math.max(0, 2*(E-field.potential(x,0,0))))

export function launch(E,x,vx) {
  const vz2 = 2*(E-field.potential(x,0,0)) - vx*vx
  if (!(E > -1 && E < 0 && vz2 > 0)) throw Error('Outside the open bound section')
  return {x,y:0,z:0,vx,vy:0,vz:Math.sqrt(vz2)}
}

// An area-uniform sample in signed x,vx by rejection. Use the same seed
// when comparing resolutions, so every pair starts at the same point.
export function sample(E, n, seed=2917) {
  if (!(E > -1 && E < 0 && Number.isInteger(n) && n > 0)) throw Error('Expected -1 < E < 0 and a positive sample size')
  const random = () => (seed = Math.imul(1664525,seed)+1013904223 >>> 0)/2**32
  const starts = []
  while (starts.length < n) {
    const x = (2*random()-1)*limit(E)
    const vx = (2*random()-1)*vmax(E,0)
    if (Math.abs(vx) < vmax(E,x)) starts.push(launch(E,x,vx))
  }
  return starts
}

export function integrate(initial, returns=300, dt=.01, plotReturns=0) {
  if (!(dt > 0 && Number.isInteger(returns) && returns > 0)) throw Error('Invalid step or return count')
  const s = {...initial}
  const E = energy(s,field)
  if (!(E > -1 && E < 0 && s.vz > 0 && s.z === 0 && s.y === 0 && s.vy === 0)) throw Error('Expected a bound upward meridional launch')
  const points = [], path = []
  let maxError = 0, cycles = 0, steps = 0
  const periodScale = 2*Math.PI/(-2*E)**1.5
  const stride = Math.max(1,Math.floor(periodScale/(300*dt)))
  const maxSteps = Math.ceil(returns*(20 + 6*periodScale)/dt)
  while (points.length < returns && steps < maxSteps) {
    const {x,vx,z} = s
    if (points.length < plotReturns && steps%stride === 0) path.push([x,z])
    step(s,dt,field)
    steps++
    maxError = Math.max(maxError,Math.abs(energy(s,field)-E))
    // Count complete x cycles at the downward x zero (phase wrap).
    const wrap = x > 0 && s.x <= 0
    if (z < 0 && s.z >= 0) {
      const t = -z/(s.z-z)
      const X = x+t*(s.x-x), V = vx+t*(s.vx-vx)
      const turns = cycles + (wrap && X <= 0 ? 1 : 0)
      const phase = turns + Math.atan2(X,V)/(2*Math.PI)
      points.push([X,V,phase,(steps-1+t)*dt])
    }
    if (wrap) cycles++
  }
  if (points.length < returns) throw Error('Return limit exceeded')
  return {initial,points,path,maxError,steps}
}
