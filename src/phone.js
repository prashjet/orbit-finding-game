import { reconstruct } from './share.js'
import { artworkPainter } from './artwork.js'
import { player } from './showcase.js'
import { makeMedia } from './media.js'

const find=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
const progress=document.querySelector('progress')
const save=find('save')
const status=find('status')

// File sharing needs a fresh gesture on most phones. Keep a real download
// link for browsers without file sharing and for a rejected share request.
function offer(blob) {
  const file=new File([blob],'Orbit Studio.'+blob.type.split('/')[1],{type:blob.type})
  const native=navigator.canShare?.({files:[file]}) && navigator.share
  save.href=URL.createObjectURL(blob)
  save.download=file.name
  save.hidden=false
  save.textContent=native ? 'Share or save' : 'Save to device'
  save.onclick=native ? async event=>{
    event.preventDefault()
    try { await navigator.share({files:[file]}) }
    catch(error) {
      if (error.name==='AbortError') return
      save.onclick=null
      save.textContent='Save to device'
      status.textContent='Sharing isn’t available here. Save a copy instead.'
    }
  } : null
  if (!native) {
    save.click()
    status.textContent='If your download didn’t start, tap below.'
  }
}

function show(work) {
  find('loading').hidden=true
  find('piece').hidden=find('motion').hidden=false
  const animation=player(find('motion'))
  const painter=artworkPainter(work.records,work.style)
  canvas.dataset.format=work.style.format
  const preview=()=>animation.addPainter(canvas,(node,t)=>painter.draw(node,t))
  preview()
  let job

  async function prepare(kind) {
    job=new AbortController()
    const {signal}=job
    // Keep the last frame visible and free the main thread for encoding.
    animation.remove(canvas)
    find('motion').hidden=true
    find('choices').hidden=true
    find('prepare').hidden=false
    find('back').textContent='Cancel'
    progress.hidden=false
    progress.value=0
    status.textContent=kind==='png'?'Preparing your image…':'Preparing your video… Keep this page open.'
    try {
      const blob=await makeMedia(work,kind,signal,value=>{progress.value=value})
      if (signal.aborted) return
      status.textContent='Your artwork is ready.'
      offer(blob)
    } catch {
      if (!signal.aborted) status.textContent='Couldn’t save this time. Try again or open this link in another browser.'
    } finally {
      if (!signal.aborted) {
        progress.hidden=true
        find('back').textContent='← Back to artwork'
        find('motion').hidden=false
        preview()
      }
    }
  }
  for(const button of document.querySelectorAll('[data-save]')) {
    button.onclick=()=>prepare(button.dataset.save)
  }
  find('back').onclick=()=>{
    job?.abort()
    if (save.href) URL.revokeObjectURL(save.href)
    save.removeAttribute('href')
    save.onclick=null
    save.hidden=true
    find('prepare').hidden=true
    find('choices').hidden=find('motion').hidden=false
    preview()
  }
  window.addEventListener('hashchange',()=>location.reload())
}

try {
  const {solo,works}=await reconstruct(location.hash)
  if (!solo) throw Error()
  show(works[0])
} catch {
  find('loading').textContent='This artwork link is incomplete. Open My Artwork on the computer and scan the code again.'
}
