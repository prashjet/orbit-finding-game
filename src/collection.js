import { step, energy } from './physics.js'
import * as sphere from './plummer.js'
import * as disc from './miyamoto-nagai.js'
import { triaxial } from './triaxial.js'
import { clock } from './triaxial-classification.js'
import { limits, circular } from './spatial-classification.js'

const sessionKey = 'orbit-lab.session'
const models = {
  1: { field:sphere, id:'plummer', parameters:{GM:1,b:1}, families:['circular','radial','rosette'] },
  2: { field:disc, id:'miyamoto-nagai', parameters:disc.parameters, families:['tube','box','loop'] },
  3: { field:triaxial, id:'triaxial', parameters:{GM:1,ay:.4,az:.8,b:.2}, families:['short','long','box'] }
}
const components = ['x','y','z','vx','vy','vz']
const key = (level,type) => level + '/' + type

// Save the launch, never the moving star or canvas coordinates. Match the
// sampling used by each catalogue, including the final partial stride.
export function orbitRecord(level, type, launch) {
  const model = models[level]
  if (!model?.families.includes(type)) throw new Error('Unknown discovery')
  const {x,y,z=0,vx,vy,vz=0} = launch
  const initial = {x,y,z,vx,vy,vz}
  if (!Object.values(initial).every(Number.isFinite)) throw new Error('Invalid launch')
  const dt = level === 2 ? limits.step : .01
  let steps, stride
  if (level === 1) {
    const period = 2*Math.PI*(1+x*x+y*y)**.75
    const duration = Math.min(150,type === 'rosette' ? Math.max(45,3*period) : period)
    steps = Math.floor(duration/dt)
    stride = 1
  } else if (level === 2) {
    // Use the exact same energy-period relation as the classifier.
    const period = circular(energy(initial,disc)).period
    stride = limits.stride
    steps = Math.floor(Math.ceil(Math.min(limits.maxTime,period*limits.periods)/dt)/stride)*stride
  } else {
    steps = Math.round(6*clock(energy(initial,triaxial))/dt)
    stride = 4
  }
  if (!Number.isSafeInteger(steps) || steps<1 || steps>100000) throw new Error('Invalid duration')
  return {level,type,model:model.id,parameters:{...model.parameters},initial,
    integration:{method:'leapfrog-kdk',dt,steps,stride}}
}

const paths = new WeakMap()
export function trajectory(record) {
  if (paths.has(record)) return paths.get(record)
  const {dt,steps,stride} = record.integration
  const star = {...record.initial}
  const points = [record.initial]
  for (let i=1;i<=steps;i++) {
    step(star,dt,models[record.level].field)
    if (i%stride===0 || i===steps) points.push({x:star.x,y:star.y,z:star.z})
  }
  paths.set(record,points)
  return points
}

// A selection must contain distinct families in one potential.
export function artworkKey(records) {
  const first=records[0]
  if (!first || records.some(r=>r.level!==first.level || r.model!==first.model ||
      JSON.stringify(r.parameters)!==JSON.stringify(first.parameters))) {
    throw Error('Choose orbits from the same galaxy')
  }
  const types=records.map(r=>r.type).sort()
  if (new Set(types).size!==types.length) throw Error('Duplicate orbit')
  return key(first.level,types.join('+'))
}

function empty() {
  return {version:1, level:1, orbits:{}, styles:{}, launches:{}, drafts:{}, works:[], nextId:1}
}

function decode(raw) {
  const data = JSON.parse(raw)
  if (data.version!==1 || ![1,2,3].includes(data.level) || !data.styles || !data.launches ||
      !data.orbits || Object.keys(data.orbits).length>10) throw new Error('Unknown session')
  // Keep old escape launches for compatibility, outside the nine favourites.
  if (data.orbits['1/escape']) {
    data.retiredEscape=data.orbits['1/escape']
    delete data.orbits['1/escape']
  }
  for (const [id,r] of Object.entries(data.orbits)) {
    const expected = orbitRecord(r.level,r.type,r.initial)
    if (id!==key(r.level,r.type) || JSON.stringify(expected)!==JSON.stringify(r)) throw new Error('Incompatible orbit')
  }
  for (const [level,s] of Object.entries(data.launches)) {
    if (!models[level] || !components.every(k=>Number.isFinite(s[k]))) throw new Error('Invalid launch')
  }
  if (!data.drafts) {
    // Older Studio versions automatically stored a style for each subset.
    // Resume the most recently added selection without inventing saved works.
    data.drafts={}
    for (const [id,style] of Object.entries(data.styles)) {
      if (!style?.lines) continue
      const level=Number(id.split('/')[0])
      const records=Object.values(data.orbits).filter(r=>r.level===level && Object.hasOwn(style.lines,r.type))
      if (records.length && artworkKey(records)===id) data.drafts[level]={records,style:{offsetX:0,offsetY:0,...style}}
    }
  }
  data.works ??= []
  data.nextId ??= 1
  for (const work of data.works) {
    artworkKey(work.records)
    for (const r of work.records) {
      if (JSON.stringify(r)!==JSON.stringify(orbitRecord(r.level,r.type,r.initial))) throw Error('Incompatible artwork')
    }
  }
  return data
}

