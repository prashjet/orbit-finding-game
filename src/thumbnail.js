// Draw a trajectory already projected into the plane of the card.
export function paintThumbnail(canvas, points, discovered, width = 4, index = 0) {
  let extent = 0
  for (const [x,y] of points) extent = Math.max(extent,Math.abs(x),Math.abs(y))
  if (!extent) return
  const g = canvas.getContext('2d')
  g.clearRect(0, 0, 180, 180)
  g.save()
  g.translate(90, 90)
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, 80)
  glow.addColorStop(0, '#fff3df')
  glow.addColorStop(.14, '#c2a1ff')
  glow.addColorStop(.42, '#7653e75c')
  glow.addColorStop(1, '#7653e700')
  g.fillStyle = glow
  g.fillRect(-90, -90, 180, 180)
  const scale = 72/extent
  g.beginPath()
  for (const [x, y] of points) g.lineTo(x*scale, -y*scale)
  g.strokeStyle = discovered ? '#ffcb65' : '#c7bfff'
  g.lineWidth = width
  g.stroke()
  g.beginPath()
  g.arc(points[index][0]*scale, -points[index][1]*scale, 7, 0, 2*Math.PI)
  g.fillStyle = '#fff2c6'
  g.fill()
  g.restore()
}
