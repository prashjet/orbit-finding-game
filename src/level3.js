import * as sphere from './plummer.js'
import { step, energy } from './physics.js'
import { field, triaxial } from './triaxial.js'
import { clock, limits } from './triaxial-classification.js'

export const reference = { x:.9,y:0,z:0,vx:0,vy:.576744655,vz:0 }
export const targets3 = {
  short: {
    axis:'z',
    name:'Short-axis tube orbit',
    launch:{x:1.6,y:0,z:0,vx:0,vy:.5,vz:.27},
    hint:'Look face-on. Can you make the star circle the blue z-axis while moving above and below the disc?',
    explanation:'Remember the tube orbit in the flattened galaxy? Here we call it a short-axis tube because the star circles the galaxy’s shortest axis.'
  },
  long: {
    axis:'x',
    name:'Long-axis tube orbit',
    launch:{x:0,y:1.4,z:0,vx:.22,vy:0,vz:.52},
    hint:'Look end-on. Can you make the star circle the red x-axis? Give it some motion along that axis too.',
    explanation:'The star keeps circling around the longest axis instead! Breaking the rotational symmetry of our flattened galaxy has made a new kind of circulation possible.'
  },
  box: {
    name:'Three-dimensional box orbit',
    launch:{x:.53,y:.28,z:.4,vx:.05,vy:.03,vz:0},
    hint:'Move the gold ring a little off centre in all three directions. Try very short arrows, or let gravity start the star from rest.',
    explanation:'The star moves back and forth in three directions, exploring a box-shaped region without circling any one axis.'
  }
}

// Keep at least 20 CSS pixels/unit when the panel has 100 pixels to spare.
// Small panels show five world units across instead of the usual six.
export function editorScale(width,height) {
  const size=Math.min(width,height)
  return Math.max(size/6,Math.min(20,size/5))
}

function track(initial,model,duration) {
  const star={...initial}, path=[initial]
  const steps=Math.round(duration/.01)
  for(let i=1;i<=steps;i++){
    step(star,.01,model)
    if(i%4===0 || i===steps) path.push({x:star.x,y:star.y,z:star.z})
  }
  return {star,path}
}

export function preview3(initial) {
  return track(initial,triaxial,6*clock(energy(initial,triaxial))).path
}

const period = 2*Math.PI*reference.x/reference.vy
const circle = track(reference,field(0),period).path

// The two axisymmetric launches agree in the midplane for these parameters.
export function sphericalReference(fraction) {
  return track(reference,sphere,period*Math.min(1,Math.max(0,fraction)))
}
function smooth(t) {
  const u=Math.min(1,Math.max(0,t))
  return u*u*(3-2*u)
}

// Establish the disc and the new circular orbit before looking down z.
// Reduced motion uses still frames from the same sequence.
export function comparisonTime(elapsed,reduced) {
  if (!reduced) return elapsed
  return [3.8,6.6,10.3,14.7,17,20,23][Math.min(6,Math.floor(elapsed/2.5))]
}

export function comparison(seconds,from,yaw,tilt) {
  const inclined = 1.12
  const introduction = 'Our galaxy is flattened like a disc. Let’s start a new star on a circular orbit.'
  if (seconds < 1.6) {
    const fade = smooth((seconds-.4)/1.2)
    return {
      state:{...from,hint:null,comparison:1-fade,recolour:0,opacity:1-fade,brightness:1-fade},
      yaw:yaw*(1-fade),tilt:tilt+(inclined-tilt)*fade,
      text:introduction
    }
  }

  const face = smooth((seconds-4)/2.2)
  // The squeeze is purely visual. Keep the circular trail and its star
  // frozen for a full second after the new galaxy reaches its final shape.
  const growth = smooth((seconds-7.8)/2.4)
  const guide = smooth((seconds-6.4)/.6)*(1-smooth((seconds-10.6)/.6))
  const relaunched = seconds>=11.2
  let orbit
  if (seconds<3.4) orbit = track(reference,field(0),period*(seconds-1.6)/1.8)
  else if (!relaunched) orbit = {star:reference,path:circle}
  else orbit = track(reference,triaxial,4*period*Math.min(1,(seconds-11.2)/3.4))

  const edge = smooth((seconds-15)/1.5)
  const end = smooth((seconds-18)/1.5)
  const returnView = smooth((seconds-21.5)/1.5)
  const side = Math.PI/2
  let match = null
  if (seconds>=6.2 && seconds<15) match = 'face'
  if (seconds>=16.5 && seconds<18) match = 'edge'
  if (seconds>=19.5 && seconds<21.5) match = 'end'
  return {
    state:{...orbit,initial:reference,previous:circle,comparison:relaunched ? 1 : 0,flatten:1,
      squeezeGuide:guide,triaxial:growth,recolour:0,brightness:1,marker:0,hint:null},
    yaw:-side*end+(side-.6)*returnView,
    tilt:inclined*(1-face)+side*edge+(1.05-side)*returnView,
    match, revealEnd:seconds>=8.25, done:seconds>=23,
    text:seconds<4 ? introduction :
      seconds<7 ? 'Face-on · Viewed from above, the disc looks perfectly circular.' :
      !relaunched ? 'Let’s squeeze the galaxy along the green y-axis. The dashed circle shows its original shape.' :
      seconds<15 ? 'Watch the star launch again. Same starting position. Same starting velocity. Different orbit.' :
      seconds<18 ? 'Edge-on · Looking along the green y-axis, the flat orbit looks like a line.' :
      seconds<21.5 ? 'End-on · Look along the red x-axis. Can you see how the galaxy looks narrower?' :
      'Three views of the same galaxy. Try launching a star out of the flat plane.'
  }
}

export function diagnostics3(m) {
  const lines=['Triaxial · '+(targets3[m.type]?.name ?? 'Unclassified'),'Energy '+m.E.toFixed(5)]
  if(m.steps){
    const vector=a=>a.map(v=>v.toFixed(2)).join('  ')
    lines.push('Window '+limits.window+'T     x / y / z','Sign    '+vector(m.sign),
      'Winding '+vector(m.wind),'Turns   '+vector(m.turns),'Crossings '+m.cross.join(' / '),
      'Thickness '+m.thin.toFixed(3),'Radius '+m.size.toFixed(3),
      'Log growth '+m.growth.toFixed(2),'Max |ΔE/E| '+m.error.toExponential(2))
  }
  return lines.join('\n')
}
