import { orbitRecord, trajectory } from './collection.js'
import { examples } from './catalogue.js'
import { coreTargets, targetStar } from './spatial-catalogue.js'
import { targets3 } from './level3.js'
import { projection } from './projection.js'
import { galaxyGlow, shapeTransform, visualAxisY, particles } from './galaxy.js'
import { parameters } from './miyamoto-nagai.js'

const palette = ['#ffc66d','#74e7ff','#f399d6']
const demos = new Map()

// Demonstrations are never passed to the discovery or persistence handlers.
export function representatives(level) {
  if (!demos.has(level)) {
    const families = [null, examples, coreTargets, targets3][level]
    const records = Object.keys(families).map(type => {
      // The card's very compact meridional box disappears against the
      // core at a common scale. This launch spans more of the same plane.
      let initial
      if (level===1) initial=examples[type].star
      else if (level===3) initial=targets3[type].launch
      else if (type==='box') initial={x:.8,y:0,z:.6,vx:.1,vy:0,vz:.02}
      else initial=targetStar(type)
      return orbitRecord(level,type,initial)
    })
    demos.set(level,records)
  }
  return demos.get(level)
}

export function prepareScene(records) {
  const level = records[0].level
  let extent = 0
  const orbits = records.map((record,i) => {
    if (level!==record.level) throw Error('A scene needs one galaxy')
    const points = trajectory(record)
    for (const p of points) extent=Math.max(extent,Math.hypot(p.x,p.y,p.z))
    const {steps,dt,stride}=record.integration
    return {points, duration:steps*dt, interval:dt*stride, color:palette[i]}
  })
  return {level,orbits,extent}
}

// A replay fades out and restarts. Never join the ends of an open orbit.
export function sampleOrbit(orbit,time) {
  const {points,duration,interval}=orbit
  const t=time%duration
  const i=Math.min(points.length-2,Math.floor(t/interval))
  const f=(t-i*interval)/Math.min(interval,duration-i*interval)
  const a=points[i], b=points[i+1]
  return {i,alpha:Math.min(1,t/.35,(duration-t)/.35),
    point:{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f}}
}

export function cloud(g,level,project,size) {
  const thickness=level===1 ? 1 : parameters.b/(parameters.a+parameters.b)
  const amount=level===3 ? 1 : 0
  const axisY=visualAxisY(amount)
  g.save()
  shapeTransform(g,project,thickness,amount)
  g.fillStyle=galaxyGlow(g,size*(level===1 ? 1.05 : 1.55),true)
  g.fillRect(-size,-size,2*size,2*size)
  g.restore()
  g.fillStyle='#eee6ff59'
  const scale=size*(level===1 ? .13 : .21)
  for (let i=0;i<1800;i++) {
    const {x,y,z,size:diameter}=particles[i]
    const p=project({x,y:y*axisY,z:z*thickness})
    g.fillRect(p.x*scale,-p.y*scale,diameter*.76,diameter*.76)
  }
}

function drawOrbit(g,orbit,project,scale,time,group) {
  const {points,interval,color}=orbit
  const {i,point,alpha}=sampleOrbit(orbit,time)
  const head=project(point)
  const x=head.x*scale, y=-head.y*scale
  // Show a short bright wake over a quieter reference path. A moving
  // window keeps the three simultaneous trajectories individually legible.
  const length=group ? Math.min(points.length,Math.floor(19/interval)) : points.length
  const start=Math.max(0,Math.min(points.length-length,i-Math.floor(length*.72)))
  const stride=Math.ceil(length/1100)
  g.strokeStyle=color
  g.lineJoin=g.lineCap='round'
  g.globalAlpha=group ? .56*alpha : .67
  g.lineWidth=group ? 1.1 : 1.45
  g.beginPath()
  for(let j=start;j<start+length;j+=stride) {
    const p=project(points[j])
    g.lineTo(p.x*scale,-p.y*scale)
  }
  g.stroke()
  g.globalAlpha=alpha
  g.lineWidth=group ? 1.8 : 2.5
  g.shadowColor=color
  g.shadowBlur=6
  g.beginPath()
  for(let j=Math.max(0,i-Math.round(1.7/interval));j<=i;j++) {
    const p=project(points[j])
    g.lineTo(p.x*scale,-p.y*scale)
  }
  g.lineTo(x,y)
  g.stroke()
  const radius=group ? 3.2 : 4
  g.fillStyle=color
  g.strokeStyle='#17132996'
  g.lineWidth=1.2
  g.beginPath()
  g.arc(x,y,radius,0,Math.PI*2)
  g.fill()
  g.stroke()
  g.shadowBlur=0
  g.fillStyle='#fffbea'
  g.beginPath()
  g.arc(x,y,radius*.58,0,Math.PI*2)
  g.fill()
  g.globalAlpha=1
}

