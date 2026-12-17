import { collection, trajectory } from './collection.js'
import { paintThumbnail } from './thumbnail.js'
import { paintPreview, preparePath, previewCamera, tubeCamera } from './previews.js'
import { targets } from './spatial-catalogue.js'
import { targets3 } from './level3.js'

const galaxies=['','Spherical Galaxy','Flattened Galaxy','Triaxial Galaxy']

function drawCollection(list) {
  list.replaceChildren()
  if (!collection.entries.length) {
    const empty=document.createElement('p')
    empty.textContent='Your first discovery will appear here. Try matching a path on a discovery card.'
    list.append(empty)
    return
  }
  for (const level of [1,2,3]) {
    const records=collection.entries.filter(r=>r.level===level)
    if (!records.length) continue
    const heading=document.createElement('h3')
    heading.textContent=galaxies[level]
    list.append(heading)
    for (const record of records) {
      const item=document.createElement('figure')
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=180
      const caption=document.createElement('figcaption')
      const points=trajectory(record)
      const type=record.type
      if (level===1) {
        caption.textContent=type[0].toUpperCase()+type.slice(1)+' orbit'
        paintThumbnail(canvas,points.map(p=>[p.x,p.y]),true)
      } else {
        const family=level===2 ? targets[type] : targets3[type]
        caption.textContent=family.name
        const camera=level===2 ? previewCamera(0,true) : tubeCamera(0,true,family.axis)
        paintPreview(canvas,preparePath(points),true,camera,level===3)
      }
      item.append(canvas,caption)
      list.append(item)
    }
  }
}

export function setupStudio(sandbox) {
  const panel=document.querySelector('#studio')
  if (!panel) return
  const resume=document.querySelector('#resume')
  const buttons=document.querySelectorAll('.studioLink')
  function update() {
    for (const button of buttons) button.textContent='Orbit Studio · '+collection.entries.length
    document.querySelector('#storageStatus').textContent=collection.warning ||
      (sandbox ? 'Practice link · Changes stay in this tab.' : 'Saved on this browser')
  }
  collection.onChange=update
  update()
  for (const button of buttons) button.onclick=()=>{
    drawCollection(document.querySelector('#collection'))
    panel.showModal()
  }
  document.querySelector('#closeStudio').onclick=()=>panel.close()
  for (const button of document.querySelectorAll('.fresh')) button.onclick=()=>{
    if (!confirm('Start a new session? The saved orbits, artwork settings and progress on this computer will be erased.')) return
    try {
      collection.clear()
      location.reload()
    } catch {
      alert('Could not reset this session. Reload the page and check browser storage.')
    }
  }
  if (collection.returning) {
    if (collection.warning) resume.querySelector('p').textContent=collection.warning
    resume.oncancel=event=>event.preventDefault()
    resume.showModal()
    return new Promise(resolve=>{
      document.querySelector('#resumeGame').onclick=()=>{
        resume.close()
        resolve()
      }
    })
  }
}
