import { examples, examplePath } from './catalogue.js'
import { paintThumbnail } from './thumbnail.js'
import { coreTargets, targetPoints } from './spatial-catalogue.js'
import { targets3 } from './level3.js'
import { preparePath, paintPreview, tubeCamera, previewCamera } from './previews.js'
import { collection } from './collection.js'
import { player, representatives } from './showcase.js'

// The native modal makes everything outside it inert, including the canvases.
const stages = {
  arrival: {
    title: 'The Orbit Finding Game',
    context: 'How does the shape of a galaxy influence the motion of its stars?',
    mission: 'Change where a star starts, its direction and its speed. Discover three paths in each galaxy and see your own orbits come to life in Orbit Studio.',
    action: 'Start exploring'
  },
  sphere: {
    label: 'Level 1 · Spherical Galaxy',
  },
  disc: {
    label: 'Level 2 · Flattened Galaxy',
    title: 'What if the galaxy changes shape?',
    context: 'Many galaxies, including our Milky Way, have a flattened disc. Does the shape of a galaxy change the kinds of orbits its stars can follow?',
    action: 'Explore the Flattened Galaxy'
  },
  third: {
    label: 'Level 3 · Triaxial Galaxy',
    title: 'What if the galaxy has three different axes?',
    context: 'Until now, our flattened galaxy has looked circular from above. Some galaxies have a different length, width and height. What happens to stellar orbits when we break this symmetry?',
    action: 'Explore the triaxial galaxy'
  },
  complete: {
    label: 'Mission complete',
    title: 'You’ve explored three galaxies!',
    context: 'Changing a star’s launch changes its path. Changing the galaxy’s shape makes new kinds of paths possible.',
    mission: 'Together, billions of stars following different orbital paths help build the galaxies we see in the Universe.',
    action: 'Enter Orbit Studio'
  }
}

export function missionOpen() {
  return document.querySelector('#mission').open || document.querySelector('#studio')?.open
}

export function showTargets(stage,onContinue) {
  showMission(stage,{task:true,onContinue})
}

export function showMission(stage, { review = false, task = review, onContinue, pullback = false } = {}) {
  const panel = document.querySelector('#mission')
  if (panel.open) return
  const overview=stage==='arrival' || stage==='complete'
  const info = stages[stage]
  panel.className = overview ? 'overview '+stage : task ? 'briefing task' : 'briefing'
  const targets=panel.querySelector?.('#missionTargets')
  if (targets) targets.hidden=!task
  const motion=document.querySelector('#showMotion')
  const extra=document.querySelector('#keepExploring')
  let animation, finishEnding
  if (extra) {
    extra.hidden=stage!=='complete'
    extra.textContent='Keep experimenting'
    extra.onclick=()=>close(false)
  }
  document.querySelector('#missionLabel').textContent = info.label ?? ''
  document.querySelector('#missionTitle').textContent = task ? 'Your mission' : info.title
  const context=document.querySelector('#missionContext')
  context.hidden=task
  context.textContent=task ? '' : info.context
  const goal=document.querySelector('#missionGoal')
  goal.hidden=!overview && !task
  goal.textContent=task ? 'Can you make your star follow all three of these paths?' : info.mission ?? ''
  const action = document.querySelector('#missionAction')
  action.textContent = review ? 'Return to exploring' : task ? 'Let’s go →' : info.action
  function close(proceed=true) {
    finishEnding?.()
    animation?.stop()
    const boxes=targets && task && !review ? [...targets.children].map(c=>c.getBoundingClientRect()) : null
    panel.close()
    if (boxes) settleTargets(stage,targets.children,boxes)
    if (!proceed) return
    if (stage==='complete') document.querySelector('#thirdCatalogue .studioLink')?.click()
    return onContinue?.()
  }
  action.onclick = () => close()
  panel.oncancel = event => {
    event.preventDefault()
    if (finishEnding) finishEnding()
    else close(stage!=='complete')
  }
  document.querySelector('#shapes').hidden = !overview
  const reveal=pullback && motion && !matchMedia('(prefers-reduced-motion: reduce)').matches &&
    motion.textContent!=='Play motion'
  const skip=document.querySelector('#skipEnding')
  if (reveal) {
    for (const controls of panel.querySelectorAll(".arrivalBar,.actions")) controls.inert=true
    skip.hidden=false
    panel.classList.add('revealing')
  }
  panel.showModal()
  if (task && targets) {
    animation=player(motion)
    drawTargets(stage,targets,animation)
  }
  if (overview && motion) {
    animation=player(motion)
    document.querySelectorAll('#shapes canvas').forEach((canvas,i)=>{
      const level=i+1
      const saved=collection.entries.filter(record=>record.level===level)
      // Direct practice links can skip entire levels.
      const records=stage==='complete' && saved.length===3 ? saved : representatives(level)
      animation.add(canvas,records)
    })
    if (reveal) {
      finishEnding=playEnding(panel,skip,()=>{
        finishEnding=null
        action.focus({preventScroll:true})
      })
    }
  }
}

