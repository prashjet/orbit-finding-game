import { colors, axisGuide } from './axis-guide.js'
import { paintHints, paintStart, insideHints } from './resonance-hints.js'
import { projection, projectedAxes, arrowScale, components } from './projection.js'
import { arrow, handle, paintStar } from './render.js'
import { paintGalaxy, projectedAspect, visualAxisY } from './galaxy.js'
import { parameters } from './miyamoto-nagai.js'

export function viewport(canvas) {
  const width = canvas.clientWidth, height = canvas.clientHeight
  const ratio = Math.min(devicePixelRatio, 2)
  const background = document.createElement('canvas')
  for (const layer of [canvas, background]) {
    layer.width = width*ratio
    layer.height = height*ratio
    layer.getContext('2d').scale(ratio, ratio)
  }
  return {
    canvas, g: canvas.getContext('2d'), background, width, height,
    scale: Math.min(width, height)/6, cx: width/2, cy: height/2
  }
}

function discThickness(flatten) {
  return 1 - flatten*parameters.a/(parameters.a + parameters.b)
}

function galaxy(view, project, yaw, tilt, flatten, amount=0) {
  const { g, background, width, height, cx, cy, scale } = view
  const key = [yaw, tilt, flatten, amount, cx, cy, scale].join(',')
  if (key !== view.key) {
    const thickness = discThickness(flatten)
    paintGalaxy({ ...view, g: background.getContext('2d') }, project, thickness, amount)
    view.key = key
  }
  g.drawImage(background, 0, 0, width, height)
}

function trajectory(view, project, points, previous, opacity = 1) {
  if (!points.length || !opacity) return
  const { g, cx, cy, scale } = view
  g.save()
  g.globalAlpha = opacity
  g.beginPath()
  for (const point of points) {
    const { x, y } = project(point)
    g.lineTo(cx + scale*x, cy - scale*y)
  }
  g.strokeStyle = previous ? '#a4baff99' : '#ffcb65'
  g.lineWidth = previous ? 1.5 : 2.4
  g.lineJoin = 'round'
  if (!previous) {
    g.shadowColor = '#ff9615'
    g.shadowBlur = 5
  }
  g.stroke()
  g.restore()
}


function orientation(view, project, axis) {
  const { g, height } = view
  const axes = projectedAxes(project)
  // Keep the main triad between the title and feedback on short screens.
  const compact = height < 430
  const length = axis ? 18 : compact ? 17 : 28
  g.save()
  g.translate(axis ? 14 : compact ? 34 : 50, axis ? height-14 : compact ? 67 : 100)
  g.font = 'bold 12px system-ui'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineWidth = 2
  g.lineCap = 'round'
  g.shadowColor = '#070817'
  g.shadowBlur = 4
  const labels = []
  for (const key of axis ? components(axis) : ['x', 'y', 'z']) {
    const p = axes[key]
    const x = length*p.x, y = -length*p.y
    g.strokeStyle = g.fillStyle = colors[key]
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(x, y)
    g.stroke()
    g.beginPath()
    g.arc(x, y, 2.5, 0, 2*Math.PI)
    g.fill()
    // Offset labels only. The coloured tips always mark the positive axes.
    const d = Math.hypot(x, y)
    const tx = d < 3 ? -9 : x + 9*x/d
    let ty = d < 3 ? 9 : y + 9*y/d
    for (const label of labels) {
      if (Math.hypot(label.x-tx, label.y-ty) < 13) ty += 14
    }
    labels.push({ x: tx, y: ty })
    g.fillText(key, tx, ty)
  }
  g.restore()
}

