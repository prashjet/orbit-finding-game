import { paintArtwork } from './artwork.js'
import { prepareScene } from './showcase.js'
import { fps, loopPlan } from './loop.js'

const sizes={Square:[1080,1080],Portrait:[1080,1920],Landscape:[1920,1080]}
export function dimensions(shape,kind) {
  const scale=kind==='gif' ? .4 : kind==='png' ? 2 : 1
  return sizes[shape].map(n=>n*scale)
}
export function videoType() {
  if (!globalThis.MediaRecorder || !globalThis.HTMLCanvasElement?.prototype.captureStream) return ''
  return ['video/mp4;codecs=avc1.420028','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t)) ?? ''
}

export function frameRenderer(canvas,records,style,kind) {
  const [w,h]=dimensions(style.format,kind)
  canvas.width=w
  canvas.height=h
  const g=canvas.getContext('2d',{alpha:false,willReadFrequently:kind==='gif'})
  const scene=prepareScene(records)
  const plan=loopPlan(scene,style)
  const count=kind==='gif' ? Math.round(plan.seconds*12) : plan.frames
  function draw(index) {
    // Half-open interval: frame count would repeat frame zero.
    paintArtwork(g,w,h,scene,records,style,index*plan.seconds/count,plan)
  }
  return {draw,count,seconds:plan.seconds,bitrate:w===h ? 9000000 : 14000000}
}

const pause=()=>new Promise(resolve=>setTimeout(resolve,0))

// WebCodecs takes explicit timestamps. Encoding speed never determines
// the number of frames or advances the physical state.
async function encode(canvas,{draw,count,bitrate},signal,progress) {
  const {width,height}=canvas
  const config={codec:'avc1.420028',width,height,framerate:fps,bitrate,
    latencyMode:'quality',avc:{format:'avc'}}
  if (!(await VideoEncoder.isConfigSupported(config)).supported) throw Error('Unsupported codec')
  const {Muxer,ArrayBufferTarget}=await import('../vendor/mp4-muxer.js')
  const target=new ArrayBufferTarget()
  const muxer=new Muxer({target,video:{codec:'avc',width,height,frameRate:fps},fastStart:'in-memory'})
  let failure,written=0
  const encoder=new VideoEncoder({
    output(chunk,metadata) {
      try { muxer.addVideoChunk(chunk,metadata); written++ }
      catch (error) { failure=error }
    },
    error(error) { failure=error }
  })
  const stamp=i=>Math.round(i*1e6/fps)
  try {
    encoder.configure(config)
    for (let i=0;i<count;i++) {
      while (encoder.encodeQueueSize>=4 && !failure) {
        signal.throwIfAborted()
        await pause()
      }
      signal.throwIfAborted()
      if (failure) throw failure
      draw(i)
      const frame=new VideoFrame(canvas,{timestamp:stamp(i),duration:stamp(i+1)-stamp(i)})
      try { encoder.encode(frame,{keyFrame:i%(fps*2)===0}) }
      finally { frame.close() }
      progress((i+1)/count)
      if (i%3===0) await pause()
    }
    await encoder.flush()
    if (failure || written!==count) throw failure ?? Error('Missing frames')
    muxer.finalize()
    return new Blob([target.buffer],{type:'video/mp4'})
  } finally {
    if (encoder.state!=='closed') encoder.close()
  }
}

// On LAN HTTP or browsers without WebCodecs the recorder controls the
// timestamps. Sample the same frame grid, skipping late frames if needed.
async function record(canvas,{draw,count,bitrate},signal,progress) {
  draw(0)
  const stream=canvas.captureStream(fps)
  let recorder,frame
  const chunks=[]
  try {
    recorder=new MediaRecorder(stream,{mimeType:videoType(),videoBitsPerSecond:bitrate})
    return await new Promise((resolve,reject)=>{
      recorder.ondataavailable=e=>{ if(e.data.size) chunks.push(e.data) }
      recorder.onerror=()=>reject(Error('Video recording failed'))
      recorder.onstop=()=>chunks.length ? resolve(new Blob(chunks,{type:'video/mp4'})) : reject(Error('Empty movie'))
      signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
      let start,last=0
      function tick(now) {
        start ??= now
        const index=Math.max(0,Math.floor((now-start)*fps/1000))
        if (index>=count) {
          recorder.stop()
          return
        }
        if (index!==last) {
          draw(index)
          last=index
          progress((index+1)/count)
        }
        frame=requestAnimationFrame(tick)
      }
      recorder.start()
      tick(performance.now())
    })
  } finally {
    cancelAnimationFrame(frame)
    if (recorder?.state==='recording') recorder.stop()
    for (const track of stream.getTracks()) track.stop()
  }
}

async function gifClip(canvas,{draw,count,seconds},signal,progress) {
  const fps=count/seconds
  const worker=new Worker(new URL('./gif-worker.js',import.meta.url),{type:'module'})
  const {width,height}=canvas
  const g=canvas.getContext('2d')
  try {
    for(let i=0;i<count;i++) {
      signal.throwIfAborted()
      draw(i)
      const pixels=g.getImageData(0,0,width,height).data
      const delay=10*(Math.round((i+1)*100/fps)-Math.round(i*100/fps))
      const bytes=await new Promise((resolve,reject)=>{
        const abort=()=>reject(signal.reason)
        signal.addEventListener('abort',abort,{once:true})
        worker.onerror=()=>reject(Error('GIF encoder unavailable'))
        worker.onmessage=e=>{
          signal.removeEventListener('abort',abort)
          resolve(e.data)
        }
        worker.postMessage({pixels,width,height,delay,last:i===count-1},[pixels.buffer])
      })
      progress((i+1)/count)
      if (bytes) return new Blob([bytes],{type:'image/gif'})
    }
  } finally { worker.terminate() }
}

export async function makeMedia({records,style},kind,signal,progress) {
  signal.throwIfAborted()
  const canvas=document.createElement('canvas')
  const render=frameRenderer(canvas,records,style,kind)
  if (kind==='png') {
    render.draw(0)
    progress(.65)
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    signal.throwIfAborted()
    if (!blob) throw Error('Image export unavailable')
    return blob
  }
  for (const method of [globalThis.VideoEncoder && encode,videoType() && record]) {
    if (!method) continue
    try { return await method(canvas,render,signal,progress) }
    catch {
      signal.throwIfAborted()
      progress(0)
    }
  }
  return gifClip(canvas,frameRenderer(canvas,records,style,'gif'),signal,progress)
}
