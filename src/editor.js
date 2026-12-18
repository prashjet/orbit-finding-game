import { collection } from './collection.js'
import { presets, applyPreset, settingsFor, homeView, artworkPainter, galaxies, nameOf } from './artwork.js'
import { representatives } from './showcase.js'
import { examples } from './catalogue.js'
import { targets } from './spatial-catalogue.js'
import { targets3 } from './level3.js'

const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
const wrap=angle=>((angle+180)%360+360)%360-180

export function editArtwork(panel,animation,level,work,onSave,onExplore) {
  const draft=collection.draft(level,work?.id)
  const saved=draft ?? work
  const examplesForGalaxy=representatives(level)
  const available=examplesForGalaxy.map(({type})=>
    saved?.records.find(r=>r.type===type) ?? work?.records.find(r=>r.type===type) ?? collection.get(level,type)
  ).filter(Boolean)
  const selection=saved?.records ?? [available[0]]
  const find=id=>panel.querySelector('#'+id)
  const canvas=find('art')
  const controls=find('tools')
  const choices=find('members')
  const looks=find('looks')
  const formats=find('formats')
  const status=find('artStatus')
  const fields=[]
  let records,style,painter,active
  let dirty=false, committed=false
  const signal=new AbortController()
  const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:signal.signal})

  function save() {
    if (!dirty || committed) return
    dirty=false
    collection.saveDraft(records,style,work?.id)
    status.textContent=collection.warning || 'Draft kept on this device'
  }

  function update() {
    dirty=true
    animation.redraw(canvas)
    sync()
  }

  function sync() {
    canvas.dataset.format=style.format
    for (const button of formats.children) {
      button.setAttribute('aria-pressed',String(button.textContent===style.format))
    }
    for (const button of looks.children) {
      button.setAttribute('aria-pressed',String(button.textContent===style.preset))
    }
    for (const input of choices.querySelectorAll('input')) {
      const type=input.value
      input.checked=Object.hasOwn(style.lines,type)
      input.disabled=input.dataset.missing==='true' || (input.checked && records.length===1)
      input.parentElement.style.setProperty('--ink',style.lines[type]?.trail ?? '#9893ae')
    }
    for (const {input,key,perOrbit,output} of fields) {
      const value=perOrbit ? style.lines[active][key] : style[key]
      if (input.type==='checkbox') input.checked=value
      else if (String(value)!==input.value) input.value=value
      if (output) output.value=key==='length' && value===100 ? 'Full' : input.value
      if (key==='spin') input.disabled=!style.rotate
    }
    find('sweepNote').textContent=!style.rotate ? 'Fixed view' : style.spin<24 ?
      'The camera gently swings back and forth.' : 'The camera makes one full turn.'
    find('editLine').value=active
    find('editLine').hidden=records.length===1
    find('artHeading').textContent=records.length===1 ? nameOf(records[0]) : galaxies[level]+' · '+records.length+' orbits'
    find('artNote').textContent=records.length>1
      ? 'These stars follow independent paths in the same galaxy.'
      : [null,examples,targets,targets3][level][active].explanation
  }

  function select(next) {
    save()
    const previous=style
    records=next
    const initial=previous ? null : saved?.style ?? collection.style(level,records[0].type)
    style=settingsFor(records,initial,previous)
    if (previous) dirty=true
    painter=artworkPainter(records,style)
    animation.addPainter(canvas,(node,t)=>painter.draw(node,t))
    if (!style.lines[active]) active=records[0].type
    find('editLine').replaceChildren(...records.map(r=>new Option(nameOf(r),r.type)))
    status.textContent=collection.warning || (work ? 'Editing artwork '+work.id+' · Save to update' : 'Draft · Save when ready')
    sync()
    save()
  }

  function field(group,key,label,kind,options,perOrbit=false) {
    const row=document.createElement('label')
    row.textContent=label
    const input=document.createElement(kind==='select'?'select':'input')
    input.name=key
    let output
    if (kind==='select') {
      for (const option of options) input.add(new Option(option,option))
    } else input.type=kind
    if (kind==='range') {
      ;[input.min,input.max,input.step]=options
      output=document.createElement('output')
      row.append(output)
    }
    row.append(input)
    find(group).append(row)
    fields.push({input,key,perOrbit,output})
    input.oninput=()=>{
      const dest=perOrbit ? style.lines[active] : style
      const value=kind==='range' ? input.valueAsNumber : kind==='checkbox' ? input.checked : input.value
      if (key==='rotate' || key==='yaw') {
        style.yaw=wrap(painter.angle())
        painter.resetAngle()
        if (key==='yaw') style.rotate=false
      }
      dest[key]=value
      update()
    }
    input.onchange=save
  }

  for (const id of ['lineTools','cloudTools','viewTools','layoutTools']) {
    find(id).replaceChildren()
  }
  for (const [key,label,kind,options] of [
    ['trail','Trail colour','color'],['width','Line width','range',[.5,5,.05]],
    ['glow','Glow','range',[0,24,1]],['alpha','Opacity','range',[.1,1,.05]],
    ['length','Trail %','range',[3,100,1]],['star','Star colour','color'],
    ['radius','Star size','range',[1.5,10,.5]],['brightness','Brightness','range',[.1,2,.1]]
  ]) field('lineTools',key,label,kind,options,true)
  field('cloudTools','mode','Appearance','select',['Luminous','Nebula','Contours','Hidden'])
  field('cloudTools','galaxy','Galaxy colour','color')
  field('cloudTools','accent','Accent','color')
  field('cloudTools','light','Brightness','range',[.1,2,.05])
  field('cloudTools','opacity','Opacity','range',[0,1,.05])
  field('cloudTools','halo','Glow','range',[.3,1.6,.05])
  field('viewTools','speed','Playback ×','range',[.25,4,.25])
  field('viewTools','rotate','Auto-rotate','checkbox')
  field('viewTools','spin','Up to ° / s','range',[1,36,1])
  field('viewTools','yaw','Turn °','range',[-180,180,1])
  field('viewTools','tilt','Tilt °','range',[-90,90,1])
  field('viewTools','zoom','Zoom ×','range',[.45,1.1,.01])
  field('viewTools','offsetX','Left / right','range',[-.45,.45,.01])
  field('viewTools','offsetY','Up / down','range',[-.45,.45,.01])
  field('layoutTools','background','Background','color')
  field('layoutTools','stars','Star field','checkbox')
  field('layoutTools','caption','Labels','select',['None','Names','Model details'])

  choices.replaceChildren()
  for (const record of examplesForGalaxy) {
    const label=document.createElement('label')
    const input=document.createElement('input')
    input.type='checkbox'
    input.value=record.type
    const missing=!available.some(r=>r.type===record.type)
    input.dataset.missing=String(missing)
    label.classList.toggle('missing',missing)
    input.onchange=()=>{
      const types=[...choices.querySelectorAll(':checked')].map(el=>el.value)
      if (types.length) select(available.filter(r=>types.includes(r.type)))
    }
    label.append(input,missing ? 'Still to discover' : nameOf(record))
    const icon=document.createElement('canvas')
    label.prepend(icon)
    const preview=available.find(r=>r.type===record.type) ?? record
    animation.add(icon,[preview])
    choices.append(label)
  }
  find('membersNote').textContent=available.length===1
    ? 'Discover another orbit here to combine paths.'
    : 'Choose one or more paths to combine.'
  find('galaxyName').textContent=galaxies[level]
  looks.replaceChildren()
  for (const [name,preset] of Object.entries(presets)) {
    const button=document.createElement('button')
    button.textContent=name
    button.style.setProperty('--sky',preset.background)
    button.style.setProperty('--cloud',preset.galaxy)
    button.style.setProperty('--star',preset.colors[0])
    button.onclick=()=>{
      applyPreset(style,records,name)
      update()
      save()
    }
    looks.append(button)
  }
  find('editLine').onchange=event=>{
    active=event.target.value
    sync()
  }
  for (const button of formats.children) button.onclick=()=>{
    style.format=button.textContent
    update()
    save()
  }
  find('homeView').onclick=()=>{
    Object.assign(style,homeView(level))
    painter.resetAngle()
    update()
    save()
  }
  for (const group of controls.querySelectorAll('details')) group.open=false
  controls.scrollTop=0
  find('exploreMore').onclick=onExplore
  find('saveWork').onclick=()=>{
    const result=collection.saveWork(records,style,work?.id)
    committed=true
    onSave(result)
  }
  select(selection)

  // One finger turns the camera. Two fingers change framing only.
  const touches=new Map()
  function distance() {
    const [a,b]=touches.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  function turn(dx,dy) {
    style.yaw=wrap(painter.angle()+dx)
    painter.resetAngle()
    style.tilt=clamp(style.tilt+dy,-90,90)
    style.rotate=false
    update()
  }
  listen(canvas,'pointerdown',event=>{
    if (event.button!==0 || touches.size>=2) return
    touches.set(event.pointerId,{x:event.clientX,y:event.clientY})
    canvas.setPointerCapture(event.pointerId)
  })
  listen(canvas,'pointermove',event=>{
    const p=touches.get(event.pointerId)
    if (!p) return
    const before=touches.size===2 ? distance() : 0
    const dx=event.clientX-p.x,dy=event.clientY-p.y
    p.x=event.clientX
    p.y=event.clientY
    if (touches.size===2) {
      if (before>0) style.zoom=clamp(style.zoom*distance()/before,.45,1.1)
      update()
    } else if (dx || dy) turn(dx*.45,dy*.45)
  })
  listen(canvas,'lostpointercapture',event=>{
    touches.delete(event.pointerId)
    save()
  })
  listen(canvas,'keydown',event=>{
    const delta={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[event.key]
    if (delta) {
      event.preventDefault()
      turn(...delta)
      save()
    }
  })
  listen(window,'pagehide',save)
  return ()=>{
    save()
    signal.abort()
    animation.remove(canvas)
    for (const icon of choices.querySelectorAll("canvas")) animation.remove(icon)
  }
}
