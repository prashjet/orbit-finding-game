import * as disc from './miyamoto-nagai.js'

export function field(ay=.4,az=.8,b=.2,GM=1) {
  // Use exactly the same floating-point operations in the Level 2 limit.
  if (ay===0 && az===disc.parameters.a && b===disc.parameters.b && GM===disc.parameters.GM) return disc
  function potential(x,y,z=0) {
    const Y=Math.sqrt(y*y+b*b), Z=Math.sqrt(z*z+b*b)
    return -GM/Math.sqrt(x*x+y*y+z*z+b*b+ay*ay+2*ay*Y+az*az+2*az*Z)
  }
  function acceleration(x,y,z=0) {
    const Y=Math.sqrt(y*y+b*b), Z=Math.sqrt(z*z+b*b)
    const S=x*x+y*y+z*z+b*b+ay*ay+2*ay*Y+az*az+2*az*Z
    const f=-GM/(S*Math.sqrt(S))
    return {ax:f*x,ay:f*y*(1+ay/Y),az:f*z*(1+az/Z)}
  }
  return {potential,acceleration}
}

export const triaxial = field()
