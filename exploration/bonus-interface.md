# Archived Level 2 bonus interface

The live game now goes directly to Level 3. Resonance detection remains available in developer mode. The catalogue and hint modules and their tests remain in the project. These historical snippets record the previous wiring for a future redesign. The plane restriction has been retired.


```
### Optional resonances

After all three Level 2 discoveries, the final reflection introduces an
optional challenge. **Hunt for resonances** focuses the first bonus card.
**Keep exploring freely** leaves both cards available for later. They track
progress separately. The optional **Restrict motion to a vertical plane** checkbox is
available throughout catalogue play. It zeroes y and vy and restarts the
orbit. Drag in the edge-on editor while the face-on projection is read-only.
Uncheck to resume unrestricted editing from the current state.

Select either extra card repeatedly for a starting patch, direction fan,
then a target for the arrowhead. Green handles indicate placement within
the respective patches. The fourth selection hides the guides. No hint
changes the launch. The classifier accepts bound meridional launches
in any orientation, even without the checkbox. The visual hints assume x–z.

Developer mode also reports section returns, estimated vertical/horizontal
frequency ratio, phase widths in turns, shape checks and phase reversal.
See [calibration and limitations](exploration/bonus.md) for reproduction
steps, accuracy and timing. The classifier lives in `src/resonance.js`
and the fitted guides in `src/resonance-hints.js`.
```

```html
<section id="bonus" hidden>
      <div>
        <h3><button class="brief" id="bonusBrief">Optional mission</button></h3>
        <p id="bonusGoal"><strong>Discover two resonant patterns.</strong> Try a vertical slice through the galaxy.</p>
        <div id="bonusProgress" role="status">0 of 2 orbits discovered</div>
      </div>
      <div id="bonusCards"></div>
    </section>
```

```js
bonus: {
    label: 'Optional bonus challenge',
    title: 'The hidden rhythms of stellar motion',
    context: 'You’ve seen how the shape of a galaxy influences the paths its stars can follow. What happens when a star’s horizontal and vertical motions fall into a repeating rhythm? Astronomers call this orbital resonance.',
    mission: 'Discover two resonant orbits. Try restricting the star’s motion to a vertical slice through the galaxy. Select a card for visual hints.',
    action: 'Hunt for resonances'
  }
```

```js
function unlockBonus() {
    document.querySelector('#discGoal').hidden = true
    toThird.hidden = false
    discoverBonus = createBonusCatalogue(message,state,previews)
    document.querySelector('#spaceCatalogue').scrollTop = 0
    if (entry === '2-end') return
    showMission('bonus', {
      onNext: openThird,
      onContinue: () => document.querySelector('#bonusCards').children[0].focus()
    })
  }
```

```js
if (discoverBonus && r.type) {
          // Wait for roughly a full pattern in the live animation.
          const cycles = r.type === 'banana' ? 1.5 : 3
          pending = { result:{...check.result,type:r.type}, delay:Math.max(3,cycles*check.result.period/speed) }
        }
```

```css
#bonus {
  border: 1px solid #a99bff99;
  background: linear-gradient(120deg, #342956f5, #171c39f5);
  border-radius: 16px;
  padding: 12px;
}
#bonus p { color: #f0edff; font-size: 14px; margin: 8px 0 12px; }
@media (max-width: 640px), (max-height: 560px) {
  #bonus { padding: 7px; font-size: 12px; }
  #bonus p { margin: 4px 0; font-size: 12px; }
}
#bonusProgress { color: var(--accent); font-size: 14px; margin: 0; }
#bonusCards { grid-template-columns: repeat(2, minmax(0,1fr)); grid-template-rows: auto; gap: 6px; }
#bonusCards button { display: flex; flex-direction: column; padding: 5px 2px; gap: 2px; }
#bonusCards strong, #bonusCards em { align-self: center; text-align: center; font-size: 12px; }
#bonusCards small { font-size: 10px; }
#bonusCards canvas { width: min(100%, 76px); }
#bonusCards button.active { border-color: var(--accent); background: #19304a; }
```
