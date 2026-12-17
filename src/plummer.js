// Dimensionless units with GM = b = 1.
export function potential(x, y) {
  return -1 / Math.sqrt(1 + x*x + y*y)
}

export function acceleration(x, y) {
  const factor = -1 / (1 + x*x + y*y)**1.5
  return { ax: factor*x, ay: factor*y }
}
