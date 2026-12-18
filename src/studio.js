import { collection, artworkKey } from './collection.js'
import { player } from './showcase.js'
import { settingsFor, artworkPainter, galaxies, nameOf } from './artwork.js'
import { editArtwork } from './editor.js'

function openGallery(panel) {
  const list=panel.querySelector('#collection')
  const detail=panel.querySelector('#focusOrbit')
  const count=panel.querySelector('#galleryCount')
  const back=panel.querySelector('#allOrbits')
  const motion=panel.querySelector('#studioMotion')
  const animation=player(motion)
  let closeEditor
  let scroll=0, selectedId
  panel.classList.remove('editing')
  detail.hidden=true
  list.hidden=count.hidden=false
  count.textContent=collection.entries.length
    ? 'Your discoveries · '+collection.entries.length+' of 9 · Select a path to create artwork'
    : 'Your first discovery will appear here. Try matching a path on a discovery card.'

  function addCard(records) {
    const item=document.createElement('button')
    const canvas=document.createElement('canvas')
    canvas.setAttribute('aria-hidden','true')
    const caption=document.createElement('span')
    const mix=records.length>1
    caption.textContent=mix ? records.map(r=>nameOf(r).replace(/ orbit$/,'')).join(' + ') : nameOf(records[0])
    item.dataset.artwork=artworkKey(records)
    item.classList.toggle('mix',mix)
    item.append(canvas,caption)
    list.append(item)
    const style=settingsFor(records,collection.artwork(records))
    const preview=artworkPainter(records,style)
    animation.addPainter(canvas,(node,t)=>preview.draw(node,t))
    item.onclick=()=>{
      selectedId=item.dataset.artwork
      scroll=panel.scrollTop
      list.hidden=count.hidden=true
      detail.hidden=false
      panel.classList.add('editing')
      closeEditor=editArtwork(panel,animation,records)
      panel.scrollTop=0
      back.focus({preventScroll:true})
    }
  }

  function renderGallery() {
    for (const canvas of list.querySelectorAll('canvas')) animation.remove(canvas)
    list.replaceChildren()
    for (const level of [1,2,3]) {
      const records=collection.entries.filter(r=>r.level===level)
      if (!records.length) continue
      const heading=document.createElement('h3')
      heading.textContent=galaxies[level]
      list.append(heading)
      for (const record of records) addCard([record])
      for (const mix of collection.compositions(level)) addCard(mix)
    }
  }
  function showAll() {
    closeEditor()
    closeEditor=null
    panel.classList.remove('editing')
    detail.hidden=true
    list.hidden=count.hidden=false
    renderGallery()
    panel.scrollTop=scroll
    list.querySelector('[data-artwork="'+selectedId+'"]').focus({preventScroll:true})
  }
  back.onclick=showAll
  panel.oncancel=event=>{
    if (detail.hidden) return
    event.preventDefault()
    showAll()
  }
  motion.hidden=!collection.entries.length
  panel.onclose=()=>{
    closeEditor?.()
    animation.stop()
  }
  panel.showModal()
  renderGallery()
  panel.scrollTop=0
}

export function setupStudio(sandbox) {
  const panel=document.querySelector('#studio')
  if (!panel) return
  const resume=document.querySelector('#resume')
  const buttons=document.querySelectorAll('.studioLink')
  function update() {
    for (const button of buttons) button.textContent='Orbit Studio · '+collection.entries.length+'/9'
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
