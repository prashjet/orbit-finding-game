// Display settings never change a launch or the integrator's clock.
import { projection } from './projection.js'
import { particles, shapeTransform, visualAxisY } from './galaxy.js'
import { prepareScene } from './showcase.js'
import { cameraAngle, loopPlan, movingStar, pathMetrics, taper } from './loop.js'
import { targets } from './spatial-catalogue.js'
import { targets3 } from './level3.js'

export const galaxies=['','Spherical Galaxy','Flattened Galaxy','Triaxial Galaxy']
export const presets={
  Aurora:{background:'#050f21',galaxy:'#5d52d6',accent:'#47ffce',mode:'Luminous',
    colors:['#60ffd8','#ffb478','#ee96ff'],glow:7,width:1.55},
  Solar:{background:'#190814',galaxy:'#e34538',accent:'#ffcf69',mode:'Luminous',
    colors:['#ffda74','#ff738f','#aadcff'],glow:10,width:2},
  Nebula:{background:'#100725',galaxy:'#8347db',accent:'#ed4bc1',mode:'Nebula',
    colors:['#ff91ec','#75edff','#ffd26d'],glow:8,width:1.7},
  Starlight:{background:'#060812',galaxy:'#7b92c8',accent:'#c9ceff',mode:'Contours',
    colors:['#fdfaff','#7baeff','#ffae70'],glow:2,width:1.25}
}

export function nameOf({level,type}) {
  if (level===1) return type[0].toUpperCase()+type.slice(1)+' orbit'
  return (level===2 ? targets : targets3)[type].name
}

export function homeView(level) {
  return {yaw:[0,0,22,-34][level],tilt:[0,0,64,43][level],zoom:1,offsetX:0,offsetY:0,rotate:level!==1}
}

export function applyPreset(style,records,name) {
  const {background,galaxy,accent,mode,colors,glow,width}=presets[name]
  Object.assign(style,{preset:name,background,galaxy,accent,mode,light:1,opacity:.88,halo:1,
    stars:true,lines:{}})
  records.forEach(({type},i)=>{
    style.lines[type]={trail:colors[i],star:colors[i],width,glow,alpha:.85,radius:4.5,brightness:1,length:100}
  })
  return style
}

export function settingsFor(records,saved,previous) {
  const base={...homeView(records[0].level),format:'Square',speed:1,spin:8,caption:'None'}
  const style=applyPreset(base,records,'Aurora')
  if (saved?.lines) return {...style,...structuredClone(saved)}
  if (!previous) return style

  // Keep existing colours even when the new orbit sorts before the original.
  const {lines}=applyPreset(style,records,previous.preset)
  const used=new Set(records.map(r=>previous.lines[r.type]?.trail))
  for (const {type} of records) {
    if (previous.lines[type]) {
      lines[type]={...previous.lines[type]}
    } else {
      const colour=presets[previous.preset].colors.find(c=>!used.has(c))
      lines[type].trail=lines[type].star=colour
      used.add(colour)
    }
  }
  return {...previous,lines}
}

// Keep the sky fixed in the camera frame, including when a still is redrawn.
function sky(g,w,h,unit) {
  g.fillStyle='#e7eaff'
  for (let i=1;i<=480;i++) {
    const x=(i*.754877666%1)*w, y=(i*.569840296%1)*h
    g.globalAlpha=.13+.63*(i%13/13)**3
    const size=unit*(.55+1.3*(i%17/17)**5)
    g.fillRect(x,y,size,size)
  }
  g.globalAlpha=1
}

