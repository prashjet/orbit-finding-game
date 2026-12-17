# A triaxial galaxy for a possible third level

**Keep GM = 1, b = 0.2, aᵧ = 0.4 and a_z = 0.8 for playtesting.** The three targets have generous local launch regions, with different axes of circulation visible at a glance in the right projections. The greatest risk is awarding a regular box too early. The next design question is how to let students look along x. The existing x–y and x–z editors both view an x tube from the side.

[Seven-page visual atlas](atlas.pdf) · [Initial conditions and frequencies](launches.csv) · [Robustness](robustness.csv) · [Survey tables](summary.txt) · [Detailed numerical checks](checks.json)

![Representative orbits in four views](families.png)

## First launches to try

Each tuple is (x,y,z) or (vx,vy,vz). All three rows use the same static field. The thumbnails in the atlas scale each row independently. S1 has a central hole in x–y, L1 in y–z. B4 approaches within 0.009 of the centre over 240T, reverses around every axis and has appreciable extent in all three dimensions.

| ID | Family | Position | Velocity | E | RMS thickness |
|---|---|---|---|---:|---:|
| S1 | Short-axis tube | (1.60, 0, 0) | (0, 0.50, 0.27) | −0.346 | 0.21 |
| L1 | Long-axis tube | (0, 1.40, 0) | (0.22, 0, 0.52) | −0.326 | 0.41 |
| B4 | Spatial box candidate | (0.53, 0.28, 0.40) | (0.05, 0.03, 0) | −0.651 | 0.42 |

The [launch table](launches.csv) includes three short tubes, three long tubes, five box candidates and C1, a deliberately ambiguous comparison. Reproduce them with [examples.mjs](examples.mjs) and [tracks.mjs](tracks.mjs). No changes to the game are required or included.

### Launch guidance and tolerances

* **Short axis.** Start on the long axis, give a sideways push in y and add vertical velocity. Holding the other S1 coordinates fixed, every tested vz from 0.14 to 0.44 in steps of 0.02 passed the 200T screen. Smaller pushes often remained too thin. The target is forgiving locally, though relatively rare in a blind search.
* **Long axis.** Move out along y, aim upward in z, then add x velocity. With L1's other coordinates fixed, vx = 0 was planar, 0.02 was too thin and every sampled value from 0.04 to 0.44 passed. Starting along z with a y push also works. A useful hint would be to look down the long axis and seek an open centre. See the [velocity sweeps](slice.csv).
* **Box.** Start away from all three principal planes but well inside the galaxy, then use a very short arrow. Look for independent reversals in all three views. Dense trails alone are inconclusive. An inner region around B4 favours relatively stable examples.

The six-coordinate perturbations used 96 independent uniform vectors per example, rescaled to three sizes. The same draws were deliberately reused across examples and sizes. These counts measure local tolerance, **not student success rates**. The editor scale is min(width,height)/6 CSS pixels per unit. At 40 px/unit, one pixel changes position by 0.025 or speed by 1/96 because the arrow scale is 2.4. Each coordinate was perturbed separately and simultaneously, equivalent to errors in base placement and arrow displacement. If a student independently misses both endpoints, the resulting velocity error can be greater. At 20 px/unit a 3 px error equals the widest trial below.

| 200T label retained out of 96 | ±1 px | ±3 px | ±6 px |
|---|---:|---:|---:|
| S1 | 96 | 94 | 94 |
| L1 | 96 | 96 | 96 |
| B4 | 95 | 94 | 85 |
| S3 | 81 | 65 | 63 |
| B5 | 96 | 94 | 62 |

The widest trials span ±0.15 in position and ±0.0625 in velocity. The samples are finite, so small non-monotonic changes are expected. L1's perfect count is local to these samples.

## Survey design and model choice

[The field](field.js) uses the supplied analytic gradient. With Y = √(y²+b²) and Z = √(z²+b²), S = x²+y²+z²+b²+aᵧ²+2aᵧY+a_z²+2a_zZ. The potential is −GM/√S and acceleration is −GM (x, y(1+aᵧ/Y), z(1+a_z/Z)) / S^(3/2). At aᵧ = 0 the denominator becomes √(x²+y²+(a_z+Z)²). The implementation delegates that exact default case to Level 2 for identical floating-point behaviour. Central differences, equality with Level 2 and a 2,000-step paired integration are tested.