export function createCollection(storage,storageKey=sessionKey) {
  let data=empty(), previous=null, warning=''
  try {
    previous = storage?.getItem(storageKey) ?? null
    if (previous!==null) data=decode(previous)
  } catch {
    warning='Saved session unavailable or incompatible. Changes will stay in this tab only.'
  }
  function save() {
    if (storage && !warning) {
      try {
        // A reset or a newer save in another tab must not be overwritten.
        if (storage.getItem(storageKey)!==previous) throw new Error('Session changed')
        const raw=JSON.stringify(data)
        storage.setItem(storageKey,raw)
        previous=raw
      } catch {
        warning='Cannot save this session. Another tab may have changed it. Changes stay in this tab only.'
      }
    }
    api.onChange?.()
  }
  const api = {
    get level(){ return data.level },
    get warning(){ return warning },
    get entries(){ return Object.values(data.orbits) },
    get returning(){ return previous!==null },
    get(level,type){ return data.orbits[key(level,type)] },
    launch(level){ return data.launches[level] },
    visit(level,initial) {
      data.level=level
      if (initial) data.launches[level]={z:0,vz:0,...initial}
      else if (initial===null) delete data.launches[level]
      save()
    },
    style(level,type){ return data.styles[key(level,type)] ?? {} },
    setStyle(level,type,settings) {
      if (!api.get(level,type)) return
      data.styles[key(level,type)]={...settings}
      save()
    },
    get works(){ return data.works.slice() },
    // Drafts follow live favourites. An edit of a saved work uses its frozen launches.
    draft(level,id) {
      const draft=data.drafts[id ? 'work'+id : level]
      if (!draft) return
      const records=draft.records.map(r=>id ? r : api.get(level,r.type)).filter(Boolean)
      if (records.length) return {records,style:structuredClone(draft.style)}
    },
    saveDraft(records,style,id) {
      artworkKey(records)
      data.drafts[id ? 'work'+id : records[0].level]=structuredClone({records,style})
      save()
    },
    saveWork(records,style,id) {
      artworkKey(records)
      const old=data.works.findIndex(w=>w.id===id)
      if (id && old<0) throw Error('Artwork missing')
      const work=structuredClone({id:id ?? data.nextId++,records,style})
      if (old<0) data.works.push(work)
      else data.works[old]=work
      delete data.drafts[id ? 'work'+id : records[0].level]
      save()
      return work
    },
    duplicate(id) {
      const old=data.works.find(w=>w.id===id)
      if (!old) return
      data.works.push({...structuredClone(old),id:data.nextId++})
      save()
    },
    deleteWork(id) {
      data.works=data.works.filter(w=>w.id!==id)
      delete data.drafts['work'+id]
      save()
    },
    // Only called on a fresh isolated session after validating the whole transfer.
    receive({entries,works}) {
      if (api.returning || api.entries.length || api.works.length) throw Error('Session in use')
      for (const r of entries) {
        data.orbits[key(r.level,r.type)]=r
        data.launches[r.level] ??= r.initial
      }
      for (const w of works) data.works.push({...w,id:data.nextId++})
      save()
    },
    // Only the latest recognised launch can be explicitly promoted.
    offer(level,type,initial) {
      api.cancel()
      const record=orbitRecord(level,type,initial)
      const id=key(level,type)
      const old=data.orbits[id]
      if (!old) {
        data.orbits[id]=record
        save()
        return {record}
      }
      if (!components.some(k=>Math.abs(old.initial[k]-record.initial[k])>1e-6)) return {}
      const replace=()=>{
        if (api.candidate!==replace) return
        api.cancel()
        data.orbits[id]=record
        save()
        return record
      }
      api.candidate=replace
      return {replace}
    },
    cancel() {
      api.candidate=null
      api.removeAction?.()
      api.removeAction=null
    },
    clear() {
      if (storage && storage.getItem(storageKey)!==previous) throw new Error('Session changed')
      storage?.removeItem(storageKey)
      api.cancel()
      previous=null
      data=empty()
    }
  }
  return api
}

export let collection=createCollection()
export function startCollection(sandbox,namespace) {
  let storage
  if (!sandbox) {
    try { storage=globalThis.localStorage } catch { storage={getItem(){throw new Error('Blocked')}} }
  }
  collection=createCollection(storage,namespace ? sessionKey+'.'+namespace : sessionKey)
}