function galaxy(g,record,project,size,style,unit) {
  if (style.mode==='Hidden') return
  const p=record.parameters
  const thickness=record.level===1 ? 1 : p.b/((p.a ?? p.az)+p.b)
  const amount=record.level===3 ? 1 : 0
  const axisY=visualAxisY(amount)
  const radius=size*.64
  g.save()
  shapeTransform(g,project,thickness,amount)
  g.globalAlpha=style.opacity
  if (style.mode==='Contours') {
    g.lineWidth=unit
    g.strokeStyle=style.galaxy
    for (let i=1;i<=10;i++) {
      g.globalAlpha=style.opacity*style.light*.62*(1-i/11)
      g.beginPath()
      g.arc(0,0,radius*(.04+i*i*.008)*style.halo,0,2*Math.PI)
      g.stroke()
    }
  } else {
    const r=radius*style.halo
    const gradient=g.createRadialGradient(0,0,0,0,0,r)
    gradient.addColorStop(0,'#fff6df')
    gradient.addColorStop(.045,style.accent)
    gradient.addColorStop(.17,style.galaxy+'d6')
    gradient.addColorStop(.44,style.galaxy+'4d')
    gradient.addColorStop(1,style.galaxy+'00')
    g.globalAlpha=Math.min(1,style.opacity*style.light)
    g.fillStyle=gradient
    g.fillRect(-r,-r,2*r,2*r)
    if (style.mode==='Nebula') {
      // Soft concentric bands follow the same projected ellipsoid.
      g.globalCompositeOperation='screen'
      const haze=g.createRadialGradient(0,0,0,0,0,r)
      for (const [at,alpha] of [[0,'00'],[.16,'48'],[.29,'15'],[.42,'59'],[.73,'05'],[1,'00']])
        haze.addColorStop(at,style.accent+alpha)
      g.fillStyle=haze
      g.fillRect(-r,-r,2*r,2*r)
    }
  }
  g.restore()
  if (style.mode==='Contours') return
  g.save()
  g.globalAlpha=Math.min(1,style.opacity*style.light*.56)
  g.globalCompositeOperation='screen'
  const scale=size*(record.level===1 ? .13 : .21)
  const count=style.mode==='Nebula' ? 3500 : 1400
  for (let i=0;i<count;i++) {
    const {x,y,z,size:diameter}=particles[i]
    const point=project({x,y:y*axisY,z:z*thickness})
    g.fillStyle=i%3===0 ? style.accent : '#cecaff'
    g.fillRect(point.x*scale,-point.y*scale,diameter*unit,diameter*unit)
  }
  g.restore()
}

function trail(g,orbit,project,scale,plan,index,time,line,unit) {
  const {points,interval}=orbit
  const {i,point,alpha}=movingStar(orbit,plan,index,time)
  const {arc,closed}=pathMetrics(orbit)
  const head=project(point)
  const x=head.x*scale,y=-head.y*scale
  const full=line.length===100
  const end=full ? points.length-1 : i
  const periodic=plan.tracks[index].period
  const repeat=periodic ? Math.min(points.length-1,Math.round(periodic/interval)) : 0
  const length=Math.round((repeat || points.length-1)*line.length/100)
  const start=full ? 0 : Math.max(repeat ? -repeat : 0,i-length)
  const stride=Math.max(1,Math.ceil((end-start)/2000))
  const at=j=>j<0 ? j+repeat : j
  const distance=j=>arc[at(j)]-(j<0 ? arc[repeat] : 0)
  const first=distance(start)
  const total=distance(end)-first
  const opacity=line.alpha*(full ? 1 : alpha)
  g.save()
  g.lineJoin='round'
  g.strokeStyle=line.trail
  function stroke(weight) {
    if (line.glow>0) {
      for (const width of [1,.44,.2]) {
        g.globalAlpha=opacity*weight*.095
        g.lineWidth=(line.width+line.glow*width)*unit
        g.stroke()
      }
    }
    g.globalAlpha=opacity*weight
    g.lineWidth=line.width*unit
    g.stroke()
  }
  // Fade by intrinsic 3D distance so the ends stay fixed as the view turns.
  // Batch equal opacities, including the entire central 84%, into one stroke.
  g.lineCap=full && closed ? 'round' : 'butt'
  g.beginPath()
  let weight=0
  for (let j=start;j<end;) {
    const next=Math.min(end,j<0?0:end,j+stride)
    const p=project(points[at(j)])
    const f=total ? ((distance(j)+distance(next))*.5-first)/total : 0
    const strength=full && closed ? 1 : Math.round(taper(f)*24)/24
    if (j===start || strength!==weight || (j===0 && start<0)) {
      if (j!==start) {
        const last=j===0 && start<0 ? project(points[repeat]) : p
        g.lineTo(last.x*scale,-last.y*scale)
        stroke(weight)
      }
      g.beginPath()
      g.moveTo(p.x*scale,-p.y*scale)
      weight=strength
    } else g.lineTo(p.x*scale,-p.y*scale)
    j=next
  }
  const last=full ? project(points[end]) : end===0 && start<0 ? project(points[repeat]) : head
  g.lineTo(last.x*scale,-last.y*scale)
  stroke(weight)

  // A short highlight follows the star. Split at a periodic return instead
  // of drawing an artificial segment back to the start.
  g.lineCap='round'
  g.globalAlpha=alpha*line.alpha
  g.beginPath()
  const tail=Math.max(repeat ? -repeat : 0,i-Math.ceil(.9/interval))
  for (let j=tail;j<=i;j++) {
    const p=project(points[at(j)])
    if (j===tail || j===0) g.moveTo(p.x*scale,-p.y*scale)
    else g.lineTo(p.x*scale,-p.y*scale)
  }
  g.lineTo(x,y)
  g.lineWidth=(line.width+1)*unit
  g.stroke()
  g.restore()
  return {x,y,line,alpha}
}

