// Orthographic view: rotate around the disc axis, then tilt about screen x.
// Angles are in radians. A positive physical height points up on the canvas.
export function projection(yaw, tilt) {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const flat = Math.cos(tilt), up = Math.sin(tilt)
  return ({ x, y, z = 0 }) => ({
    x: c*x - s*y,
    y: flat*(s*x + c*y) + up*z
  })
}

export const arrowScale = 2.4

// Panel identifiers y and z denote the original x-y and x-z projections.
export function components(axis) {
  return axis === 'end' ? ['y','z'] : ['x',axis]
}

// Edit from the state at pointer-down. The hidden coordinate pair never changes.
export function edit(initial, axis, mode, start, end) {
  const result = { ...initial }
  const [horizontal,vertical] = components(axis)
  const horizontalSpeed = 'v' + horizontal
  const verticalSpeed = 'v' + vertical
  const dx = end.x - start.x
  const dy = end.y - start.y
  if (mode === 'position') {
    result[horizontal] += dx
    result[vertical] += dy
  } else {
    if (mode === 'new') {
      result[horizontal] = start.x
      result[vertical] = start.y
      result[horizontalSpeed] = 0
      result[verticalSpeed] = 0
    }
    result[horizontalSpeed] += dx/arrowScale
    result[verticalSpeed] += dy/arrowScale
  }
  return result
}

// A Level 1 state belongs exactly to the equatorial plane.
export function planar(star) {
  return { ...star, z: 0, vz: 0 }
}

export function projectedAxes(project) {
  return {
    x: project({ x: 1, y: 0, z: 0 }),
    y: project({ x: 0, y: 1, z: 0 }),
    z: project({ x: 0, y: 0, z: 1 })
  }
}
