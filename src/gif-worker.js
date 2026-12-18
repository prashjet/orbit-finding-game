import { GIFEncoder, quantize, applyPalette } from '../vendor/gifenc.js'

// One frame in flight keeps memory bounded on phones. Reuse the initial
// palette across the clip to avoid colour shimmer on the galaxy gradients.
const gif=GIFEncoder()
let palette
self.onmessage=({data:{pixels,width,height,delay,last}})=>{
  if (!palette) palette=quantize(pixels,256)
  const indices=applyPalette(pixels,palette)
  gif.writeFrame(indices,width,height,{palette:gif.bytesView().length ? undefined : palette,delay})
  if (last) {
    gif.finish()
    const bytes=gif.bytes()
    self.postMessage(bytes,[bytes.buffer])
  } else self.postMessage(null)
}
