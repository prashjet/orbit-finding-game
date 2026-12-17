# Meridional orbit survey

**Playtest the loop first and a guided banana second.** A student can find a loop with a vertical push from rest at a horizontal offset. A banana is distinctive and remains recognisable under small velocity errors, but occupies only a few percent of a typical fixed-energy section. I would offer a starting position and let students tune the arrow. A 3:2 fish is a plausible stretch goal. The 4:3 braid is easy to recognise at its centre and hard to find unaided.

[Interactive atlas](index.html) · [Seven sections](sections.png) · [Orbit gallery](families.png) · [Launch sensitivity](accessibility.png) · [Initial conditions](launches.csv)

Open the self-contained HTML locally, even offline. Choose an energy, click a section point, or Shift-click for a fresh launch at the cursor. The buttons under the path include periodic solutions where found. The full section uses 180 starts for visual clarity. The gold overlay is recomputed at full precision. Change the path duration to distinguish a thin periodic curve from a near-resonant orbit that fills in. Expand **New numerical survey** to change energy, step, return count, sampling density and seed. The new survey runs locally.

## What appears in the sections

All ratios here mean **vertical cycles : signed horizontal cycles**. A 2:1 candidate makes two upward crossings in one horizontal cycle. The two sides of the symmetry axis are kept separate.

![Representative orbits at equal physical aspect ratio](families.png)

- **1:1 loops.** Two large regions surround opposite senses of circulation. Even though Lz vanishes, the star can circulate in the x–z plane. The occupied fraction increases markedly from E = −0.45 to −0.20. No 1:1 loop region was detected at the tighter sampled energies. The survey does not locate the bifurcation.
- **2:1 bananas.** Each launch visits two narrow arcs in opposite quadrants of the section. The two mirror orientations together produce four arcs. The periodic parent retraces a curved path, while a trapped neighbour traces a thicker crescent. At E = −0.20 a different 2:1 parent traces a figure eight, with section points near the x turning points. A frequency-only challenge would conflate the two.
- **3:2 fish and 4:3 braid.** The periodic orbits return after three and four upward passages. The fish at −0.30 has a generous neighbourhood once close to its centre. At −0.45 the braid is much more sensitive to the combination of arrow direction and speed. These are descriptive shape labels.
- **Boxes and regular motion.** At −0.95 and −0.85 most of the section consists of smooth nested curves. The box example at −0.85 has horizontal cycles per vertical cycle of 0.535330 and 0.535323 in successive 160-return windows. It paints a box over time, with no evidence of a low-order lock. Finite integration cannot establish irrationality. Some extended orbits show much larger drift, for example 0.920 to 0.893 for the final CSV sample. No chaos classification was attempted.

## Section area and finite-time checks

Counts below are **candidate starts** per uniform-area sample, not fractions of all stellar orbits or probabilities for human players. The main survey used 320 upward returns at both h = 0.01 and 0.005. Counts shown here require the fine-step screen to persist over 1,280 returns. The more populous rows combine an extra 720 samples with the 180 displayed in the atlas. Percentages refer to the full signed section, including mirror images.

| E | Starts | Loop region | Banana | Other 2:1 | 3:2 | 4:3 | Peak absolute energy error at h = .005, 320 returns |
|---:|---:|---:|---:|---:|---:|---:|---:|
| −0.95 | 180 | 0 | 0 | 0 | 0 | 0 | 1.35e−6 |
| −0.85 | 900 | 0 | 27 (3.0%) | 0 | 0 | 0 | 3.53e−6 |
| −0.75 | 180 | 0 | 6 (3.3%) | 0 | 0 | 0 | 5.69e−6 |
| −0.60 | 900 | 0 | 25 (2.8%) | 0 | 2 | 0 | 9.11e−6 |
| −0.45 | 900 | 104 (11.6%) | 20 (2.2%) | 0 | 4 | 6 | 1.26e−5 |
| −0.30 | 180 | 64 (35.6%) | 3 (1.7%) | 0 | 3 | 1 | 1.57e−5 |
| −0.20 | 180 | 81 (45.0%) | 0 | 1 | 6 | 4 | 1.76e−5 |

Sampling uncertainty matters. For example, 25/900 gives an approximate 95% Wilson interval of 1.9–4.1%. Zero hits in 180 still allows an area of roughly 1.7% by the rule of three. Thin high-order chains may be missed, and a slowly circulating or sticky orbit can imitate trapping. The screens are deliberately conservative around the selected shapes.

![Accessible boundaries and representative launches](sections.png)

## Trying the launches in Level 2

All examples start with y = z = vy = 0 and positive vz. Full precision and periods are in [launches.csv](launches.csv). The existing game uses 6 simulation time units per second and h = .01. The path is sampled for display over at most about 24 seconds.

| Shape | E | x | vx | vz | Seconds per full parent period |
|---|---:|---:|---:|---:|---:|
| Loop | −0.45 | 0.730421 | 0 | 0.845606 | 1.88 |
| Banana | −0.60 | 0.667683 | 0.521352 | 0.437621 | 1.86 |
| Fish | −0.30 | 0.474813 | 0.610130 | 0.913470 | 9.18 |
| Braid | −0.45 | 0.564678 | 0.355972 | 0.845466 | 7.45 |
| Figure eight | −0.20 | 4.594643 | 0 | 0.159161 | 8.50 |
| Box-like sample | −0.85 | −0.229997 | −0.181116 | 0.465090 | — |

