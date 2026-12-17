import { collection } from './collection.js'
import { examples } from './catalogue.js'
import { player } from './showcase.js'
import { targets } from './spatial-catalogue.js'
import { targets3 } from './level3.js'

const galaxies=['','Spherical Galaxy','Flattened Galaxy','Triaxial Galaxy']

function openGallery(panel) {
  const list=panel.querySelector('#collection')
  const detail=panel.querySelector('#focusOrbit')
  const count=panel.querySelector('#galleryCount')
  const back=panel.querySelector('#allOrbits')
  const motion=panel.querySelector('#studioMotion')
  const animation=player(motion)
  let selected
  let scroll=0
  list.replaceChildren()
  detail.hidden=true
  list.hidden=count.hidden=false
  count.textContent=collection.entries.length
    ? 'Your discoveries · '+collection.entries.length+' of 9'
    : 'Your first discovery will appear here. Try matching a path on a discovery card.'
  function showAll() {
    detail.hidden=true
    list.hidden=count.hidden=false
    panel.scrollTop=scroll
    selected.focus({preventScroll:true})
  }
  back.onclick=showAll
  panel.oncancel=event=>{
    if (detail.hidden) return
    event.preventDefault()
    showAll()
  }
  for (const level of [1,2,3]) {
    const records=collection.entries.filter(r=>r.level===level)
    if (!records.length) continue
    const heading=document.createElement('h3')
    heading.textContent=galaxies[level]
    list.append(heading)
    for (const record of records) {
      const item=document.createElement('button')
      const canvas=document.createElement('canvas')
      canvas.setAttribute('aria-hidden','true')
      const caption=document.createElement('span')
      const type=record.type
      const family=[null,examples,targets,targets3][level][type]
      const name=family.name ?? type[0].toUpperCase()+type.slice(1)+' orbit'
      caption.textContent=name
      item.append(canvas,caption)
      list.append(item)
      animation.add(canvas,[record])
      item.onclick=()=>{
        selected=item
        scroll=panel.scrollTop
        list.hidden=count.hidden=true
        detail.hidden=false
        detail.querySelector('h3').textContent=name+' · '+galaxies[level]
        detail.querySelector('p').textContent=family.explanation
        animation.add(detail.querySelector('canvas'),[record])
        panel.scrollTop=0
        back.focus({preventScroll:true})
      }
    }
  }
  motion.hidden=!collection.entries.length
  panel.onclose=()=>animation.stop()
  panel.showModal()
  panel.scrollTop=0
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
  for (const button of buttons) button.onclick=()=>openGallery(panel)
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
