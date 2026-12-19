# Orbit Lab

A browser playground for comparing stellar motion in spherical, flattened and triaxial galaxies.

The landing page shows three stars moving simultaneously in each galaxy.
The nine representative launches use the game integrator. Each galaxy
has one common camera and scale. **Start exploring** opens the two-step
tutorial directly. Level 2 and 3 introductions explain the new galaxy before
the shape transition. **Your mission** appears after the Level 1 gestures,
the edge-on and face-on exercises in Level 2 and the Level 3 shape change.
The mission pauses
the simulation and discovery clock and blocks editing until dismissed.
Individual discoveries leave play uninterrupted.

## Orbit Studio and shared computers

Use the base URL for a student session. Each mission previews the three
paths to match. Select **Your mission** to review them during play.
**Orbit Studio** at the bottom of the mission panel opens an animated
collection of the student's own paths from any level. Closing it resumes
play. The first successful launch for each family is saved automatically.
Try a different launch of that family and choose **Replace with current orbit**
on its card to keep the new example. A new launch cancels the offer.
The two box families are separate. Replacing a favourite preserves its
style and does not increase progress.

On refresh, choose **Resume session** to restart the last launch in each
visited level. Live trails and camera angles are kept during ordinary
navigation but are not recorded across reloads. A refresh during the
guided introduction may repeat the guide. On a shared computer, choose
**Start new session** and confirm before each new student. This removes
only Orbit Lab's session. Use one tab per computer. A conflicting save
or unavailable storage leaves changes in memory with a warning in Studio.

The direct practice links with `?level=1`, `1-end`, `2`, `2-end`, `3` or `3-end` are
isolated from the student session. Seeded examples never enter Studio.

The version 1 `orbit-lab.session` localStorage record stores model IDs,
parameters, six initial coordinates, fixed timestep, step count and sample
stride. Paths are reconstructed locally and cached in memory. Drafts and snapshot artwork are
stored separately from the family records. Incompatible saves are left untouched
until a confirmed reset.

After the third Level 3 discovery, the conclusion compares the three
galaxies using the student's saved launches. Practice links use examples
for skipped levels only in the summary. Choose **Enter Orbit Studio** or
**Keep experimenting**. The optional resonance challenge remains archived.

Use `?level=3-end` to replay the pullback into the three-galaxy conclusion.
Skip animation or press Escape to jump to the summary. Reduced motion skips it automatically.

The landing page, conclusion and gallery share a player. It draws visible
canvases at up to 30 fps, pauses in hidden tabs and honours reduced motion.
Use **Pause motion** or **Play motion** to override it. Paths are cached.
The moving star fades at the ends of the sampled interval and replays
without a spurious segment joining the endpoints.

## Take it home

**My discoveries** groups the nine core paths by galaxy. Grey examples are
targets to try. Find a single orbit to use every tool in **Design artwork**.
Choose more paths from that galaxy to combine them. **Explore Level** returns
to the corresponding playground, with the usual introduction for a newly
unlocked galaxy. Earlier progress requirements still apply.

Unfinished designs stay local. There is one draft per galaxy and one per
saved piece being edited. **Save and take home** takes an
independent snapshot of the launches, model, integration details and display
settings. Opening or leaving a draft never creates a piece in **My Artwork**.
Changing a favourite updates a new design's materials. Saved pieces keep the
original paths. Edit a piece to update it on the next explicit save, or
duplicate it first. Deleting a piece leaves discoveries alone.

### A five-minute visit

1. Choose a galaxy and **Design artwork**. Try a colour palette and tick
   the shapes you like. Drag the picture to turn it.
2. Choose Portrait, Square or Landscape and press **Save and take home**. The desktop shows a preview and a code immediately.
   **My Artwork → Take home** retrieves the code for any saved piece.
3. Scan the code. Your phone opens just the artwork. Bookmark it while
   the site is available. You can also use **Copy link instead**.
4. Choose **Save video** or **Save image**. Both keep your chosen framing.
   Leave the page open during preparation. You can cancel at any time.

