// Re-run with node exploration/recognition.mjs from the repository root.
import { readFileSync } from 'node:fs'
import { analyseSpatial } from '../src/spatial-classification.js'
import { targets, targetStar } from '../src/spatial-catalogue.js'

const csv = readFileSync(new URL('launches.csv',import.meta.url),'utf8')
for (const row of csv.trim().split('\n').slice(1)) {
  const [family,E,x,y,z,vx,vy,vz] = row.split(',')
  const r = analyseSpatial({ x:+x,y:+y,z:+z,vx:+vx,vy:+vy,vz:+vz })
  console.log(family,E,r.type ?? 'unclassified')
}

// At these positive/negative x-axis starts, vy is purely azimuthal.
for (const type of ['box','loop']) {
  const s = targetStar(type)
  for (const speed of [.005,.01,.015,.02,.025,.04]) {
    const counts = {}
    for (const vy of [-speed,speed]) {
      for (const dx of [-.01,0,.01]) {
        for (const dz of [-.01,0,.01]) {
          const r = analyseSpatial({...s, vy, vx:s.vx+dx, vz:s.vz+dz})
          const outcome = r.type ?? 'unclassified'
          counts[outcome] = (counts[outcome] ?? 0)+1
        }
      }
    }
    console.log(type,speed,counts)
  }
}

const examples = Object.keys(targets).map(targetStar)
const times = []
for (let i=0; i<500; i++) {
  const start = performance.now()
  analyseSpatial(examples[i%examples.length])
  times.push(performance.now()-start)
}
times.sort((a,b)=>a-b)
console.log('Milliseconds per launch, median and p95', times[249],times[474])