// A sphere stays round as the camera tilts. Keep its silhouette visible
// in each projection while the solid contour follows the changing glow.
function squeezeGuide({g,cx,cy,scale},state,project,main) {
  const radius = 1.65*scale
  const vertical = state.triaxial == null ? 'z' : 'y'
  const height = radius*(vertical === 'z'
    ? projectedAspect(project,discThickness(state.flatten))
    : visualAxisY(state.triaxial))
  g.save()
  g.translate(cx,cy)
  g.globalAlpha = state.outline ?? state.squeezeGuide
  g.lineWidth = main ? 1.6 : 1.2
  g.setLineDash([6,5])
  g.strokeStyle = '#ede7ffcc'
  g.beginPath()
  g.arc(0,0,radius,0,2*Math.PI)
  g.stroke()
  g.setLineDash([])
  g.strokeStyle = '#d9caffaa'
  g.beginPath()
  g.ellipse(0,0,radius,height,0,0,2*Math.PI)
  if (height<radius-.01) g.stroke()
  if (main && state.wireframe) {
    // Equator and two meridians, all projected with the orbit camera.
    g.globalAlpha = state.wireframe
    g.strokeStyle = '#d9caff80'
    g.lineWidth = 1
    for (const plane of ['xy','xz','yz']) {
      g.beginPath()
      for (let i=0; i<=96; i++) {
        const angle = 2*Math.PI*i/96
        const c = Math.cos(angle), s = Math.sin(angle)
        const u = plane==='yz' ? 0 : c
        const v = plane==='xy' ? s : plane==='yz' ? c : 0
        const p = project({x:(u-v)*Math.SQRT1_2, y:(u+v)*Math.SQRT1_2, z:plane==='xy' ? 0 : s})
        g.lineTo(radius*p.x,-radius*p.y)
      }
      g.stroke()
    }
  }
  if (!main || !state.squeezeGuide) {
    g.restore()
    return
  }

  g.font = 'bold 15px system-ui'
  g.lineWidth = 1.5
  for (const axis of ['x',vertical]) {
    const horizontal = axis==='x'
    const dx = horizontal ? radius*1.35 : 0
    const dy = horizontal ? 0 : -radius*1.35
    g.strokeStyle = g.fillStyle = colors[axis]
    g.globalAlpha = .68*state.squeezeGuide
    g.beginPath()
    g.moveTo(-dx,-dy)
    g.lineTo(dx,dy)
    g.stroke()
    g.globalAlpha = state.squeezeGuide
    g.fillText(axis,dx+7,dy+5)
  }
  g.lineWidth = 3
  g.lineCap = g.lineJoin = 'round'
  const head = Math.min(9,scale*.16)
  for (const sign of [-1,1]) {
    const tip = sign*(height+5)
    g.beginPath()
    g.moveTo(0,sign*radius*1.35)
    g.lineTo(0,tip)
    g.moveTo(-head,tip+sign*head)
    g.lineTo(0,tip)
    g.lineTo(head,tip+sign*head)
    g.stroke()
  }
  g.restore()
}

export function drawOrbit(view, state, yaw, tilt, axis = null, editable = false) {
  const { g, cx, cy, scale } = view
  const project = projection(yaw, tilt)
  galaxy(view, project, yaw, tilt, state.flatten, state.triaxial)
  if (state.outline || (!axis && state.squeezeGuide)) squeezeGuide(view,state,project,!axis)
  if (!axis && state.guideAxis) {
    g.save()
    g.translate(cx,cy)
    axisGuide(g,project,state.guideAxis,3*scale)
    g.restore()
  }
  trajectory(view, project, state.previous, true, state.comparison)
  if (state.recolour > 0) trajectory(view, project, state.path, true, state.recolour)
  trajectory(view, project, state.path, false, (1-state.recolour)*(state.opacity ?? 1))
  if (axis === 'z' && state.hint?.level >= 2) paintHints(view,state.initial,state.hint)
  // Keep the velocity dot visible when the star passes over the ring.
  if (state.star) {
    const star = project(state.star)
    g.save()
    g.globalAlpha = state.brightness
    paintStar(g, cx+star.x*scale, cy-star.y*scale, axis ? 18 : 28)
    g.restore()
  }
  if (axis ? editable : state.marker > 0) {
    const base = project(state.initial)
    const velocity = project({ x: state.initial.vx, y: state.initial.vy, z: state.initial.vz })
    const x = cx + base.x*scale
    const y = cy - base.y*scale
    const dx = velocity.x*arrowScale*scale
    const dy = -velocity.y*arrowScale*scale
    g.save()
    g.globalAlpha = axis ? 1 : state.marker
    arrow(x, y, dx, dy, false, g)
    const inside = axis === 'z' && state.hint ? insideHints(state.initial,state.hint) : {}
    handle(x, y, axis ? 11 : 13, inside.position ? '#73ffd8' : '#ffda80', g)
    handle(x+dx, y+dy, 4, inside.velocity ? '#73ffd8' : '#abf5ff', g)
    g.restore()
  }

  if (axis === 'z' && state.hint) paintStart(view,state.hint.type)
  orientation(view, project, axis)
}
