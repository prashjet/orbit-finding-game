import { artworkPainter } from './artwork.js'
import { fragment, pack, qrMatrix, shareBase } from './share.js'

export async function artworkLink(work,base) {
  const page=new URL('art.html',base)
  return page.href+await fragment(pack([],[work],true))
}

function drawCode(canvas,matrix) {
  const n=matrix.length+8
  canvas.width=canvas.height=n*6
  const g=canvas.getContext('2d')
  g.fillStyle='white'
  g.fillRect(0,0,n*6,n*6)
  g.fillStyle='black'
  matrix.forEach((row,y)=>row.forEach((dark,x)=>{
    if (dark) g.fillRect((x+4)*6,(y+4)*6,6,6)
  }))
  canvas.hidden=false
}

async function copyLink(url,button) {
  try {
    await navigator.clipboard.writeText(url)
    button.textContent='Link copied'
  } catch {
    // LAN HTTP cannot generally use the Clipboard API.
    const input=document.createElement('textarea')
    input.style.cssText='position:fixed;left:-10000px;top:0'
    input.value=url
    button.after(input)
    input.select()
    try {
      button.textContent=document.execCommand('copy') ? 'Link copied' : 'Couldn’t copy. Try scanning again.'
    } finally { input.remove(); button.focus() }
  }
}

export function takeHome(root,animation,work,library,another) {
  root.innerHTML=`
    <div class="handoff">
      <div class="exportPreview"><canvas id="outputArt" aria-label="Your animated artwork"></canvas></div>
      <div class="scan">
        <h3>Scan with your phone to take your artwork home.</h3>
        <canvas id="artCode" hidden aria-label="QR code for this artwork"></canvas>
        <p role="status">Getting your code ready…</p>
        <button id="copyArt" hidden>Copy link instead</button>
      </div>
    </div>
    <div class="homeActions"><button id="backToStudio">← My Artwork</button>
    <button id="another">Create another piece</button></div>`
  const canvas=root.querySelector('#outputArt')
  canvas.dataset.format=work.style.format
  const painter=artworkPainter(work.records,work.style)
  animation.addPainter(canvas,(node,t)=>painter.draw(node,t))
  root.querySelector('#backToStudio').onclick=library
  root.querySelector('#another').onclick=another
  const status=root.querySelector('p')
  const copy=root.querySelector('#copyArt')
  const qr=root.querySelector('#artCode')
  async function prepare() {
    const base=document.querySelector('meta[name=orbit-lan]')?.content || shareBase(location.href)
    if (!base) {
      root.querySelector('h3').textContent='Your artwork is saved in My Artwork.'
      status.textContent='Phone sharing needs the public site or a configured network preview.'
      return
    }
    const url=await artworkLink(work,base)
    copy.hidden=false
    copy.onclick=()=>copyLink(url,copy)
    drawCode(qr,await qrMatrix(url))
    status.hidden=true
  }
  prepare().catch(()=>{
    status.textContent=copy.hidden ? 'Couldn’t make the link. Try reopening this piece from My Artwork.' :
      'This design is too detailed for a clear code. Copy the link instead.'
  })
}
