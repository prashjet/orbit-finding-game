import { collection, startCollection, createCollection } from './collection.js'
import { player, representatives, cloud } from './showcase.js'
import { projection } from './projection.js'
import { settingsFor, artworkPainter, galaxies, nameOf } from './artwork.js'
import { editArtwork } from './editor.js'
import { reconstruct } from './share.js'
import { takeHome } from './take-home.js'

function add(parent,tag,text='',cls='') {
  const el=document.createElement(tag)
  el.textContent=text
  el.className=cls
  parent.append(el)
  return el
}
function button(parent,text,action,cls) {
  const el=add(parent,'button',text,cls)
  el.onclick=action
  return el
}

function openGallery(panel,explore,direct) {
  const find=id=>panel.querySelector('#'+id)
  const list=find('gallery'), detail=find('focusOrbit'), home=find('takeHome')
  const count=find('galleryCount')
  const animation=player(find('studioMotion'))
  let cleanup, current, previous
  function leave() {
    cleanup?.()
    cleanup=null
    for (const canvas of panel.querySelectorAll('#gallery canvas,#takeHome canvas')) animation.remove(canvas)
    list.replaceChildren()
    home.replaceChildren()
  }
  function page(view,title,description='') {
    leave()
    current=view
    panel.classList.toggle('editing',view==='edit')
    panel.classList.toggle('sharing',view==='home')
    find('studioNav').hidden=detail.hidden=home.hidden=list.hidden=true
    if (view==='edit') detail.hidden=false
    else if (view==='home') home.hidden=false
    else find('studioNav').hidden=list.hidden=false
    for (const id of ['discoveries','artworks']) find(id).setAttribute('aria-pressed',String(view===id))
    find('studioTitle').textContent=title
    count.hidden=!description
    count.textContent=description
    panel.scrollTop=0
    find('studioTitle').focus({preventScroll:true})
  }
  function preview(parent,records,style=settingsFor(records)) {
    const canvas=add(parent,'canvas')
    canvas.setAttribute('aria-hidden','true')
    let painter
    animation.addPainter(canvas,(node,t)=>{
      painter ??= artworkPainter(records,style)
      painter.draw(node,t)
    })
    return canvas
  }
  function canVisit(level) {
    return level===1 || collection.level===level || Boolean(collection.launch(level)) ||
      collection.entries.some(r=>r.level===level) ||
      collection.entries.filter(r=>r.level===level-1).length===3
  }
  function visit(level) {
    if (!canVisit(level)) return
    panel.close()
    explore(level)
  }
  function gallery() {
    page('discoveries','Orbit Studio','Your discoveries are your creative materials. Find more orbits or refine your favourites to create new artwork.')
    for (const level of [1,2,3]) {
      const row=add(list,'section','','galaxyRow')
      const head=add(row,'div','','modelHead')
      const icon=add(head,'canvas')
      icon.width=icon.height=144
      const g=icon.getContext('2d')
      g.translate(72,72)
      cloud(g,level,projection(.28,level===3?.64:1.28),106)
      const title=add(head,'div')
      add(title,'h3',galaxies[level])
      const records=collection.entries.filter(r=>r.level===level)
      add(title,'small',records.length+' of 3 discovered')
      for (const example of representatives(level)) {
        const saved=collection.get(level,example.type)
        const tile=add(row,'figure','',saved?'':'missing')
        const paths=[saved ?? example]
        const style=settingsFor(paths)
        const ink=['#78ffe1','#ffc15d','#f7a5ff'][row.children.length-1]
        style.lines[example.type].star=style.lines[example.type].trail=ink
        style.lines[example.type].width=3.6
        style.lines[example.type].glow=11
        preview(tile,paths,style)
        add(tile,'figcaption',saved ? nameOf(saved) : 'To discover')
      }
      const actions=add(row,'div','','rowActions')
      const design=button(actions,'Design artwork',()=>edit(level),'primary')
      design.disabled=!records.length
      if (collection.draft(level)) add(actions,'small','Draft ready')
      if (canVisit(level)) button(actions,'Explore Level '+level,()=>visit(level))
      else add(actions,'small','Finish Level '+(level-1)+' to explore')
    }
  }
  function edit(level,work) {
    page('edit','Design artwork')
    previous=work ? library : gallery
    find('allOrbits').onclick=previous
    find('allOrbits').textContent=work ? '← My Artwork' : '← Discoveries'
    find('exploreMore').hidden=!canVisit(level)
    cleanup=editArtwork(panel,animation,level,work,take,()=>visit(level))
  }
  function library() {
    page('artworks','My Artwork',collection.works.length ? 'Your saved designs keep their original orbits, even if you replace a favourite.' :
      'Choose a galaxy in My discoveries, design your artwork and save it here.')
    const grid=add(list,'div','','works')
    for (const work of collection.works.reverse()) {
      const {id,records,style}=work
      const tile=add(grid,'article')
      const level=records[0].level
      const canvas=preview(tile,records,style)
      canvas.dataset.format=style.format
      add(tile,'h3',galaxies[level]+' · '+id)
      add(tile,'small',records.map(nameOf).join(' + '))
      const bar=add(tile,'div','','workActions')
      button(bar,'Take home',()=>take(work),'primary')
      button(bar,'Edit',()=>edit(level,work))
      button(bar,'Duplicate',()=>{
        collection.duplicate(id)
        library()
      })
      button(bar,'Delete',()=>{
        if (confirm('Delete this artwork and its edits? Your discoveries will stay.')) {
          collection.deleteWork(id)
          library()
        }
      })
    }
  }
  function take(work) {
    page('home','Take it home',collection.warning)
    takeHome(home,animation,work,library,gallery)
  }
  find('discoveries').onclick=gallery
  find('artworks').onclick=library
  panel.oncancel=event=>{
    if (current==='discoveries') return
    event.preventDefault()
    if (current==='edit') previous()
    else if (current==='home') library()
    else gallery()
  }
  panel.onclose=()=>{
    leave()
    animation.stop()
  }
  panel.showModal()
  if (direct) take(direct)
  else gallery()
}

