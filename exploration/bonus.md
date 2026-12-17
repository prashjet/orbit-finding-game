# Optional Level 2 resonances

## Recognition

Use the same Miyamoto–Nagai field and leapfrog step of 0.01 as the game.
Reject unbound launches, purely axial or equatorial motion and |Lz| above
1e−12. Rotate into the launch plane, keeping signed horizontal position.
At upward z = 0 crossings, linearly interpolate x and vx. Unwrap
atan2(x,vx) in turns by counting downward x zeros. This phase is nonuniform
but returns to the same value after each horizontal oscillation.

For m vertical oscillations per n horizontal oscillations, group crossings
by index modulo m. Subtract n turns per repeat within each group. Require
the largest residual range to stay below 0.25 turns. Two shape tests
separate families even when the frequency estimate is close.

* Banana (2:1) alternates sides with a consistent sign of x vx.
  This rejects the surveyed figure eight near the horizontal turning points.
* Fish (3:2) has one outer group and two inner groups whose mean x lies
  across the origin from the outer one. The inner mean velocities oppose.

Check every 12 returns. Reject impossible widths or broken banana signs
once neither family remains possible. Require at least 96 returns and
residual increments of both signs (positive fraction between 4% and 96%),
or a width below 0.003 turns for near-periodic orbits. Otherwise extend to
240 returns. The cap of 800,000 steps can miss very extended orbits.
This is a finite-time test for trapping. Slow circulation and transient
trapping close to a separatrix remain possible sources of error.

One private integration runs per eligible launch after unlock or in developer
mode. It yields every 4,096 steps with a soft 1.5 ms budget per frame.
Relaunch discards unfinished work. Announcements wait at least 3 seconds
and 1.5 or 3 equal-energy circular periods respectively (about 3 and 9.3
seconds for the two parents at game speed).

## Validation

Against the [survey](README.md) at seven energies, the adaptive classifier
recovered 81/81 bananas and 15/15 fish with **0 false positives and 0 false
negatives** among 3,420 launches. These data informed calibration. Candidate
labels used 1,280 returns at step 0.005 following a 320-return screen.
Screen negatives were not all reintegrated. With just the shape and width
tests at 96 returns there were 2 extra bananas and 7 extra fish.

On a local Node run the adaptive pass took 0.51 ms median, 2.54 ms at the
95th percentile and 20.3 ms maximum total CPU elapsed time per launch.
The 95th percentile per iterator call was 0.27 ms. Timing varies with
hardware and garbage collection. These numbers exclude rendering.

## Four-coordinate perturbations

Draw 2,400 independent uniform offsets per parent with half-ranges
(0.16, 0.14, 0.12, 0.12) in (x,z,vx,vz). The 240-return screen at step
0.01 accepted 512 bananas and 419 fish. Its 1.4 million step limit treated
incomplete integrations as misses. The game agreed on all bananas and
flagged 22 additional fish. All 22 hit that reference limit. Rechecking
at step 0.005 for 1,280 returns confirmed all 22 as fish. Other negative
pairs were not exhaustively rechecked.

Fit vertical velocity offsets by least squares on successful samples using
position and horizontal velocity offsets and quadratic terms. The game
uses simplified, rounded local fits and a sheared velocity ellipse following
the fitted slope. The guide moves with the student's position. Outside the
starting patch the fit is clamped and less reliable.

| Parent (x, vx, vz), z = 0 | Start radii x, z | Fan about predicted direction | Velocity half-width, residual half-height |
|---|---|---|---|
| Banana (0.667683, 0.521352, 0.437621) | 0.15, 0.12 | ±0.34 rad | 0.085, 0.023 |
| Fish (0.474813, 0.610130, 0.913470) | 0.15, 0.12 | ±0.34 rad | 0.048, 0.033 |

With a fresh seed and uniform area sampling in both guide ellipses, the game
and 240-return screen agreed on 319/320 banana successes and 291/320 fish
successes, with no disagreements. These are geometric samples, not student
success rates. At 40 CSS pixels per unit the starting patch spans 12 × 9.6
pixels. The arrow scale of 2.4 gives velocity patches of 16.3 × 4.4 and
9.2 × 6.3 pixels before shear. Rounding both start and predicted centre
tip to whole pixels passed 80/80 samples per family at each of 20, 25, 40
and 50 pixels per unit. Touch precision and occlusion still need playtesting.

## Reproduce

From this directory, regenerate the raw 0.01 surveys using the commands in
[the survey notes](README.md). Keep the supplied validation.json. Then run

```sh
for family in banana fish; do
  node perturb.mjs "$family"
  node hint-check.mjs "$family"
done
python3 fit-hints.py
node compare.mjs
node recheck.mjs
```

Only the offline fit requires NumPy. The game reads no survey files.
