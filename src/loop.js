// Display time only. All positions, including the ends of a replay,
// come from samples of the original orbit in its own gravitational field.
import { sampleOrbit } from './showcase.js'

export const fps=30
const tau=2*Math.PI
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const metrics=new WeakMap()

export function pathMetrics(orbit) {
  const {points,interval,duration}=orbit
  if (metrics.has(points)) return metrics.get(points)
  const arc=new Float64Array(points.length)
  let extent=0
  for (let i=1;i<points.length;i++) {
    arc[i]=arc[i-1]+distance(points[i-1],points[i])
    extent=Math.max(extent,distance(points[0],points[i]))
  }
  // Require a return in position AND velocity, not just a crossing.
  // Allow the sampling error of one step on a nearly periodic path.
  function velocity(i) {
    const a=points[Math.max(0,i-1)], b=points[Math.min(i+1,points.length-1)]
    const dt=Math.min((i+1)*interval,duration)-Math.max(0,i-1)*interval
    return {x:(b.x-a.x)/dt,y:(b.y-a.y)/dt,z:(b.z-a.z)/dt}
  }
  const v=velocity(0)
  const meanSpeed=arc.at(-1)/duration
  let period=0
  for(let i=2;i<points.length;i++) {
    if (arc[i]<extent*1.95 || distance(points[i],points[0])>extent*.0025) continue
    if (distance(velocity(i),v)>.015*meanSpeed) continue
    period=Math.min(i*interval,duration)
    break
  }
  const closed=Boolean(period && distance(points.at(-1),points[0])<=extent*.0025 &&
    distance(velocity(points.length-1),v)<=meanSpeed*.015)
  const result={arc,period,closed}
  metrics.set(points,result)
  return result
}

export function taper(fraction) {
  return smooth(Math.min(fraction,1-fraction)/.08)
}

export function loopPlan(scene,style) {
  const rate=1.65*style.speed
  const turn=style.rotate && style.spin>=24
  let seconds=turn ? 360/style.spin : 10
  // Prefer a whole number of periods if close to the target duration.
  if (!turn) {
    const period=scene.orbits.map(o=>pathMetrics(o).period).find(Boolean)
    if (period) {
      const match=Math.round(seconds*rate/period)*period/rate
      if (match>=8 && match<=13) seconds=match
    }
  }
  const frames=Math.round(seconds*fps)
  seconds=frames/fps
  const tracks=scene.orbits.map((orbit,i)=>{
    const {period}=pathMetrics(orbit)
    const span=rate*seconds
    const cycles=period ? Math.round(span/period) : 0
    const periodic=cycles>0 && Math.abs(cycles*period/span-1)<.1
    // Put the invisible restart inside the clip, away from the join.
    // Different stars reset at different times and never need a shared period.
    const phase=[.23,.54,.79][i]
    const start=Math.max(0,orbit.duration-span)*[.18,.43,.65][i]
    return {phase,start,span:periodic ? period*cycles : span,period:periodic ? period : 0}
  })
  return {frames,seconds,turn,tracks}
}

export function cameraAngle(plan,style,time) {
  if (!style.rotate) return style.yaw
  const phase=time/plan.seconds
  if (plan.turn) return style.yaw+360*phase
  // Rounded triangular sweep. Its peak angular speed is the chosen speed.
  const wave=Math.asin(.94*Math.sin(tau*phase))/.94
  return style.yaw+style.spin*plan.seconds/tau*wave
}

export function movingStar(orbit,plan,index,time) {
  const {phase,start,span,period}=plan.tracks[index]
  const u=(time/plan.seconds+phase)%1
  const t=(start+u*span)%(period || orbit.duration)
  const sample=sampleOrbit(orbit,t)
  // Fade on either side of *both* the selected interval and data endpoints.
  const edge=Math.min(u,1-u,t/span,(orbit.duration-t)/span)
  sample.alpha=period ? 1 : smooth(edge*plan.seconds/.45)
  return sample
}
