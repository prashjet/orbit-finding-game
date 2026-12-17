import { step, energy, angularMomentum } from './physics.js'
import * as disc from './miyamoto-nagai.js'

export const parents = {
  banana: { x:.667683, y:0, z:0, vx:.521352, vy:0, vz:.437621 },
  fish: { x:.474813, y:0, z:0, vx:.610130, vy:0, vz:.913470 }
}

// Signed horizontal coordinate in any exactly meridional plane.
function *crossings(initial, returns, h, budget, adaptive) {
  const phi = initial.x || initial.y ? Math.atan2(initial.y,initial.x) : Math.atan2(initial.vy,initial.vx)
  const c=Math.cos(phi), s=Math.sin(phi)
  const star={...initial,x:c*initial.x+s*initial.y,vx:c*initial.vx+s*initial.vy,y:0,vy:0}
  const points=[]
  let turns=0
  for (let i=0; i<budget && points.length<returns; i++) {
    const {x,vx,z}=star
    step(star,h,disc)
    const wrap=x>0 && star.x<=0
    if (z<0 && star.z>=0) {
      const t=-z/(star.z-z)
      const u=x+t*(star.x-x), v=vx+t*(star.vx-vx)
      const phase=turns+(wrap && u<=0 ? 1 : 0)+Math.atan2(u,v)/(2*Math.PI)
      points.push([u,v,phase])
      if (adaptive && points.length%12===0) {
        const r=identify(points)
        // Neither the spread nor a broken sign sequence can recover.
        if ((!r.quadrant || r.bananaWidth>=.25) && r.fishWidth>=.25) return r
        if (points.length>=96 && (r.reversed || r.narrow)) return r
      }
    }
    if (wrap) turns++
    if (adaptive && i%4096===4095) yield

  }
  if (!adaptive) return points
  const result=identify(points)
  if (points.length<returns || !(result.reversed || result.narrow)) result.type=null
  return result
}

// Synchronous fixed-length reference run for calibration scripts only.
export function section(initial, returns, h=.01, budget=1400000) {
  return crossings(initial,returns,h,budget,false).next().value
}

// The animation advances this iterator in slices, discarding it on relaunch.
export function *resonance(initial) {
  if (energy(initial,disc)>=0 || Math.abs(angularMomentum(initial))>1e-12 ||
      (!initial.z && !initial.vz) || (!initial.x && !initial.y && !initial.vx && !initial.vy)) {
    return {type:null,count:0}
  }
  return yield* crossings(initial,240,.01,800000,true)
}

// For m:n locking, each of the m successive crossing groups executes
// n horizontal cycles between visits. Measure drift in unwrapped turns.
function width(points,m,n) {
  let spread=0
  for(let i=0;i<m;i++) {
    let lo=Infinity,hi=-Infinity
    for(let k=i;k<points.length;k+=m) {
      const phase=points[k][2]-(k-i)/m*n
      lo=Math.min(lo,phase)
      hi=Math.max(hi,phase)
    }
    spread=Math.max(spread,hi-lo)
  }
  return spread
}

export function identify(points) {
  const count=points.length
  const bananaWidth=width(points,2,1), fishWidth=width(points,3,2)
  const first=points[0]
  const quadrant=count>0 && points.every(([x,v],k)=>
    x*first[0]*(-1)**k>0 && x*v*first[0]*first[1]>0)
  // The fish has one far crossing and two inner crossings on the other
  // side of the centre with opposing horizontal velocities.
  const groups=[[0,0],[0,0],[0,0]]
  points.forEach(([x,v],i)=>{
    groups[i%3][0]+=x
    groups[i%3][1]+=v
  })
  const [a,b,c]=groups.sort((p,q)=>Math.abs(q[0])-Math.abs(p[0]))
  const fork=a[0]*b[0]<0 && a[0]*c[0]<0 && b[1]*c[1]<0
  const banana=quadrant && bananaWidth<.25
  const fish=fork && fishWidth<.25
  const ratio=count>1 ? (count-1)/(points.at(-1)[2]-first[2]) : null
  // Check that phase librates instead of slowly drifting through a lock.
  const m=bananaWidth<fishWidth?2:3
  let positive=0
  for(let i=m;i<count;i++) {
    if (points[i][2]-points[i-m][2]>m-1) positive++
  }
  const fraction=positive/(count-m)
  const reversed=fraction>.04 && fraction<.96
  const narrow=Math.min(bananaWidth,fishWidth)<.003
  return {reversed,narrow,type: banana?'banana':fish?'fish':null,count,ratio,bananaWidth,fishWidth,quadrant,fork}
}