// Keep each received library isolated from this browser's original session.
async function receive(preview) {
  const hash=location.hash
  if (!hash?.startsWith('#orbit') && !hash?.startsWith('#library=')) return
  if (/^#library=[a-f0-9-]{36}$/.test(hash)) {
    startCollection(false,hash.slice(9))
    if (!collection.returning) throw Error('File unavailable')
    return {direct:new URLSearchParams(location.search).has('art') ? collection.works[0] : null}
  }
  const transfer=await reconstruct(hash)
  if (transfer.solo) {
    location.replace(new URL('art.html'+hash,location.href))
    return
  }
  const digest=crypto.subtle && await crypto.subtle.digest('SHA-256',new TextEncoder().encode(hash))
  startCollection(preview,digest ? Array.from(new Uint8Array(digest)).join('-') : hash)
  if (!collection.returning) collection.receive(transfer)
  return {direct:preview && new URLSearchParams(location.search).has('art') ? collection.works[0] : null}
}
export async function setupStudio(sandbox,explore) {
  const panel=document.querySelector('#studio')
  if (!panel) return
  let received
  const preview=new URLSearchParams(location.search).has('preview')
  window.addEventListener('hashchange',()=>location.reload())
  try { received=await receive(preview) }
  catch {
    startCollection(sandbox)
    alert('This Orbit Studio link is invalid or incompatible. Your original collection is safe.')
    history.replaceState(null,'',location.pathname+location.search)
  }
  const resume=document.querySelector('#resume')
  const buttons=document.querySelectorAll('.studioLink')
  function update() {
    for (const button of buttons) button.textContent='Orbit Studio · '+collection.entries.length+'/9'
    document.querySelector('#storageStatus').textContent=collection.warning ||
      (preview ? 'Example collection · This tab only' :
        sandbox ? 'Practice link · Changes stay in this tab.' : 'Saved on this browser')
  }
  collection.onChange=update
  update()
  for (const button of buttons) button.onclick=()=>openGallery(panel,explore)
  document.querySelector('#closeStudio').onclick=()=>panel.close()
  for (const button of document.querySelectorAll('.fresh')) button.onclick=()=>{
    if (!confirm('Start a new session? The saved orbits, artwork settings and progress on this computer will be erased.')) return
    try {
      collection.clear()
      history.replaceState(null,'',location.pathname+(received ? '' : location.search))
      location.reload()
    } catch {
      alert('Could not reset this session. Reload the page and check browser storage.')
    }
  }
  if (received) return ()=>openGallery(panel,explore,received.direct)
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