In the game, enter Level 2, rotate and continue. First click an empty spot on the horizontal centreline of the **face-on** panel without dragging. That sets y and vy to zero to pointer precision. In **edge-on**, start at the required x on the midplane and drag by (2.4 vx, 2.4 vz) in world units, positive z upward. Avoid grabbing the old marker for a fresh start. One length unit is the shorter panel dimension divided by six. For a 240 px high landscape panel the banana starts 26.7 px right of centre and the arrow extends 50 px right and 42 px up. The loop starts 29.2 px right of centre with an 81.2 px upward arrow. A wide panel is needed for x = 4.59. Use the atlas for exact launches. The game has no numerical entry and a small unintended y or vy can break the meridional constraint.

### How precise must the drag be?

![Fixed energy islands, perturbed trajectories and velocity grids](accessibility.png)

At each listed centre the numerical probe held x fixed and varied vx and vz independently over ±0.04 in steps of 0.01. Energy was free to change. The middle panels show 24 crossings, while the tests use 240 returns at the game timestep. The loop passed 81/81 tests, the banana 47/81, the fish 40/81 and the braid 9/81. These measure persistence of section topology or phase locking, not whether a novice would recognise the shape. A separate integer-pixel check rounded both the marker and arrow endpoint for 25, 40 and 50 CSS px per unit. The listed loop, banana and fish passed at all three scales. The braid passed only at 40. This assumes a centre aligned to the pixel grid, perfect y = vy = 0 and an informed launch. It does not measure free 3D accessibility or student behaviour.

## Numerical method

The scripts import the game's unmodified Miyamoto–Nagai module (GM = 1, a = 0.8, b = 0.2) and kick–drift–kick leapfrog. At z = 0 the potential is −1/√(1+x²). Uniform rejection sampling inside the following boundary retains the correct area element dx dvx, including the velocity taper at large |x|.

```text
|x| ≤ √(E⁻² − 1)
|vx| ≤ √[2(E + 1/√(1+x²))]
vz = +√[2(E + 1/√(1+x²)) − vx²]
```

The boundary itself is excluded. On each negative-to-nonnegative z step, linear interpolation at the zero gives x, vx and time. The launch is excluded from the return count. Energy is checked after every full step. Display caches quantise section coordinates only, to about 1/32000 of each half-range. All analysis uses double precision.

The horizontal phase uses atan2(x,vx) in turns, unwrapped by counting downward x zeros. Its long-run slope per upward return estimates νx/νz. The atlas reports the reciprocal, except for strictly axial motion. For a candidate m:n the unwrapped phase minus k n/m must remain bounded. For 3:2 and 4:3 the screen requires a range below 0.25 turns in every residue class k mod m. The 1:1 region requires x to keep one sign on all upward returns. For a banana, x must alternate sign and x vx must keep one sign. Alternating x alone flags the other 2:1 candidates. These are empirical screens for this section, not general classifiers. A visual box or short near-return alone was never counted as a resonance.

**Independent checks.** Halving h reduced the worst absolute energy error over the paired surveys from 7.03e−5 to 1.76e−5. All 81 banana candidates agreed under refinement and survived the longer run. Two of the 320-return 3:2 candidates at −0.75, one 4:3 at −0.60 and one other 2:1 at −0.85 failed the long test. The loop count at −0.20 changed from 83 to 82 to 81 across the coarse, fine and long runs.

Newton shooting solved Pᵐ(x,vx) = (x,vx) on each fixed-energy section at h = .0025 and .00125. The 13 selected parents have the stated horizontal cycle count over m returns. Centres changed by less than 6e−5 in each launch coordinate. Central differences (offset 1e−5) gave return-map determinants within 0.002 of one and traces strictly between −2 and +2 at both steps. This is evidence for elliptic stability **in the meridional section**. It does not establish stability to nonzero Lz. At −0.60 the 2:1 trace is about 1.914. At −0.45 the 1:1 trace is −1.781. Over 1,280 returns the largest distance of every mth return from the numerical centre, in the unscaled (x,vx) norm across all 13 parents, was below 0.0015 at the game step and 0.00035 at half step. See [shooting data](centers.json) and [long integrations](followup.json).

## Reproduce

Run from this directory. The offline atlas needs no dependencies. Rebuilding the numerical dataset uses Node.js and the plot scripts need Python with NumPy and Matplotlib. The raw survey files occupy about 170 MB and are ignored by Git.

```sh
# Positional arguments are step, return-map sample size, returns, energies, seed.
for h in .01 .005; do
  node survey.mjs "$h" 180 320 -.95,-.85,-.75,-.6,-.45,-.3,-.2 2917
  node survey.mjs "$h" 720 320 -.85,-.6,-.45 8831
done
node centers.mjs
node examples.mjs
node tolerance.mjs
node pixel.mjs
python3 stats.py
node validate.mjs
node loops.mjs
node followup.mjs
python3 figures.py
node build.mjs
node --test orbit.test.js
```

The cached presets use the first 180 fine-step launches. The builder embeds the local physics, integration and viewer scripts into a single static HTML file. Custom surveys with the same energy, step and seed overwrite the corresponding raw file. Retain the supplied settings when regenerating the published tables.