// Keep the live Level 3 canvas running behind the modal until its preview
// takes over. The modal blocks edits even while its background is transparent.
function playEnding(panel,skip,done) {
  const space=document.querySelector('#space')
  const scene=document.querySelector('#scene')
  const source=scene.getBoundingClientRect()
  const target=panel.querySelector('figure:last-child canvas').getBoundingClientRect()
  const x=source.width/2, y=source.height*.65/2
  const dx=target.left+target.width/2-source.left-x
  const dy=target.top+target.height/2-source.top-y
  const scale=Math.min(target.width,target.height)/Math.min(source.width,source.height*.65)
  const effects=[]
  function animate(node,frames,delay,duration) {
    const effect=node.animate(frames,{delay,duration,easing:'ease-in-out',fill:'both'})
    effects.push(effect)
    return effect
  }
  space.classList.add('pullback')
  skip.focus()
  scene.style.transformOrigin=x+'px '+y+'px'
  animate(scene,[{transform:'none'},{transform:`translate(${dx}px,${dy}px) scale(${scale})`}],1600,1550)
  for (const node of [...space.children,document.querySelector('#thirdCatalogue')]) {
    if (node!==scene && !node.hidden && !node.classList.contains('dismissed')) {
      animate(node,[{opacity:1},{opacity:0}],1500,550)
    }
  }
  const fade=[{opacity:0},{opacity:1}]
  animate(panel.querySelector('.endingSky'),fade,2050,1150)
  panel.querySelectorAll('figure').forEach((figure,i)=>animate(figure,fade,2550+(2-i)*160,800))
  for (const node of panel.querySelectorAll('.arrivalBar,#missionLabel,#missionTitle,#missionContext')) {
    animate(node,fade,3200,750)
  }
  animate(panel.querySelector('#missionGoal'),fade,3660,700)
  const last=animate(panel.querySelector('.actions'),fade,4140,640)
  function finish() {
    last.onfinish=null
    for (const effect of effects) effect.cancel()
    space.classList.remove('pullback')
    scene.style.transformOrigin=''
    panel.classList.remove('revealing')
    for (const controls of panel.querySelectorAll(".arrivalBar,.actions")) controls.inert=false
    skip.hidden=true
    skip.onclick=null
    done()
  }
  skip.onclick=last.onfinish=finish
  return finish
}

// Integrate once per preview. Keep the spherical paths face-on and move
// the star along them. Rotate the camera for the two spatial missions.
function drawTargets(stage,strip,animation) {
  const third=stage==='third'
  const families=stage==='sphere' ? examples : third ? targets3 : coreTargets
  Object.entries(families).forEach(([type,target],i)=>{
    const canvas=strip.children[i]
    if (stage==='sphere') {
      const points=examplePath(target.star,target.duration)
      animation.addPainter(canvas,(node,t)=>{
        const index=Math.floor(t*160)%points.length
        paintThumbnail(node,points,false,4,index)
      })
    } else {
      const path=preparePath(targetPoints(type,third))
      animation.addPainter(canvas,(node,t)=>{
        const camera=third ? tubeCamera(t+6,animation.paused,target.axis) : previewCamera(t+3,animation.paused)
        paintPreview(node,path,false,camera,third,target.axis)
      })
    }
  })
}

// Fly copies above the scroll container so the paths aren't clipped.
function settleTargets(stage,sources,boxes) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const cards={sphere:'#cards',disc:'#spaceCards',third:'#thirdCards'}
  document.querySelectorAll(cards[stage]+' canvas').forEach((canvas,i)=>{
    const start=boxes[i], end=canvas.getBoundingClientRect()
    if (!end.width || !start.width || end.top>=innerHeight) return
    const copy=sources[i].cloneNode()
    copy.getContext('2d').drawImage(sources[i],0,0,copy.width,copy.height)
    copy.className='flyingTarget'
    copy.style.left=start.left+'px'
    copy.style.top=start.top+'px'
    copy.style.width=start.width+'px'
    document.body.append(copy)
    const transform=`translate(${end.left-start.left}px,${end.top-start.top}px) scale(${end.width/start.width})`
    const timing={duration:760,delay:i*85,fill:'both',easing:'ease-in-out'}
    const flight=copy.animate([{transform:'none'},{transform}],timing)
    flight.onfinish=flight.oncancel=()=>copy.remove()
    canvas.animate([{opacity:0},{opacity:0,offset:.7},{opacity:1}],{...timing,fill:'backwards'})
  })
}