### Links, privacy and capacity

On a public HTTPS deployment the base is the page's origin plus pathname,
including a GitHub Pages project subdirectory. To point a development server
at an already deployed copy, set `publicBase` in `src/share.js`. It defaults
to empty. Unconfigured localhost previews disable cross-device sharing.
The receiving device needs network access to the site. No account or media
upload is involved. A temporary LAN link works only while that computer is
serving the game at the same address on a reachable network.

The code links to `art.html`. The versioned fragment contains only the
selected launch coordinates and changed display settings for that one
piece. No trajectory arrays, media files, unrelated discoveries or other
artwork are included. Deflated JSON is base64url encoded. Anyone with
the URL can view this copy. The URL keeps the snapshot as it was shared.
Saving further edits creates an updated link. The version fixes potentials,
integrator, sample schedules, family order and rendering defaults. Bump
it before changing those conventions. The viewer needs a modern browser
with DecompressionStream but no local storage or Web Crypto.

Codes use error correction M and a four-module quiet zone. Studio limits
QRs to 1,100 URL characters. Longer designs can be copied as links up
to 5,800 compressed bytes. Old collection links remain readable. The
student interface no longer creates collection links or transfers files.

### Animated and still artwork

| Composition | H.264 MP4 | PNG |
| --- | --- | --- |
| Portrait | 1080 × 1920 | 2160 × 3840 |
| Square | 1080 × 1080 | 2160 × 2160 |
| Landscape | 1920 × 1080 | 3840 × 2160 |

The preview and exporter use the same painter and loop plan. PNG uses frame
zero. Open trails fade over 8% of their 3D arc length at each end. A return
close in both position and velocity can keep a closed trail bright. Stars
follow the integrated samples. Near a whole number of periods, playback
speed can adjust by up to 10% to synchronise. Other stars fade individually
around their restarts. No segment joins unrelated endpoints.

The default loop lasts 10 seconds (8–15 seconds for period matching or
a full turn). Below 24 degrees per second the camera sweeps smoothly back
and forth. Faster cameras complete one revolution. Players decide whether
to repeat the MP4.