The same 960 starts were used in each of four static models. For the proposed model energies span −0.838 to −0.112 with median −0.421. The reference clock T = 2π(1+(−2E)^−1.5) gives a convenient core-to-Kepler time scale in these units. It is not a measured period. Median T was 14.41. Integrations used the game leapfrog at h = 0.01 and diagnostic samples every 0.1.

* 384 free launches used independently isotropic position and velocity directions, uniform radius 0.25–2.25 and uniform speed fraction 0.05–0.70 of local escape speed in the 0.4 model.
* Three sets of 144 starts used uniform r = 0.45–2, tangential speed v = 0.32–0.68 and perpendicular speed u = 0.06–0.32. The launches were (r,0,0,0,v,u), (0,r,0,u,0,v) and (0,0,r,u,v,0). The common random numbers facilitate comparison.
* 144 slow starts drew x = 0.2–1.35, y = 0.18–1.1 and z = 0.15–0.95 independently and isotropic velocity of magnitude 0.01–0.18. Reflection symmetry permits using a single octant here.

**Matched comparison at 80T.** Each structured column counts just the intended target. Axis intercepts are measured on the equipotential through (1,0,0), a proxy for visual separation of the axes.

| aᵧ | x : y : z intercepts | Free S / L / B of 384 | S of 144 | L from y of 144 | L from z of 144 | Slow B of 144 |
|---:|---|---|---:|---:|---:|---:|
| 0.2 | 1 : .854 : .581 | 68 / 52 / 116 | 61 | 70 | 98 | 117 |
| 0.3 | 1 : .793 : .581 | 51 / 74 / 108 | 57 | 97 | 111 | 105 |
| 0.4 | 1 : .740 : .581 | 34 / 97 / 95 | 53 | 113 | 118 | 90 |
| 0.5 | 1 : .692 : .581 | 29 / 108 / 85 | 52 | 121 | 121 | 72 |

At 0.4 the intermediate axis is well separated from both others. Increasing to 0.5 gains little for long tubes and costs boxes. **0.3 is the alternative** if unaided short-tube discovery proves difficult. The sample design deliberately favours tubes and cannot estimate phase-space volumes.

**Longer check at 200T for aᵧ = 0.4**

| Start group | Short | Long | Box candidate | Unclassified |
|---|---:|---:|---:|---:|
| Free | 33 | 88 | 78 | 185 |
| Short targeted | 55 | 0 | 25 | 64 |
| Long from y | 5 | 110 | 7 | 22 |
| Long from z | 0 | 117 | 0 | 27 |
| Slow | 0 | 3 | 64 | 77 |

Both centrally pinched and centrally broad long tubes appear. For 333 long tubes at 80T, bin |x|/max|x| into six intervals and compare the 95th percentile of √(y²+z²) in the last and first bins. The ratio exceeds 1.05 in 66 and falls below 0.95 in 231. These shapes are suggestive of inner and outer branches. A width proxy alone cannot establish distinct dynamical families. I would keep a single long-axis target.

## Recognition and numerical checks

![Angular momentum, winding and energy errors](diagnostics.png)

[measure.js](measure.js) computes three angular momenta over time. For each axis the sign score is |mean(sign L)|. Winding coherence is |sum Δθ| / sum |Δθ| in the perpendicular plane, with signed increments from atan2 of the cross and dot products. Net turns are |sum Δθ|/(2π). Sign changes and reversals near an axis can be hard to resolve. All cuts below are provisional.

* Reject if max radius exceeds 3.9, sampled relative energy error exceeds 0.001 or √(λmin/trace) < 0.13 for the uncentred second moment of position. This thickness rejects motion near **any** plane through the centre. It also excludes some genuine thin tubes by design.
* Require exactly one axis with sign score at least 0.98, coherence at least 0.95 and at least two net turns. Count only z or x. Angular momentum magnitudes can and do vary.
* Require box candidates to cross each coordinate zero at least four times, have all sign scores below 0.80 and coherences below 0.55 and pass a divergence screen. Otherwise abstain. A nearby trajectory starts displaced by 6×10⁻⁹ in x and 8×10⁻⁹ in vy. Every two simulation units rescale its six-dimensional separation to 10⁻⁸ and sum the natural logs of the stretch factors. Reject boxes at growth ≥10. This single-direction finite-time diagnostic is sensitive to slow chaos and regular shear. It does not prove regularity. Tube labels describe sustained circulation regardless of chaos.

![Divergence, frequency comparisons, launch sweeps and tube widths](checks.png)

