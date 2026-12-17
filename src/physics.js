// Omitted z and vz keep Level 1 stars in the equatorial plane.
function kick(star, duration, field) {
  const { ax, ay, az } = field.acceleration(star.x, star.y, star.z)
  star.vx += ax * duration
  star.vy += ay * duration
  if (star.z !== undefined) star.vz += az * duration
}

export function step(star, dt, field) {
  kick(star, dt/2, field)
  star.x += star.vx * dt
  star.y += star.vy * dt
  if (star.z !== undefined) star.z += star.vz * dt
  kick(star, dt/2, field)
}

export function energy({ x, y, z = 0, vx, vy, vz = 0 }, field) {
  return (vx*vx + vy*vy + vz*vz)/2 + field.potential(x, y, z)
}

export function angularMomentum({ x, y, vx, vy }) {
  return x*vy - y*vx
}

export function angularMomentumVector({ x, y, z = 0, vx, vy, vz = 0 }) {
  return [y*vz - z*vy, z*vx - x*vz, x*vy - y*vx]
}
