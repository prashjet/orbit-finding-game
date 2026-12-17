// Advance the star in place. Both kicks use the same half-step duration.
export function step(star, dt, field) {
  const before = field.acceleration(star.x, star.y)
  star.vx += before.ax * dt/2
  star.vy += before.ay * dt/2

  star.x += star.vx * dt
  star.y += star.vy * dt

  const after = field.acceleration(star.x, star.y)
  star.vx += after.ax * dt/2
  star.vy += after.ay * dt/2
}

export function energy({ x, y, vx, vy }, field) {
  return (vx*vx + vy*vy)/2 + field.potential(x, y)
}

export function angularMomentum({ x, y, vx, vy }) {
  return x*vy - y*vx
}
