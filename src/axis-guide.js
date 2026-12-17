import { projectedAxes } from './projection.js'

export const colors = { x: '#ff777d', y: '#62e99f', z: '#76adff' }

// Draw through the galaxy centre in the same camera as the path. Looking
// straight along the axis collapses the line to a ring with a central dot.
export function axisGuide(g,project,axis,length,mini=false) {
  const p = projectedAxes(project)[axis]
  const dx = length*p.x, dy = -length*p.y
  const sideOn = Math.hypot(dx,dy) > 10
  const color = colors[axis]
  g.save()
  g.beginPath()
  if (sideOn) {
    g.moveTo(-dx,-dy)
    g.lineTo(dx,dy)
  } else {
    g.arc(0,0,mini ? 10 : 8,0,2*Math.PI)
  }
  g.lineCap = 'round'
  g.strokeStyle = '#09091dc9'
  g.lineWidth = mini ? 8 : 5
  g.stroke()
  g.strokeStyle = color
  g.lineWidth = mini ? 4 : 2.5
  g.stroke()
  g.fillStyle = color
  g.beginPath()
  g.arc(0,0,mini ? 5 : 3,0,2*Math.PI)
  g.fill()
  const x = sideOn ? dx : 0
  const y = sideOn ? dy : (mini ? -28 : -23)
  g.beginPath()
  g.arc(x,y,mini ? 14 : 11,0,2*Math.PI)
  g.fillStyle = '#0a0a22'
  g.fill()
  g.fillStyle = color
  g.font = mini ? 'bold 24px system-ui' : 'bold 16px system-ui'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(axis,x,y)
  g.restore()
}
