// Lengths a and b set the radial scale and vertical thickness respectively.
export const parameters = { GM: 1, a: 0.8, b: 0.2 }

export function potential(x, y, z = 0) {
  const { GM, a, b } = parameters
  const height = a + Math.sqrt(z*z + b*b)
  return -GM / Math.sqrt(x*x + y*y + height*height)
}

export function acceleration(x, y, z = 0) {
  const { GM, a, b } = parameters
  const vertical = Math.sqrt(z*z + b*b)
  const height = a + vertical
  const factor = -GM / (x*x + y*y + height*height)**1.5
  return { ax: factor*x, ay: factor*y, az: factor*z*height/vertical }
}
