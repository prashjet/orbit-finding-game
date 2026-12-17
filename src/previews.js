import { axisGuide } from './axis-guide.js'
import { projection } from './projection.js'
import { galaxyGlow, projectedAspect, shapeTransform } from './galaxy.js'
import { parameters } from './miyamoto-nagai.js'

// Sweep instead of turning all the way through an edge-on view of the
// meridional targets. All cards use this same camera, including late arrivals.
export function previewCamera(seconds, reduced) {
  if (reduced) return projection(.34, 1.2)
  const phase = seconds * 2*Math.PI/26
  return projection(.87*Math.sin(phase), 1.16 + .26*Math.cos(phase))
}

// Three seconds looking down each axis, with a six-second eased turn.
export function tubeCamera(seconds, reduced, axis) {
  const t = seconds % 18
  const u = Math.max(0,Math.min(1,(t<9 ? t-3 : 18-t)/6))
  const turn = reduced ? (axis==='z' ? 0 : axis==='x' ? 1 : .5) : u*u*(3-2*u)
  return projection(-Math.PI/2*turn,Math.PI/2*turn)
}

export function preparePath(points) {
  let extent = 0
  for (const {x,y,z} of points) extent = Math.max(extent, Math.hypot(x,y,z))
  // The bounding sphere fits every orthographic projection without zooming.
  // Cache a lighter polyline for the small 180 x 180 backing canvas.
  const scale = 79/extent
  return points.filter((_,i) => i%3 === 0 || i === points.length-1)
    .map(({x,y,z}) => ({x:x*scale, y:y*scale, z:z*scale}))
}

function disc(g, project, third) {
  const thickness = parameters.b/(parameters.a+parameters.b)
  g.save()
  shapeTransform(g,project,thickness,third ? 1 : 0)
  g.globalAlpha = .72
  g.fillStyle = galaxyGlow(g, 210, true)
  g.fillRect(-90,-90,180,180)
  g.restore()
  if (third) return
  // A faint midplane shares the trajectory's foreshortening.
  g.beginPath()
  g.ellipse(0,0,72,72*projectedAspect(project,0),0,0,2*Math.PI)
  g.fillStyle = '#b2a1ff16'
  g.strokeStyle = '#c9baff66'
  g.lineWidth = 1.5
  g.fill()
  g.stroke()
}

export function paintPreview(canvas, path, discovered, project, third=false, axis=null) {
  const g = canvas.getContext('2d')
  g.clearRect(0,0,180,180)
  g.save()
  g.translate(90,90)
  disc(g,project,third)
  if (axis) axisGuide(g,project,axis,75,true)
  g.beginPath()
  for (const point of path) {
    const p = project(point)
    g.lineTo(p.x,-p.y)
  }
  g.lineJoin = 'round'
  g.lineCap = 'round'
  g.strokeStyle = '#100f30b3'
  g.lineWidth = 6
  g.stroke()
  g.strokeStyle = discovered ? '#ffcb65' : '#d5cfff'
  g.lineWidth = 3.2
  g.stroke()
  const start = project(path[0])
  g.beginPath()
  g.arc(start.x,-start.y,5,0,2*Math.PI)
  g.fillStyle = '#fff2c6'
  g.fill()
  g.restore()
}

// Driven by the playground frame loop, so mission panels pause the cards too.
export function createPreviews() {
  const cards = new Map()
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const card = cards.get(entry.target)
      card.visible = entry.isIntersecting
      card.dirty = true
    }
  })
  let seconds = 0
  let thirdStart, guideAxis
  let lastFrame = -1
  let reduced = motion.matches
  return {
    highlight(axis) {
      guideAxis = axis
      for (const card of cards.values()) if (card.third) card.dirty = true
    },
    set(canvas, points, discovered, third=false, axis=null) {
      if (third && thirdStart === undefined) thirdStart = seconds
      const previous = cards.get(canvas)
      cards.set(canvas, {third,axis,path:preparePath(points), discovered, visible:previous?.visible, dirty:true})
      if (!previous) observer.observe(canvas)
    },
    draw(dt) {
      seconds += dt
      const changed = reduced !== motion.matches
      reduced = motion.matches
      const frame = Math.floor(seconds*30)
      if (!changed && frame === lastFrame) return
      lastFrame = frame
      const project = previewCamera(frame/30,reduced)
      const thirdCamera = tubeCamera(seconds-(thirdStart ?? 0),reduced,guideAxis)
      for (const [canvas,card] of cards) {
        if (!card.visible || (reduced && !card.dirty && !changed)) continue
        const camera = card.third ? thirdCamera : project
        paintPreview(canvas,card.path,card.discovered,camera,card.third,card.axis===guideAxis ? guideAxis : null)
        card.dirty = false
      }
    }
  }
}