On supported secure origins, [WebCodecs](https://developer.mozilla.org/en-US/docs/Web/API/VideoEncoder)
encodes 30 frames per second with explicit timestamps, excluding the repeated
endpoint. Target rates are 9 Mbit/s for square and 14 Mbit/s otherwise.
The encoder queue is bounded. The compressed file remains in memory.
On plain LAN HTTP or when encoding is unavailable, MediaRecorder samples
the same timeline in real time. Busy devices can drop frames or vary the
duration. GIF is the last fallback at 12 fps with a 432-pixel short side
and fewer colours. Messaging services may compress video again. Keep the
original download for best quality.

### Testing a phone on Wi-Fi

From the project directory, run `python3 checks/lan.py 192.168.1.5/24`,
substituting your Mac's current IPv4 address and network prefix. The
temporary server binds all IPv4 interfaces on port 8767 and accepts only
loopback and the selected subnet. For a routed phone on a different subnet,
add `--phone` and that phone's IPv4 address. Use a trusted network. Stop
with Ctrl+C afterwards. No LAN address is included in the deployed files.

Open the printed network test on the Mac and scan it. A successful request
from the phone prints **Other device**. If the short URL fails too, check
the phone's Wi-Fi and IPv4 details, the Mac firewall, and whether the network
allows connections between clients. A Mac connecting to its own address
does not verify phone reachability. Test the actual Studio QR once the
short URL works. HTTP previews may offer downloads instead of native sharing.

### Studio checks

Open `checks/preview.html?orbits=1` or `checks/preview.html?orbits=9` on
the local server to open an isolated example collection. It stays in the
tab and resets on refresh. Open `checks/studio.html` to run a browser test
of phone and desktop layouts, navigation, selection, drafts, saving and
video and image generation. It uses temporary libraries and no testing packages.
Run `node --test` for transfer, validation, storage and rendering tests.

## Level 1 · Spherical Galaxy

On a new session, drag the highlighted cyan arrowhead, then move the
gold ring to change the starting position at fixed velocity. The second
launch runs for three seconds before the mission appears. Practice launches
do not count as discoveries. Each mission begins with the controls in place
and waits for the student to launch a star.

Press anywhere to place the star, drag in the direction you want it to move,
then release. A longer arrow gives a higher speed. Try copying the dotted
example, then shorten the arrow. A click without dragging drops the star
from rest.

Drag the gold ring to move the launch point while keeping velocity fixed.
Drag the cyan arrowhead to change speed and direction at the same starting
point. For a launch from rest, grab the centre for velocity or the outer
ring for position. Release to restart. Try changing just the arrow length
and comparing the gold trail with the previous attempt in muted blue.
Dragging elsewhere starts a new star. **Clear orbit** removes both trails.

### Discover all three orbits

Try to match the three catalogue paths in any order. Select any card for a
hint from the start. Discovering a path reveals its scientific name and
physics explanation. Select the card again to review the explanation. Let each launch run for
2.8 seconds of animation before editing it. An escaping star gives feedback without adding a discovery. Each gold thumbnail replays the saved
initial conditions with the same integrator, scaled to fit. Its time span
can differ from the visible trail. Clearing keeps saved discoveries.

Append `?dev` to the URL to show the launch energy, absolute circularity
and classification. The readout updates on release.

Developer mode also adds **Skip gameplay** beside **Your mission** once the
guided steps finish. It opens the next briefing or the final summary without
awarding discoveries or adding example paths to Studio. Use `?level=1&dev`
to rehearse the full sequence without changing the saved student session.

## Level 2 · Flattened Galaxy

After all three discoveries, choose **Level 2 · Flattened Galaxy →**. The next briefing
opens over the current orbit. Choose **Explore the Flattened Galaxy** to begin the transition.

Use `?level=1-end` to replay from a completed catalogue with a live rosette.

1. A circular reference orbit replaces the last student launch face-on.
   Great circles show the spherical galaxy during the turn to edge-on.
   The main view matches the x–z panel while the galaxy flattens along z
   from a circle to a 5:1 ellipse. The camera then returns to an incline.
   Integration then restarts in the static Miyamoto–Nagai field from the
   reference launch with z = vz = 0. The gold path retraces the old blue
   one because the default fields agree in the plane.
2. Drag the main view to inspect the orbit. The two lower views remain
   fixed and read-only. **Reset view** restores the original oblique angle.
   After turning the camera about 17 degrees, release to reveal **Continue**.
3. Choose **Continue** to activate the two editors. Pull the cyan dot up
   or down in the highlighted edge-on panel to give the star vertical
   velocity. If the arrow has zero length, grab the dot inside the gold ring.
4. Adjust the ring or arrow in the face-on panel. Both views control the
   same star. Watch the orbit for three seconds before the mission opens.

Positive axes are labelled x (red), y (green) and z (blue). The rotating
triad and the fixed panel indicators use the same projections as the star.
Reduced-motion mode skips automatic camera and layout animations while
keeping the interactive stages. The direct link starts at camera exploration with
the planar demonstration launch, also used after clearing Level 1.

- Drag the large view to rotate the camera without affecting the orbit.
- Move the ring or arrowhead in the face-on panel to change (x,y) or
  (vx,vy). The edge-on panel edits (x,z) or (vx,vz).
- Drag empty space for a new launch in that projection. Both panels share
  x and vx. The remaining perpendicular pair is preserved even on a fresh drag.
- Release to restart. Gold shows the new orbit and muted blue the preceding
  attempt.

### Discoveries in the flattened galaxy

The first launch with nonzero vertical velocity opens three more cards. That
launch counts, and any family can be discovered first. Select a card for
progressive hints. A discovery keeps the first successful path for this
session and reveals the name and explanation. Select **Explain orbit** on a discovered card to revisit its explanation. Equatorial orbits give guidance on vertical motion without advancing progress. All three Level 2 cards share a
26-second camera sweep. Compare the paths against the faint galactic
midplane. The camera turns roughly 50 degrees either side of the x–z
view and tilts gently so the vertical paths remain readable. Each path
is fitted once using its largest 3D radius. The galaxy shows orientation
qualitatively, so card sizes cannot be used to compare physical radii.

The playground clock redraws visible cards at up to 30 frames per second
using cached samples. Reduced motion selects a fixed inclined view.
Level 1 cards stay static.

Use [Level 2 with diagnostics](http://127.0.0.1:8000/?level=2&dev) to show
the classification and metrics on release. The guided camera stage itself
earns no discoveries. To reproduce the numerical survey checks and time
500 launches, run `node exploration/recognition.mjs` from the repository root.

### Archived resonance bonus

The resonance classifier is unchanged and runs only in developer mode.
See the [calibration notes](exploration/bonus.md) and [archived interface](exploration/bonus-interface.md).

## Level 3 · Triaxial Galaxy

After the three Level 2 discoveries, choose **Level 3 · Triaxial Galaxy**.
Return using the Level 2 and Level 1 buttons below
the Level 3 cards. Each level keeps its own launch and discoveries.
For playtesting, open [Level 3 directly](http://127.0.0.1:8000/?level=3)
or [show the diagnostics](http://127.0.0.1:8000/?level=3&dev).

To replay the full transition, [start at the end of Level 2](http://127.0.0.1:8000/?level=2-end).
This playtest link seeds the three core discoveries and runs a tube orbit. Choose **Level 3 · Triaxial Galaxy** to
begin. Reload that link to repeat the comparison.

The comparison starts a new equatorial circle at x = 0.9 and vy = 0.576744655
with all other components zero. The circle is drawn on the inclined disc first. The camera then moves
face-on before the galaxy changes shape. The original star and its circular
path freeze while two arrows show the squeeze along y. Fixed axes and a
dashed circle mark the original shape. After a one-second pause the star
relaunches with identical initial conditions in the final **static** field.
The original circle remains in muted blue. The camera stays face-on
during the squeeze while the end-on panel appears. Matching frames link the main
view to the fixed projections in turn, blue for face-on (z), green for
edge-on (y) and red for end-on (x). The orbit stays fixed throughout the
camera tour. The full sequence takes about 23 seconds. The final gold path continues
in the fixed triaxial model. Reduced motion shows the comparison in stages.
The glow and particle cloud share qualitative semiaxes 1, 0.55 and 0.2
at the end. These proportions illustrate the symmetry of the model.
They are independent of its equipotential and mass density contours. The projected covariance of the ellipsoid determines
the orientation and foreshortening of the glow.

All three lower panels share a single state. Dragging in x–y keeps z and vz
fixed, x–z keeps y and vy fixed, and the new y–z panel keeps x and vx fixed.
Look for a central opening in x–y for the short-axis tube or in y–z for
the long-axis tube. The spatial box oscillates along all three axes. The
discovery message describes the observed pattern only. The three previews
pause face-on and end-on for three seconds each, with six-second turns.
A tube hint highlights the corresponding axis on its card and in the main
view. A ring and dot indicate an axis pointing toward you. Select the same
card again to hide the guide. Reduced motion keeps a static camera that
aligns with the requested axis.

The shorter editor dimension normally spans six units. Below 120 CSS pixels
the view tightens down to five units to keep at least 20 px/unit where
possible. At 240 pixels a one-pixel change moves a coordinate by 0.025
or changes a velocity by 0.0104. At 100 pixels those become 0.05 and
0.0208. A 3 px error at 20 px/unit corresponds to the widest 6 px test
at 40 px/unit in the [perturbation study](exploration/triaxial/README.md).
The selected examples retained their 200T labels in 94, 96 and 85 of 96
trials respectively. Pixel rounding passed for all three examples in
editor sizes from 100 × 190 to 345 × 266. Finger placement and handle
overlap on short arrows still need testing, especially below 100 pixels.

### Recognition and timing

The [numerical report](exploration/triaxial/README.md) gives the force,
initial conditions, diagnostic definitions and reference protocol.
The game and offline scripts share `src/triaxial.js` and
`src/triaxial-classification.js`. The field uses GM = 1, b = 0.2,
a_y = 0.4 and a_z = 0.8. The a_y = 0 limit uses Level 2 directly.
T = 2π(1 + (−2E)^−1.5) is a characteristic clock in game units.
The game uses the morphology cuts in `limits`, including minimum
thickness 0.13, tube sign persistence 0.98, winding coherence 0.95 and
at least two net turns. Only x and z tubes qualify. Boxes require four
crossings per coordinate, sign persistence below 0.80 and winding coherence
below 0.55 about every axis. Log separation growth is diagnostic only.
This finite-time test can include resonant or irregular box-like paths. A star released from rest away from the centre can
earn a box discovery. It must still pass the same three-dimensional
motion tests. A star at rest at the centre, unbound launches and windows
over 5,200 time units are left unclassified. The field never rotates.

On the 216 releases from rest with each coordinate in {0.25, 0.5, 0.75,
1, 1.25, 1.5}, the game recognises 180 boxes, up from 87 with the old
growth cutoff. This grid does not estimate student success rates.

The historical table below reports confirmed awards / early awards on
960 starts **with the old log growth cutoff of 10**.
The 200T reference contains 93 short tubes, 318 long tubes and 174 boxes.
Other early awards became ambiguous at 200T. None switched named family.

| Window | Short | Long | Box | Median / p95 per launch (Node) |
|---|---:|---:|---:|---:|
| 16T | 90/102 | 317/354 | 173/331 | 1.24 / 4.90 ms |
| 32T | 90/97 | 318/346 | 174/283 | 2.20 / 4.43 ms |
| 64T | 91/95 | 318/336 | 174/235 | 4.46 / 9.00 ms |

In that survey, **64T** reduced early box awards that fail the longer check and missed only
two reference short tubes. The iterator yields every 4,000 steps. All 960
labels agreed with the 64T batch run. The median / p95 iterator calls took
0.18 / 0.22 ms, with a 48 ms outlier. The shared animation loop checks a
soft 1.5 ms budget between calls. Launch edits discard unfinished work
and pending awards. The live path runs for about 3T, clamped to 4–9 real
seconds, before a discovery. These timings exclude browser rendering.
Benchmark the current criteria by running
`node durations.mjs` from `exploration/triaxial` after regenerating the
survey and validation data as described in the report.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1`
and open [the playground](http://127.0.0.1:8000/). Use HTTP so the browser
can load ES modules. No installation or build is needed.
Open [Level 2 directly](http://127.0.0.1:8000/?level=2) for development.
The same `?level=2` query works under a GitHub Pages project path.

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

In Level 1, the star is a test particle moving in a plane through the centre of a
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

The animation accumulates 6 simulation time units per real second,
takes whole steps and carries fractional time forward. Frame gaps above
100 ms are capped to avoid long catch-up loops after tab suspension.

### Three-dimensional fields

The same leapfrog evolves all three coordinates with h = 0.01. In 3D,
add z² to the Plummer radius squared and vz²/2 to the specific energy.
The full vector **L** = **r** × **v** is conserved in a spherical field.

For the axisymmetric Miyamoto–Nagai potential, edit `parameters` in
`src/miyamoto-nagai.js`. The defaults are GM = 1, a = 0.8 and b = 0.2.
Since a + b = 1, the equatorial force matches the Level 1 Plummer force.
The shorter vertical scale gives a stronger restoring force away from the
plane. Energy and Lz are conserved, while Lx and Ly can vary.

```text
B = √(z² + b²)
D = √(x² + y² + (a + B)²)
Φ = −GM / D
a_vec = −GM / D³ (x, y, z(a + B)/B)
```

## Level 1 orbit recognition

The launch state alone determines the result. For a circular orbit at
radius r, let q = 1/√(1+r²). Substituting the circular speed into E and
Lz gives

```text
-2E = q + q³
Lcirc(E) = (1 − q²) / √q
c = |Lz| / Lcirc(E)
```

The cubic increases strictly on [0,1], so bisection gives a unique q for
each bound energy. Near the core use u = 1 − q and solve
u(4 − 3u + u²) = 2(E + 1), computing the right side directly from position
and speed to avoid cancellation. This also handles tiny orbits whose
energy rounds to −1. Clamp roundoff above unit circularity to one.

- E ≥ 0 gives escape, including the zero-energy limit.
- At rest at the centre, Lcirc is zero. No discovery is awarded.
- For other bound states, c < 0.05 gives radial, c > 0.95 gives circular,
  and both endpoints belong to rosette along with the interval between them.

Edit `thresholds` in `src/classification.js` to tune these provisional
bands. They describe launch conditions. A weakly bound star may travel
far beyond the canvas before its path resembles the example.

## Provisional Level 2 recognition

Tune the cuts and sampling in `limits` in [spatial-classification.js](src/spatial-classification.js).
The classifier integrates a copy once on release. It takes up to six
equatorial circular periods at the launch energy, capped at 120 time units
(12,000 steps of 0.01). Every fourth position is retained. The cap limits
work on weakly bound launches. The sampled path also supplies the saved
thumbnail. The live animation runs independently. Discoveries wait for
1.5 reference periods, or three for a box to fill in, bounded to 3–8 seconds
of playback. Editing pauses that clock. A new launch replaces a pending one.

- **Energy and circulation.** Require negative E above the potential minimum.
  A zero-speed release is treated as a drop, ineligible even if gravity later
  accelerates it. In the midplane the force is Plummer with core length
  b′ = a+b. Solve q+q³ = −2E b′/GM by bisection. The angular momentum scale
  is Lcirc = √(GM b′/q)(1−q²). Use the absolute ratio |Lz|/Lcirc for both
  senses of rotation. The period is 2π√((b′/q)³/GM).
- **Equatorial and tube.** Require a ratio of at least 0.16 and
  two net turns in x–y to avoid counting brief deflections as circulation.
  Height is RMS(z)/RMS(r) where r is the 3D radius. At most 0.075 gives
  equatorial and at least 0.14 gives a tube. The gap leaves weak vertical
  excursions open for playtesting.
- **Vertical plane.** Require a ratio of at most 0.08. Take the principal
  direction of the uncentred horizontal second moment, so the fitted plane
  contains the symmetry axis. Let u be signed distance along that horizontal
  direction. Thickness is RMS(distance to plane)/RMS(horizontal radius).
  Accept up to 0.20 to allow slow precession. Require height ≥ 0.14 and
  RMS(horizontal radius)/RMS(r) ≥ 0.15 to exclude nearly axial paths.
- **Meridional winding.** Sum signed angle increments between consecutive
  (u,z) positions using atan2(cross,dot). Turns measure the absolute net
  rotation in revolutions and travel sums the absolute increments in
  revolutions. Winding is turns/travel. A loop needs two net turns and
  winding ≥ 0.85, so a little reversal is allowed. A box needs travel ≥ 2
  and winding ≤ 0.32. It must approach within 15% of its maximum projected
  radius and visit ≥ 38% of a 24×24 grid over its symmetric u and z extents.
  This favours broad centre-reaching paths over thin retraced curves.
  Unmet criteria leave a launch unclassified. No frequency lock is assumed.

**Calibration.** All six surveyed box examples and three 1:1 loops were
recognised. The sampled thin resonant parents and irregular example remained
unclassified. At the card launches, y = 0 and vy is purely azimuthal. For
each |vy| the check used both signs and independently varied vx and vz by
−0.01, 0 or +0.01 (18 trials). At |vy| = 0.015 both targets retained 18/18.
At 0.02 the loop retained 12/18 and at 0.025 none, while the box retained
18/18 through 0.04. A small nonzero Lz can turn the apparent plane over
time. These are finite-window descriptions of shape, sensitive to the
launch, sampling and observation duration. They do not prove stability.
The [meridional survey](exploration/README.md) provides the reference launches.

## Canvas and controls

In Level 1, for CSS dimensions W × H, set s = min(W,H)/8 pixels per unit. The canvas
point (X,Y) = (W/2 + sx, H/2 − sy) puts the origin at the centre with y
upward. Invert this mapping for pointer positions. A drag by (ΔX, ΔY)
pixels sets (vx, vy) = (ΔX, −ΔY)/(2.4s). The factor 2.4 gives room to
aim near circular speed. Backing buffers scale by up to 2× for sharpness.

The glow is illustrative. The central speckles sample the projected
Plummer mass fraction r²/(1+r²). Each trail uses a separate bitmap. A bounded sample of world
coordinates is retained for rotation, thinning older long paths as needed. Resizing rescales it and can crop past segments.

In Level 2 the camera rotates by yaw ψ about z, then tilts by θ.
The orthographic screen coordinates before scaling and flipping screen y are

```text
X = x cos ψ − y sin ψ
Y = (x sin ψ + y cos ψ) cos θ + z sin θ
```

The editors use ψ = 0 and θ = 0 or π/2. Their scale is the shorter panel
dimension divided by six. One integration supplies all three projections.
Each trajectory keeps the latest 3,600 world positions sampled every fourth
step (about 24 seconds of playback). Camera rotation reprojects those points.
The glow approximates an oblate cloud of aspect ratio b/(a+b), for visual
orientation only. It is not a calculated density map.

## Files

- `index.html` and `style.css` provide the full-screen canvas and controls.
- `main.js` handles pointer input, launch state and the animation clock.
- `src/collection.js` manages saved launches, reconstruction and persistence.
- `src/editor.js` manages artwork controls and `src/artwork.js` paints the frames.
- `src/showcase.js` animates the landing page, gallery and conclusion.
- `src/share.js` validates and reconstructs versioned transfers.
- `src/take-home.js` shows the QR. `art.html`, `art.css` and `src/phone.js` provide the phone viewer.
- `src/media.js` and `src/gif-worker.js` generate the downloads.
- `vendor/` contains the local QR and GIF encoders with licensing details.
- `src/studio.js` and `src/favourite.js` show the collection and replacement controls.
- `src/catalogue.js` generates miniature orbits, hints and discovery feedback.
- `src/classification.js` computes circularity and classifies launches.
- `src/render.js` draws the galaxy, arrow, star and trail and maps coordinates.
- `src/plummer.js` and `src/miyamoto-nagai.js` supply potential and acceleration in 3D.
- `src/physics.js` accepts a field module with those functions and implements
  leapfrog and the conserved quantities independently of the browser.
- `src/spatial-catalogue.js` contains Level 2 examples, hints and discoveries.
- `src/thumbnail.js` paints static Level 1 paths.
- `src/previews.js` projects cached Level 2 and 3 paths with the corresponding galaxies.
- `src/level2.js` handles shared 3D interaction, level switching and the animation clock.
- `src/level3.js` provides the static-field comparison, example launches and diagnostics.
- `src/projection.js` handles orthographic projection and edits in either plane.
- `src/galaxy.js` projects a shared cloud of galaxy particles.
- `src/spatial-view.js` draws all three views and their axis indicators.
- `test/physics.test.js` and `test/spatial.test.js` cover integration and forces.
- `test/spatial-classification.test.js` checks all four families, thresholds and perturbations.
- `test/transition.test.js` exercises the guided transition and camera controls.
- `test/projection.test.js` checks projections and shared launch edits.
- `test/catalogue.test.js` checks hint and discovery behaviour.
- `test/classification.test.js` checks circularity and classification boundaries.
