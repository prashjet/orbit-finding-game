// Dimensionless units with GM = b = 1.
export function potential(x, y, z = 0) {
  return -1 / Math.sqrt(1 + x*x + y*y + z*z)
}

export function acceleration(x, y, z = 0) {
  const factor = -1 / (1 + x*x + y*y + z*z)**1.5
  return { ax: factor*x, ay: factor*y, az: factor*z }
}
