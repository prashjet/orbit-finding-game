import { parents } from './resonance.js'
import { arrowScale } from './projection.js'

export const startRadius = {x:.15,z:.12}

// Local fits to the successful four-coordinate perturbations. A shift in
// launch position tilts and translates the useful band of velocities.
export function velocityGuide(type, initial) {
  const parent=parents[type]
  const x=Math.max(-startRadius.x,Math.min(startRadius.x,initial.x-parent.x))
  const z=Math.max(-startRadius.z,Math.min(startRadius.z,initial.z-parent.z))
  const fish=type==='fish'
  const u=fish ? .18*x-.43*z : 0
  const v=fish
    ? .008-.45*x+.72*z+1.13*u-.27*x*x-1.6*z*z-1.3*u*u+.5*x*z-x*u-.27*z*u
    : -.027*x+.293*z-.10*x*x-3.13*z*z+.42*x*z
  return {
    vx:parent.vx+u, vz:parent.vz+v,
    slope:fish ? 1.13-2.6*u-x-.27*z : .27-.14*x+1.08*z,
    halfWidth:fish ? .048 : .085, halfHeight:fish ? .033 : .023
  }
}

// a,b belong to a unit disc. Shear the ellipse along the fitted ridge.
export function guidedVelocity(guide,a,b) {
  const dx=guide.halfWidth*a
  return {vx:guide.vx+dx,vz:guide.vz+guide.slope*dx+guide.halfHeight*b}
}

function startEllipse({cx,cy,scale},type) {
  const parent=parents[type]
  return [cx+parent.x*scale,cy-parent.z*scale,startRadius.x*scale,startRadius.z*scale]
}

export function hintGeometry(view,initial,type) {
  const {cx,cy,scale}=view
  const guide=velocityGuide(type,initial)
  const x=cx+initial.x*scale, y=cy-initial.z*scale
  const length=scale*arrowScale
  return {
    start:startEllipse(view,type),
    origin:[x,y], angle:-Math.atan2(guide.vz,guide.vx),
    radius:length*Math.hypot(guide.vx,guide.vz),
    tip(t) {
      const {vx,vz}=guidedVelocity(guide,Math.cos(t),Math.sin(t))
      return [x+length*vx,y-length*vz]
    }
  }
}

// A thin patch may fit entirely beneath the handle on small screens.
export function insideHints(initial,hint) {
  const parent=parents[hint.type]
  const position=Math.hypot((initial.x-parent.x)/startRadius.x,initial.z/startRadius.z)<=1
  const guide=velocityGuide(hint.type,initial)
  const dx=initial.vx-guide.vx
  const dz=initial.vz-guide.vz-guide.slope*dx
  const velocity=hint.level>=3 && Math.hypot(dx/guide.halfWidth,dz/guide.halfHeight)<=1
  return {position,velocity}
}

export function paintHints(view,initial,hint) {
  const g=view.g
  const {origin,angle,radius,tip}=hintGeometry(view,initial,hint.type)
  g.save()
  function region(color) {
    g.fillStyle=color+'38'
    g.strokeStyle=color
    g.lineWidth=1.5
    g.fill()
    g.stroke()
  }
  if (hint.level>=2) {
    g.beginPath()
    g.moveTo(...origin)
    g.arc(...origin,radius*1.14,angle-.34,angle+.34)
    g.closePath()
    region('#abf5ff')
  }
  if (hint.level>=3) {
    g.beginPath()
    for(let i=0;i<=48;i++) g.lineTo(...tip(i*2*Math.PI/48))
    g.closePath()
    region('#73ffd8')
  }
  g.restore()
}

// Draw above the glowing star and handles so the small target stays visible.
export function paintStart(view,type) {
  const g=view.g
  const start=startEllipse(view,type)
  g.save()
  g.beginPath()
  g.ellipse(...start,0,0,2*Math.PI)
  g.fillStyle='#ff339c99'
  g.fill()
  // Dark keyline keeps the pink outline distinct over the bright core.
  g.strokeStyle='#270925'
  g.lineWidth=4
  g.stroke()
  g.strokeStyle='#ff79c6'
  g.lineWidth=2
  g.stroke()
  g.restore()
}
