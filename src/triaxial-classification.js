import {step,energy} from './physics.js'

export const state=([x,y,z,vx,vy,vz])=>({x,y,z,vx,vy,vz})
export const clock=E=>2*Math.PI*(1+(-2*E)**-1.5)
const keys=['x','y','z','vx','vy','vz']

// Square root of the least eigenvalue of <rrᵀ> divided by its trace.
// The fitted plane passes through the force centre.
function thickness([xx,yy,zz,xy,yz,zx]) {
  const trace=xx+yy+zz, q=trace/3
  const a=xx-q,b=yy-q,c=zz-q
  const p=Math.sqrt((a*a+b*b+c*c+2*(xy*xy+yz*yz+zx*zx))/6)
  if (!p) return trace ? 1/Math.sqrt(3) : 0
  const d=(a*b*c+2*xy*yz*zx-a*yz*yz-b*zx*zx-c*xy*xy)/(2*p**3)
  const angle=Math.acos(Math.max(-1,Math.min(1,d)))/3
  return Math.sqrt(Math.max(0,(q+2*p*Math.cos(angle+2*Math.PI/3))/trace))
}

export const limits = {
  window:64, maxTime:5200, minThickness:.13, maxError:.001, radius:3.9,
  tubeSign:.98, tubeWind:.95, minTurns:2,
  boxSign:.80, boxWind:.55, crossings:4
}

export function classify(m, cuts=limits) {
  if (m.thin<cuts.minThickness || m.error>cuts.maxError || m.size>cuts.radius) return '?'
  const axes=[0,1,2].filter(i=>m.sign[i]>=cuts.tubeSign && m.wind[i]>=cuts.tubeWind && m.turns[i]>=cuts.minTurns)
  if (axes.length===1 && axes[0]!==1) return axes[0]===0?'long':'short'
  if (m.sign.every(v=>v<cuts.boxSign) && m.wind.every(v=>v<cuts.boxWind) &&
      m.cross.every(v=>v>=cuts.crossings)) return 'box'
  return '?'
}

// The shadow is only a finite-time warning flag. Rescale at regular intervals
// to avoid saturation. Record all shorter prefixes of the same integration.
export function measure(ic,model,windows=[4,8,16,32,80],h=.01,shadow=true) {
  return integrate(state(ic),model,windows,h,shadow,false).next().value
}

export function *recogniseTriaxial(initial,model) {
  const E=energy(initial,model)
  // Only a release at the origin stays at rest. Elsewhere gravity can
  // start a three-dimensional box orbit without an initial push.
  const stationary=keys.every(k=>initial[k]===0)
  if (!(E<0) || stationary ||
      clock(E)*limits.window>limits.maxTime) return {E,type:'?'}
  const [result]=yield* integrate({...initial},model,[limits.window],.01,true,true)
  return result
}

function *integrate(s,model,windows,h,shadow,sliced) {
  const E=energy(s,model)
  if (!(E<0)) throw Error('unbound')
  const T=clock(E), stride=Math.round(.1/h)
  const other={...s,x:s.x+6e-9,vy:s.vy+8e-9}
  let size=0,error=0,growth=0,steps=0,n=0,previous=[s.x,s.y,s.z]
  const sums=[0,0,0,0,0,0], signed=[0,0,0], cross=[0,0,0], travel=[0,0,0], signs=[0,0,0]
  const results=[]
  for(const w of windows) {
    const stop=Math.round(w*T/.1)
    while(n<stop) {
      for(let j=0;j<stride;j++) {
        step(s,h,model)
        if(shadow) step(other,h,model)
        steps++
      }
      n++
      if(sliced && n%400===0) yield
      if(shadow && n%20===0) {
        let d2=0
        for(const k of keys) d2+=(other[k]-s[k])**2
        const ratio=Math.sqrt(d2)/1e-8
        growth+=Math.log(ratio)
        for(const k of keys) other[k]=s[k]+(other[k]-s[k])/ratio
      }
      error=Math.max(error,Math.abs((energy(s,model)-E)/E))
      const p=[s.x,s.y,s.z], v=[s.vx,s.vy,s.vz]
      size=Math.max(size,Math.sqrt(s.x*s.x+s.y*s.y+s.z*s.z))
      for(let i=0;i<3;i++) {
        const j=(i+1)%3,k=(i+2)%3
        sums[i]+=p[i]*p[i]
        sums[i+3]+=p[i]*p[j]
        if (previous[i]*p[i]<0) cross[i]++
        const delta=Math.atan2(previous[j]*p[k]-previous[k]*p[j],previous[j]*p[j]+previous[k]*p[k])
        signed[i]+=delta
        travel[i]+=Math.abs(delta)
        signs[i]+=Math.sign(p[j]*v[k]-p[k]*v[j])
      }
      previous=p
    }
    const m={w,steps,E,T,error,size,thin:thickness(sums),growth,cross:[...cross],
      turns:signed.map(a=>Math.abs(a)/(2*Math.PI)),sign:signs.map(a=>Math.abs(a)/n),
      wind:signed.map((a,i)=>Math.abs(a)/(travel[i]||1))}
    m.type=classify(m)
    results.push(m)
  }
  return results
}
