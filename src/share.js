import { artworkKey, orbitRecord } from './collection.js'
import { settingsFor, presets } from './artwork.js'

// Optional HTTPS deployment for local demos. Leave blank on GitHub Pages.
export const publicBase=''
export function shareBase(href,override=publicBase) {
  const page=new URL(href)
  const local=url=>url.protocol!=='https:' || /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)/i.test(url.hostname) || /\.(local|localhost)$/.test(url.hostname)
  const url=local(page) && override ? new URL(override) : page
  return local(url) ? '' : url.origin+url.pathname
}

// v1 fixes the family order, potentials, integration and rendering defaults.
// Encode only launch coordinates and changed display settings. Each launch
// appears once even when several saved designs use it.
const families=['circular','radial','rosette','tube','box','loop','short','long','box']
const fields=['x','y','z','vx','vy','vz']
const keys=['yaw','tilt','zoom','rotate','format','speed','spin','caption','preset',
  'background','galaxy','accent','mode','light','opacity','halo','stars','offsetX','offsetY']
const lineKeys=['trail','star','width','glow','alpha','radius','brightness','length']
const enums={format:['Portrait','Square','Landscape'],caption:['None','Names','Model details'],
  preset:Object.keys(presets),mode:['Luminous','Nebula','Contours','Hidden']}
const ranges={yaw:[-180,180],tilt:[-90,90],zoom:[.45,1.1],speed:[.25,4],spin:[1,36],
  light:[.1,2],opacity:[0,1],halo:[.3,1.6],offsetX:[-.45,.45],offsetY:[-.45,.45],
  width:[.5,5],glow:[0,24],alpha:[.1,1],radius:[1.5,10],brightness:[.1,2],length:[3,100]}
function check(ok) {
  if (!ok) throw Error('This transfer is incomplete or needs another version of Orbit Studio.')
}
function changes(obj,base,fields) {
  return fields.flatMap((k,i)=>obj[k]===base[k] ? [] : [i,obj[k]])
}
function restore(obj,fields,values) {
  check(Array.isArray(values) && values.length%2===0 && values.length<=fields.length*2)
  for(let i=0;i<values.length;i+=2) {
    const k=fields[values[i]], v=values[i+1]
    check(Number.isInteger(values[i]) && k)
    if (ranges[k]) check(Number.isFinite(v) && v>=ranges[k][0] && v<=ranges[k][1])
    else if (enums[k]) check(enums[k].includes(v))
    else if (typeof obj[k]==='boolean') check(typeof v==='boolean')
    else check(typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v))
    obj[k]=v
  }
}

export function pack(entries,works,solo=false) {
  const table=[]
  function ref(r) {
    const code=(r.level-1)*3+families.slice((r.level-1)*3,r.level*3).indexOf(r.type)
    const row=[code,...fields.map(k=>r.initial[k])]
    let index=table.findIndex(item=>item.every((v,i)=>v===row[i]))
    if (index<0) index=table.push(row)-1
    return index
  }
  const ids=entries.map(ref)
  const designs=works.map(({records,style})=>{
    const base=settingsFor(records)
    return [records.map(ref),changes(style,base,keys),
      ...records.map(({type})=>changes(style.lines[type],base.lines[type],lineKeys))]
  })
  return JSON.stringify([1,solo,table,ids,designs])
}

export function unpack(raw) {
  check(typeof raw==='string' && raw.length<=2000000)
  const [version,solo,table,ids,designs]=JSON.parse(raw)
  check(version===1 && typeof solo==='boolean' && Array.isArray(table) && table.length<=3009 &&
    Array.isArray(ids) && ids.length<=9 && Array.isArray(designs) && designs.length<=1000)
  check(solo ? designs.length===1 && !ids.length : ids.length || designs.length)
  const pool=table.map(row=>{
    check(Array.isArray(row) && row.length===7 && Number.isInteger(row[0]) && row[0]>=0 && row[0]<9)
    const level=1+Math.floor(row[0]/3)
    const initial=Object.fromEntries(fields.map((k,i)=>[k,row[i+1]]))
    check(Object.values(initial).every(v=>Number.isFinite(v) && Math.abs(v)<=10000))
    check(row.slice(1).some(value=>value!==0))
    check(level!==1 || (initial.z===0 && initial.vz===0))
    return orbitRecord(level,families[row[0]],initial)
  })
  const read=i=>{check(Number.isInteger(i) && pool[i]);return pool[i]}
  const entries=ids.map(read)
  check(new Set(entries.map(r=>r.level+r.type)).size===entries.length)
  const works=designs.map(row=>{
    check(Array.isArray(row) && Array.isArray(row[0]) && row[0].length<=3 && row.length===row[0].length+2)
    const records=row[0].map(read)
    artworkKey(records)
    const style=settingsFor(records)
    restore(style,keys,row[1])
    records.forEach(({type},i)=>restore(style.lines[type],lineKeys,row[i+2]))
    return {records,style}
  })
  return {solo,entries,works}
}

async function transform(bytes,stream,limit) {
  const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader()
  const chunks=[]
  let total=0
  while(true) {
    const {value,done}=await reader.read()
    if (done) break
    total+=value.length
    if (total>limit) {
      await reader.cancel()
      throw Error('Too large for a link. Use a collection file instead.')
    }
    chunks.push(value)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}

export async function fragment(raw) {
  const bytes=await transform(new TextEncoder().encode(raw),new CompressionStream('deflate'),5800)
  return '#orbit1='+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export async function reconstruct(hash) {
  check(/^#orbit1=[A-Za-z0-9_-]{1,7800}$/.test(hash))
  const bytes=Uint8Array.from(atob(hash.slice(8).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  const raw=await transform(bytes,new DecompressionStream('deflate'),2000000)
  return unpack(new TextDecoder().decode(raw))
}

export async function qrMatrix(url) {
  if (url.length>1100) throw Error('Too much detail for a reliable QR. Copy the link, share one artwork or use the file.')
  const {default:qrcode}=await import('../vendor/qrcode.js')
  const qr=qrcode(0,'M')
  qr.addData(url,'Byte')
  qr.make()
  const n=qr.getModuleCount()
  return Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>qr.isDark(y,x)))
}
