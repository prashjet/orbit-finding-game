import { collection } from './collection.js'

// Keep the two actions separate for keyboard and touch users. The original
// card remains a button that opens its explanation.
export function offerReplacement(card,replace,onSaved) {
  const group=document.createElement('div')
  group.className='curation'
  const action=document.createElement('button')
  action.className='replace'
  action.textContent='Replace with current orbit'
  card.replaceWith(group)
  group.append(card,action)
  collection.removeAction=()=>group.replaceWith(card)
  action.onclick=()=>{
    const saved=replace()
    if (!saved) return
    onSaved(saved)
    card.focus({preventScroll:true})
  }
}
