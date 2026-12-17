# Orbit Lab

A browser playground for exploring how a star moves through a spherical galaxy.
Press anywhere to place the star, drag in the direction you want it to move,
then release. A longer arrow gives a higher speed. Try copying the dotted
example, then shorten the arrow. A click without dragging drops the star
from rest. Clear the trail with **Clear orbit** or start a fresh drag.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1`
and open [the playground](http://127.0.0.1:8000/). Use HTTP so the browser
can load ES modules. No installation or build is needed.

Run `node --test` with Node.js 22 or newer. GitHub Actions runs the same
suite on every push and pull request. The tests check the force, circular
motion, energy, angular momentum and convergence. They compare maximum
errors throughout an orbit against second-order error scales or roundoff.
The convergence test compares three resolutions at the same final time.

## Publish on GitHub Pages

After creating an empty GitHub repository named `orbit-finding-game`, replace
USERNAME below and push the local branch.

```sh
git remote add origin https://github.com/USERNAME/orbit-finding-game.git
git push -u origin main
```

In repository **Settings → Pages**, choose **Deploy from a branch**, select
**main** and **/(root)**, then save. The site uses relative asset paths and
an empty `.nojekyll` file for direct static hosting at
`https://USERNAME.github.io/orbit-finding-game/`.

## Model

The star is a test particle moving in a plane through the centre of a
fixed Plummer sphere. Set GM = b = 1. For position **r** = (x, y) and
velocity **v** = (vx, vy), the equations in dimensionless units are

```text
r² = x² + y²
Φ = -1 / √(1 + r²)
a = -∇Φ = -(x, y) / (1 + r²)^(3/2)
E = (vx² + vy²)/2 + Φ
Lz = x vy - y vx
```

E and Lz are per unit mass. A circular orbit needs tangential speed
r / (1 + r²)^(3/4). With zero potential at infinity, initial E ≥ 0
allows escape. We stop when such a star is moving outward beyond the
screen. Bound stars keep moving offscreen and can return.

Each kick–drift–kick leapfrog step takes h = 0.01, one hundredth of
the core dynamical time. In order, using the updated values at each line,

```text
v ← v + (h/2) a(r)
r ← r + h v
v ← v + (h/2) a(r)
```

The animation accumulates three simulation time units per real second,
takes whole steps and carries fractional time forward. Frame gaps above
100 ms are capped to avoid long catch-up loops after tab suspension.

## Canvas and controls

For CSS dimensions W × H, set s = min(W,H)/8 pixels per unit. The canvas
point (X,Y) = (W/2 + sx, H/2 − sy) puts the origin at the centre with y
upward. Invert this mapping for pointer positions. A drag by (ΔX, ΔY)
pixels sets (vx, vy) = (ΔX, −ΔY)/(2.4s). The factor 2.4 gives room to
aim near circular speed. Backing buffers scale by up to 2× for sharpness.

The glow is illustrative. The central speckles sample the projected
Plummer mass fraction r²/(1+r²). The trail uses a separate bitmap for
bounded memory. Resizing rescales it and can crop past segments.

## Files

- `index.html` and `style.css` provide the full-screen canvas and controls.
- `main.js` handles pointer input, launch state and the animation clock.
- `src/render.js` draws the galaxy, arrow, star and trail and maps coordinates.
- `src/plummer.js` supplies potential(x, y) and acceleration(x, y).
- `src/physics.js` accepts a field module with those functions and implements
  leapfrog and the conserved quantities independently of the browser.
- `test/physics.test.js` contains the numerical checks.