function drawStar(g,{x,y,line,alpha},unit) {
  const r=line.radius*unit
  g.save()
  g.globalAlpha=Math.min(1,alpha*line.brightness)
  g.fillStyle=line.star
  g.shadowColor=line.star
  g.shadowBlur=r*3*line.brightness
  g.beginPath()
  g.arc(x,y,r,0,Math.PI*2)
  g.fill()
  g.shadowBlur=0
  g.fillStyle='#fffef5'
  g.beginPath()
  g.arc(x,y,r*.54,0,Math.PI*2)
  g.fill()
  g.restore()
}

function annotate(g,w,h,records,style) {
  const {level,parameters:p}=records[0]
  const model=['','Plummer','Miyamoto–Nagai','Triaxial Miyamoto–Nagai'][level]
  const params=Object.entries(p).map(([k,v])=>k.replace('ay','aᵧ').replace('az','a_z')+' = '+v).join('   ')
  const names=records.map(nameOf).join('   ·   ')
  const font=Math.min(w/24,h/17)
  const luminance=[1,3,5].map(i=>parseInt(style.background.slice(i,i+2),16))
  g.fillStyle=luminance[0]*.299+luminance[1]*.587+luminance[2]*.114>155 ? '#151323' : '#f6f5ff'
  g.textAlign='center'
  function label(text,y,size,weight) {
    g.font=weight+' '+size+'px system-ui'
    g.fillText(text,w/2,y,w*.92)
  }
  const details=style.caption==='Model details'
  label(names,h-font*(details?3.7:2.2),font*.91,600)
  label(galaxies[level],h-font*(details?2.45:.98),font*.72,400)
  if (details) label(model+'    '+params,h-font, font*.61,400)
}

// Render to any canvas dimensions. A single scale fits the largest radius
// over every trajectory and every angle. The camera never changes the data.
export function paintArtwork(g,w,h,scene,records,style,time,plan=loopPlan(scene,style)) {
  const yaw=cameraAngle(plan,style,time)
  g.save()
  g.fillStyle=style.background
  g.fillRect(0,0,w,h)
  const unit=Math.min(w,h)/420
  if (style.stars) sky(g,w,h,unit)
  const captionHeight=style.caption==='None' ? 0 :
    Math.min(w/24,h/17)*(style.caption==='Model details' ? 4.5 : 3)
  const size=Math.min(w,h-captionHeight)
  const project=projection(yaw*Math.PI/180,style.tilt*Math.PI/180)
  g.save()
  g.translate(w*(.5+(style.offsetX ?? 0)),(h-captionHeight)*(.5+(style.offsetY ?? 0)))
  galaxy(g,records[0],project,size*style.zoom,style,unit)
  const scale=size*.43*style.zoom/scene.extent
  const heads=scene.orbits.map((orbit,i)=>trail(g,orbit,project,scale,plan,i,
    time,style.lines[records[i].type],unit))
  for (const head of heads) drawStar(g,head,unit)
  g.restore()
  if (captionHeight) annotate(g,w,h,records,style)
  g.restore()
}

// Preview the exact same loop as the encoder, regardless of display refresh rate.
export function artworkPainter(records,style) {
  const scene=prepareScene(records)
  let last,elapsed=0
  return {
    angle(){ return cameraAngle(loopPlan(scene,style),style,elapsed) },
    resetAngle(){ elapsed=0 },
    draw(canvas,seconds) {
      const dt=last===undefined ? 0 : Math.min(.1,seconds-last)
      last=seconds
      const plan=loopPlan(scene,style)
      elapsed=(elapsed+dt)%plan.seconds
      const ratio=Math.min(2,devicePixelRatio)
      const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
      if (!w || !h) return
      if (canvas.width!==w || canvas.height!==h) {
        canvas.width=w
        canvas.height=h
      }
      const g=canvas.getContext('2d')
      g.setTransform(1,0,0,1,0,0)
      paintArtwork(g,w,h,scene,records,style,elapsed,plan)
    }
  }
}
