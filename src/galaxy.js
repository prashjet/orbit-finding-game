// One persistent, spherical Plummer cloud. Its projected particles are shared
// by the original playground, the moving camera and both fixed editors.
// A repeatable visual sample keeps the galaxy identical on a second device.
// This generator is only used for shading, never for the orbit calculation.
let seed=71201
function sample() {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return (seed+.5)/4294967296
}
export const particles = []
for (let i = 0; i < 16000; i++) {
  const r = 1/Math.sqrt(sample()**(-2/3) - 1)
  const z = r*(2*sample() - 1)
  const R = Math.sqrt(r*r - z*z)
  const angle = sample()*2*Math.PI
  particles.push({ x: R*Math.cos(angle), y: R*Math.sin(angle), z, size: .5 + sample()**4*1.5 })
}

// Background stars are distant, outside the rotating galaxy.
const stars = Array.from({ length: 6000 }, () => ({
  x: Math.random()*2400, y: Math.random()*1600,
  size: .5 + Math.random()**5*1.5, alpha: Math.random()**3*.8
}))

// Visual y/x ratio of the particle cloud, glow and squeeze outline.
// The gravitational field has its own independent parameters.
export function visualAxisY(amount) {
  const finalRatio = .55
  return 1 - (1-finalRatio)*amount
}

export function projectedAspect(project, thickness) {
  // Project the vertical semi-axis and both in-plane semi-axes of the
  // oblate glow with the very same linear map used for the particles.
  return Math.hypot(
    project({ x: 1, y: 0 }).y, project({ x: 0, y: 1 }).y,
    project({ x: 0, y: 0, z: thickness }).y
  )
}

export function galaxyGlow(g, radius, fade = false) {
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, radius)
  const stops = [
    [0, '#fff9e9'], [.035, '#ffe4d7'], [.09, '#dbb9fb'], [.17, '#9274df'],
  ]
  // On a card the outskirts fade directly into the button background.
  if (fade) stops.push([.28, '#493e9699'], [.45, '#20205200'])
  else stops.push([.28, '#493e96'], [.45, '#202052'], [.72, '#0f102b'], [1, '#070817'])
  for (const [offset, color] of stops) glow.addColorStop(offset, color)
  return glow
}

export function paintGalaxy(view, project, thickness, amount=0) {
  const { g, cx, cy, width, height, scale } = view
  g.save()
  g.translate(cx, cy)
  shapeTransform(g,project,thickness,amount)
  g.fillStyle = galaxyGlow(g, scale*5)
  const axisY = visualAxisY(amount)
  const extent = Math.hypot(width,height)/Math.min(axisY,thickness)
  g.fillRect(-extent,-extent,2*extent,2*extent)
  g.restore()

  g.fillStyle = '#cfd9ff'
  for (const star of stars) {
    if (star.x >= width || star.y >= height) continue
    g.globalAlpha = star.alpha
    g.fillRect(star.x, star.y, star.size, star.size)
  }
  g.globalAlpha = 1
  g.fillStyle = '#fff2ff35'
  for (const { x, y, z, size } of particles) {
    const p = project({ x, y:y*axisY, z: z*thickness })
    g.fillRect(cx + p.x*scale, cy - p.y*scale, size, size)
  }
}

// Qualitative semiaxes. Project the ellipsoid covariance, then factor the
// 2D matrix so the radial glow and the particle cloud have the same tilt.
export function shapeTransform(g, project, thickness, amount) {
  if (!amount) {
    g.scale(1,projectedAspect(project,thickness))
    return
  }
  const axes = [
    project({x:1,y:0,z:0}), project({x:0,y:visualAxisY(amount),z:0}),
    project({x:0,y:0,z:thickness})
  ]
  const a = Math.hypot(...axes.map(p=>p.x))
  const b = -axes.reduce((sum,p)=>sum+p.x*p.y,0)/a
  const c = Math.sqrt(Math.max(0,axes.reduce((sum,p)=>sum+p.y*p.y,0)-b*b))
  g.transform(a,b,0,c,0,0)
}