**Independent checks on the examples.** Integrate for 240T at each timestep and compare the strongest coordinate frequencies in the first and second halves using Hann-windowed FFTs, 8× zero padding and local log-peak interpolation. The components perpendicular to the rotation axis share the leading frequency for S1 and L1. B4 has three distinct lines near 0.09781, 0.14780 and 0.17620 cycles/unit. Its largest fractional peak drift is below 10⁻⁶ at both steps. B1–B3 have nearly evenly spaced dominant frequencies, suggesting resonant box structure. B3 avoids the centre by about 0.22. The screen groups such boxlets with boxes. S2 retains circulation but shows elevated separation growth and ~0.24% peak drift. Prefer S1.

C1 looks box-like at 16T, yet growth reaches 58.7 by 240T and its peak drift is 7.1% (1.7% at half step). Both runs suggest irregular motion. Strongest spectral lines can also switch in a regular orbit. No single diagnostic conclusively separates chaos from trapping.

The maximum sampled |ΔE/E| over the 960 default 200T runs was 1.16×10⁻⁴ and the median was 1.67×10⁻⁵. In a systematic subsample of every tenth launch, 95/96 labels survived h = 0.005. One long tube became ambiguous. All 12 atlas labels agreed between steps at 240T. Peak relative energy errors for S1, L1 and B4 were about 1.33×10⁻⁵, 5.6×10⁻⁶ and 1.41×10⁻⁵, dropping by about four at half step. Energy conservation does not guarantee phase agreement.

### Short-window experiment

Each cell gives **confirmed / awarded** against the 200T reference. All additional awards became ambiguous, with no switches between named targets. Short windows and references use prefixes of the same integrations, so this measures persistence under those cuts.

| Window | Short (93 reference) | Long (318) | Box (174) |
|---|---:|---:|---:|
| 4T | 88 / 110 | 293 / 347 | 164 / 299 |
| 8T | 89 / 107 | 316 / 362 | 173 / 337 |
| 16T | 90 / 102 | 317 / 354 | 173 / 331 |
| 32T | 90 / 97 | 318 / 346 | 174 / 283 |
| 80T | 91 / 92 | 318 / 333 | 174 / 222 |

**Try a 16T look-ahead with abstention.** For early boxes additionally require E < −0.54 and growth < 4. This empirically favours inner, slow launches. It confirmed 95/104 awards while missing 79/174 reference boxes. The cut is a playability compromise specific to these parameters. A longer run for borderline cases is preferable if completeness matters.

A fresh set of 400 jittered launches (100 per group in [holdout.mjs](holdout.mjs)) gave 64/68 short, 94/114 long and 64/75 conservative box awards confirmed. The 35 excess labels became ambiguous. The early screen missed 4 short, 0 long and 25 box reference labels. Treat these numbers as validation against a finite numerical definition, not exact false-positive rates for real orbit families.

The 16T calculation including the shadow took 1.15 ms median and 1.98 ms at the 95th percentile on local Node for the first 320 free starts. At 32T these times were 2.14 and 3.95 ms. Browser workloads will differ. At the game speed of six simulation units/s the median 16T window would take 38 seconds on screen. Integrating a private copy ahead of the displayed star makes sense. A 6T path like the gallery takes about 11–18 seconds for the three chosen examples. Consider showing the evolving pattern before announcing a discovery.

## Breaking symmetry

![Fixed-launch comparison](transition.png)

**Use x = 0.9 and vy = 0.576744655, all other coordinates zero.** This is the circular launch vy = r/(1+r²)^(3/4) in the axisymmetric field. For each aᵧ restart from that same state in a separate static field. Over four original periods the minimum radius drops from 0.90 to about 0.26 and the y extent grows to 1.20. The central opening narrows and the path develops several distinct lobes. Starting at 2 changes too little and 0.6 quickly becomes centre-crossing in appearance. The equatorial plane stays invariant throughout. This comparison illustrates loss of rotational symmetry without claiming a time-dependent simulation.

## Reproduce

Run in this directory with Node 22+, Python, NumPy and Matplotlib. Raw traces under raw/ are regenerated locally and ignored by Git. Run the full test suite from the repository root with `node --test`.

```sh
for a in .2 .3 .4 .5; do node survey.mjs "$a"; done
node validate.mjs
node tracks.mjs
node robust.mjs
node slice.mjs
node benchmark.mjs > benchmark.txt
node holdout.mjs > holdout.txt
python3 summary.py > summary.txt
python3 frequency.py
python3 plots.py
```