function paint(canvas,scene,seconds) {
  const w=canvas.clientWidth,h=canvas.clientHeight
  const size=Math.min(w,h)
  if (!size) return
  const ratio=Math.min(2,devicePixelRatio)
  if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
    canvas.width=Math.round(w*ratio)
    canvas.height=Math.round(h*ratio)
  }
  const g=canvas.getContext('2d')
  g.setTransform(ratio,0,0,ratio,w*ratio/2,h*ratio/2)
  g.clearRect(-w/2,-h/2,w,h)
  const {level,extent,orbits}=scene
  const yaw=level===2 ? .72*Math.sin(seconds*.18+.5) : seconds*.14-.62
  const tilt=level===2 ? 1.17+.12*Math.sin(seconds*.19) : .69+.38*Math.sin(seconds*.18)
  const project=level===1 ? projection(0,0) : projection(yaw,tilt)
  cloud(g,level,project,size)
  const scale=size*.44/extent
  orbits.forEach((orbit,i)=>{
    const time=seconds*1.65+orbit.duration*[.16,.41,.69][i]
    drawOrbit(g,orbit,project,scale,time,orbits.length>1)
  })
}

// One active player per open dialog. No animation work while hidden,
// paused, or outside the scroll viewport.
let motionPreference
export function player(control) {
  const painters=new Map()
  const visible=new Set()
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let paused=motionPreference ?? motion.matches
  let seconds=0,last=0,frame
  function tick(now) {
    if (now-last>=1000/30) {
      if (last) seconds+=Math.min(.1,(now-last)/1000)
      last=now
      for (const canvas of visible) painters.get(canvas)(seconds)
    }
    frame=requestAnimationFrame(tick)
  }
  function schedule() {
    cancelAnimationFrame(frame)
    last=0
    if (!document.hidden && !paused && visible.size) frame=requestAnimationFrame(tick)
    control.textContent=paused ? 'Play motion' : 'Pause motion'
  }
  const observer=new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (!painters.has(target)) continue
      if (isIntersecting) {
        visible.add(target)
        painters.get(target)(seconds)
      } else visible.delete(target)
    }
    schedule()
  })
  const resize=new ResizeObserver(entries=>{
    for (const {target} of entries) if (visible.has(target)) painters.get(target)(seconds)
  })
  function preference() { motionPreference=undefined; paused=motion.matches; schedule() }
  motion.addEventListener('change',preference)
  document.addEventListener('visibilitychange',schedule)
  control.onclick=()=>{ paused=!paused; motionPreference=paused; schedule() }
  schedule()
  return {
    get paused() { return paused },
    add(canvas,records) {
      const scene=prepareScene(records)
      this.addPainter(canvas,(node,time)=>paint(node,scene,time))
    },
    remove(canvas) {
      observer.unobserve(canvas)
      resize.unobserve(canvas)
      visible.delete(canvas)
      painters.delete(canvas)
      schedule()
    },
    redraw(canvas) {
      if (painters.has(canvas)) painters.get(canvas)(seconds)
    },
    addPainter(canvas,draw) {
      painters.set(canvas,time=>draw(canvas,time))
      observer.observe(canvas)
      resize.observe(canvas)
      if (visible.has(canvas)) painters.get(canvas)(seconds)
    },
    stop() {
      cancelAnimationFrame(frame)
      visible.clear()
      painters.clear()
      observer.disconnect()
      resize.disconnect()
      motion.removeEventListener('change',preference)
      document.removeEventListener('visibilitychange',schedule)
      control.onclick=null
    }
  }
}
