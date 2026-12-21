# Cardiac anatomy drill

A cardiac sonography anatomy quiz. Study each standard echo view with its
labels, then practise finding and naming every structure, with a review
schedule that brings back what you miss.

The app has five sections:

- **Today**: continue the last session, review what is due, practise weak
  spots, or run 10 mixed questions.
- **Learn**: the views grouped by acoustic window, the same structures grouped
  by topic, the illustrated plates, the real scans and the 3D heart. A view's
  page switches between the echo view, its illustration and its real scans.
- **Practice**: practice by view, by topic or in review, plus the tests (*Which
  view is this?*, *Identify the window*, *Label the view*, *Match
  abbreviations*) and an optional 90-second timed round.
- **Scanning**: the ultrasound consoles and the step-by-step procedures.
- **Progress**: mastery by window and topic, session history, theme and reset.

## The views

| View | Structures | Covers |
| --- | --- | --- |
| Chest cross-section | 10 | Lungs, pericardium, ventricles, spine, sternum, descending aorta, oesophagus, and the parasternal window |
| Four chamber | 14 | Both AV valves, both septa, all four chambers, the atrial and ventricular walls, apex, left pulmonary vein |
| Parasternal long axis | 14 | RVOT through to the descending aorta — LVOT, aortic root, sinotubular junction, both mitral leaflets, pericardium |
| Short axis · aortic valve | 10 | All three aortic cusps separately, RVOT, pulmonic valve, pulmonary trunk, both atria, the septum |

Optionally, real echocardiograms — see [Adding real scans](#adding-real-scans).

## The standard views, window by window

Seventeen more views follow a standard transthoracic study, one band per
acoustic window. They are drawn the way they appear on the machine — a sector,
blood black, myocardium mid-grey, valves bright — rather than as illustrations,
so what you learn transfers to a real screen.

| Window | Views |
| --- | --- |
| Parasternal | PLAX · RV inflow · RV outflow · PSAX at the bifurcation, aortic valve, mitral valve, papillary muscles and apex |
| Apical | A4C · A5C · A3C · A2C · apical long axis |
| Subcostal | Subcostal 4C · IVC · SAX at the aortic valve · SAX at the mitral valve |

Each one carries what the worksheet header would: the **window**, where the
**probe** sits, which way the **marker** points, and which view you rotate or
tilt from to get there. That card sits above the notes in Study and in Setup.
Every view also has an orientation compass in the corner, because a structure's
position on screen only means something once you know which way up the image
is — A3C and the apical long axis are the same plane, drawn mirrored, because
the marker points the opposite way.

The wall names follow the AHA 17-segment model, so the same wall keeps its name
from one view to the next: the septum in A4C is the *inferior* septum, in A3C
the *anterior* septum, and the PSAX ring at the mitral, papillary and apical
levels uses the same six labels throughout.

## The machines

Knowing the anatomy is half of it; the other half is being able to drive the
machine it appears on. Eight console views, drawn as original vector schematics:

| View | Controls | Covers |
| --- | --- | --- |
| GE LOGIQ S8 · console | 26 | Every hard key — power, TGC, the mode row, the annotation cluster, trackball, freeze, store |
| GE LOGIQ S8 · touch panel | 16 | Workflow column, probe slots, and the six touch-control idioms |
| GE LOGIQ S8 · monitor | 10 | Header bar, image area, clipboard, trackball status readout |
| Philips Affiniti 70 · control panel | 12 | The deck, grouped into the pods your hand actually learns |
| Philips Affiniti 70 · soft keys & trackball | 13 | Both clusters key by key, plus the arbitration icon |
| Philips Affiniti 70 · touch screen | 10 | Workflow area, tabs, controls, soft key strip |
| Philips Affiniti 70 · image display | 5 | Patient bar, the three panes, status strip |
| Philips Affiniti 70 · system | 11 | The cart — ports, ECG socket, cable hooks, brake |

**Three extra quiz modes** come with them. *What it does* highlights a control
and offers four functions, one of them right. *Do the job* describes a
situation — "the near field is washed out but the apex is too dark" — and you
click the control that fixes it. *Other machine* highlights a control and asks
for its counterpart on the other manufacturer's console, which is what makes
moving between a GE and a Philips room survivable.

A console has its own key legends printed on it, which hands you the answer
when the question is *where* something is. Setup offers to **cover the legends
while you answer**, restoring them the moment you commit — by then they teach
rather than give the game away. It is on by default and switchable, because
reading the legends is how you learn them in the first place.

**Three procedures** are drilled in order on the consoles themselves, under
*Procedures* on the home screen: a full GE exam from registration to End Exam,
a GE shutdown, and a full Philips exam. A wrong press names what you pressed
and leaves you on the same step — in a procedure the point is to end up having
done the right thing, not to have had a fair attempt at it. What gets recorded
is how many wrong presses a run took, so a clean run is something to work
towards.

Steps that are **local convention** rather than machine behaviour — which
preset a department uses, how many beats a stored loop runs — are flagged as
such during the drill and listed again at the end. Check those against your own
protocol; they do not transfer between sites.

### Drawing a console

The consoles are **not traced from photographs**. Manufacturer imagery is
copyrighted, and a traced photo gives you hand-approximated hit boxes over
pixels. Instead each console is *built* from geometry in
`src/data/machines/`, using the helpers in `shapes.ts`:

```ts
const FREEZE = { x: 828, y: 556, w: 86, h: 40 };
// ...artwork and hit region both come from the same numbers
{ d: rrect(FREEZE.x, FREEZE.y, FREEZE.w, FREEZE.h, 10), fill: 'var(--machine-key-live)' }
```

Two things fall out of that: a key's artwork and its hit region can never drift
apart, and the bundle carries the numbers rather than thousands of characters
of path data per console. Adding a console means one new file and one line in
`src/data/machines/index.ts`.

## The 3D heart

A rotatable heart, built from open anatomical meshes, at `/learn/3d`. Drag to
rotate it, scroll or pinch to zoom, and select a structure to see its name and
why it matters.

- **Views**: front and back (matching the two textbook figures), left side,
  right side, from the apex, and from above.
- **Cuts** through the heart along the planes the echo views image — **PSAX**
  (with a slider from the aortic valve down to the apex), **PLAX** and **A4C** —
  so you can see the 3D structure a 2D view is a slice of. *Cut toward me*
  slices away whatever faces you, at any angle.
- **Walls** can be made see-through to show the valves, papillary muscles and
  moderator band inside, and the **blood pools** can be shown as casts of the
  chambers.
- Groups (chambers, valves, papillary muscles, coronaries, great vessels…) can
  be shown or hidden, and **Find a structure** jumps to any named part.

Tapping the ventricular wall highlights and names the AHA segment under your
finger, so the 3D wall and the 2D wall labels use the same names.

### Quizzing on it

*Practise on the 3D heart*, on the heart page, starts a session on the model
itself at `/learn/3d/quiz`, so Back ends it rather than leaving the heart.

- **Find it** names a structure; rotate the heart, cut it or see through the
  walls, and select it. A wrong selection is named and shown in red, the answer
  in green. While the answer is shown the rest of the heart turns grey, so red
  vessels are never mistaken for a wrong answer.
- **Name it** turns the heart to face a highlighted structure and offers four
  names. Distractors come from the same family first — the other two pulmonic
  cusps before anything else. Something deep inside is shown **x-ray**: the
  rest of the heart fades to a ghost and the camera closes in on it.
- **Echo plane** cuts the heart along PLAX, A4C or one of the four PSAX
  levels and asks which view it is. The cut controls are hidden while it is
  asked.
- **Blood supply** lights a wall segment and asks which coronary artery
  usually supplies it. The anterolateral wall is left out on purpose: it is
  shared between the LAD's diagonals and the circumflex.

Questions can be limited to chambers and walls, valves, great vessels, or the
coronary circulation. Progress is kept the same way as on the 2D views —
overdue things first, two correct in a row marks a structure mastered — and
Progress shows how much of the heart is mastered.

**Trace the blood flow** is a drill: fourteen selections from the venae cavae to the
aortic arch, each step asked without naming its answer ("which valve does it
cross next?"). Incorrect selections are counted and the best run is kept, like the
console procedures.

A tap counts what is *visible* under the finger. Through turned-down walls
that can be several things, and any of them is a fair answer; the one named
back is whichever the eye sees most of. If nothing solid is exactly under the
tap — a leaflet seen edge-on — it looks a fingertip around it.

Three.js is loaded only when this screen is opened; the rest of the site does
not pay for it.

### Rebuilding the model

`public/models/heart.glb` (0.5 MB) is generated, and checked in so the site
builds without network access. To rebuild it:

```bash
npm run build:heart
```

That downloads the 125 source meshes from BodyParts3D by byte range into
`.bp3d-cache/` (about 2.6 MB, cached after the first run), or reads them from a
folder with `--from DIR`. Two parts have no mesh in BodyParts3D and are
**derived**:

- **Ventricular myocardium.** BodyParts3D models the cavities, not the wall
  around them. The script voxelizes the cavities, grows a wall outward by
  distance transform, calibrates its thickness against where the real coronary
  arteries lie on its surface (LV ≈ 8 mm, RV ≈ 3 mm), and labels each point of
  it with its AHA segment.
- **Ligamentum arteriosum**, as a short cord from the pulmonary trunk to the
  aortic arch.

It checks its own output and stops rather than writing a wrong model — for
instance if the posteromedial papillary muscle does not land in the inferior
half of the short-axis ring.

## Artwork and licensing

The illustrations are by **Patrick J. Lynch** and **C. Carl Jaffe, MD** (Yale),
used under **[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/)**. The
credit line under each diagram is part of that licence — leave it in place.

The 3D heart is built from **BodyParts3D, © The Database Center for Life
Science**, licensed under
**[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)**. The ventricular
myocardium and ligamentum arteriosum are derived from it for this app. The
credit shows under the viewer.

The window-by-window echo views and the consoles are original vector drawings
made for this app.

Around a hundred more cardiac plates from the same collection sit in
[Category:Medical illustrations by Patrick Lynch](https://commons.wikimedia.org/wiki/Category:Medical_illustrations_by_Patrick_Lynch)
on Wikimedia Commons, including subcostal and TEE views, the 17-segment model,
and roughly forty pathology plates. Adding one is the workflow below.

## How it works

The artwork is the visible layer. Hit regions are separate, invisible paths
derived from the illustration's own geometry with boolean operations, so a
highlighted structure lines up with the drawing exactly instead of being a
hand-traced approximation. Highlighting outlines that exact boundary in the
answer's own colour (amber for the question, green for correct, red for
incorrect) rather than washing it in a neutral tint, so on a crowded console you
can see precisely which key is meant. Once an answer is shown, the artwork turns
grey so that red always means incorrect, never an artery.

**Labels are callouts**, the way an anatomical atlas sets them: the name sits
in a gutter clear of the drawing and an arrow points to the structure. Each
name is measured, wrapped, and stacked down whichever side of the frame its
structure is nearest, with the columns rebalanced if one side fills up — so
nothing overlaps even with twenty-six controls named at once. Screens that show
labels reserve the gutters up front, so the drawing does not resize under you
the moment an answer appears.

**Five question types.** *Find it* names a structure and you select it; *Name
it* outlines a structure and you choose from four options. Distractors are not
random — each structure lists what it actually gets confused with, so the
moderator band comes up against the papillary muscles rather than the aorta.
The console views add *Function*, *Task* and *Other console*; a mode
only appears on a view whose data can actually support it, so the echo views
still offer two.

**Every diagram zooms.** Pinch, drag, or use the buttons — up to six times, and
the callouts scale with it. Several structures on an echo plate are smaller
than a fingertip on a phone, so this is what makes them reliably tappable. A
drag that crosses a structure pans rather than answering.

**Every page has a URL.** `/learn/view/echo-plax`, `/practice/view/echo-a4c`,
`/scanning/procedure/ge-shutdown` and so on can be bookmarked or shared, and the
browser's Back button steps back through them. A running session is held in
memory, so reloading it returns to where it was started.

**Hints, keys and screen readers.** Each question has up to three hints: on a
choice question each removes a wrong answer, on a find question they give the
structure's group, then outline the candidates, then show the answer. Any hint
means the answer does not count as known. On a keyboard, 1–4 answer, Enter
continues, H shows a hint and Esc ends the session. Verdicts are announced, and
find questions offer *Choose from a list instead* so they never require
pointing.

**Themes.** *Scan room* is pitch black, *Study* is white, and *System* follows
the device. Echo views, scans and the 3D heart always sit on black, as on the
machine. The interface chrome is monochrome. Colour does two separate jobs:
answer colours (amber, green, red, sky blue, orange) only ever mark answers, and
six muted identity colours (indigo, violet, orchid, teal, slate, grey, in
`src/content.ts`) tell windows, topics, tests and consoles apart on cards,
icons, rings and bars. Identity colours never appear inside a question. The type
is Atkinson Hyperlegible, designed for low-vision readers.

**What it remembers**, in `localStorage`, per structure and per view:

- Two correct in a row marks a structure *solid*; the percentage on each card is
  how many of that view's structures are solid.
- Questions are ordered by how overdue they are — never seen first, then low
  accuracy, then whatever has rested longest.
- Taking a hint means the answer does not count, so it comes back round.
- Answered structures come back for review: anything not yet correct twice in
  a row, then after 1, 3 and 7 days.
- The results screen offers to practise only the ones you missed, and every
  finished session is listed in Progress.

*Reset all progress* in Progress clears it.

## Running it

```bash
npm install
```

```bash
npm run dev
```

## Deploying to Cloudflare Pages

It builds to plain static files — no server, no API, no environment variables.

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Framework preset:** Vite

Connect the repo in the Cloudflare dashboard and that is the whole
configuration. Or push a build straight up:

```bash
npm run build && npx wrangler pages deploy dist
```

## Adding real scans

Illustrations teach the layout; real scans teach you to find it in speckle and
dropout. The [CAMUS dataset](https://www.creatis.insa-lyon.fr/Challenge/camus/)
(CREATIS, Université de Lyon) is 500 patients of apical two- and four-chamber
echoes, each with a **clinical expert's segmentation** of the LV cavity, the
myocardium and the left atrium.

Those expert contours become the hit regions, so the answers come from the
cardiologist who drew them rather than from anybody guessing at a grainy still.

The dataset is **not bundled** — it is CC BY-NC-SA 4.0, non-commercial. The
training set's NIfTI files are served publicly, with no login, from the
dataset's own [Human Heart Project](https://humanheart-project.creatis.insa-lyon.fr/)
server, so the importer downloads directly:

```bash
npm run import:camus -- --patients 20 --views 4CH,2CH
```

That fetches 20 patients (from `patient0001`), writes a PNG per frame into
`public/scans/`, and writes a view module into `src/data/scans/`, which
register themselves — the new views appear under "Real scans" on the home
screen. Downloads are cached in `.camus-cache/`, so re-running with the same
range doesn't refetch. Use `--start` to pick a different range, e.g.
`--start 101 --patients 20` for patients 101–120.

All three folders (`public/scans/`, `src/data/scans/`, `.camus-cache/`) are
gitignored, since the dataset is not ours to redistribute. If you deploy the
scan views, the non-commercial term and the citation named on the CAMUS page
apply to your site too.

If you already have a local copy of the mhd/raw or NIfTI release, point the
importer at its `database` folder instead and it reads from disk:

```bash
npm run import:camus -- /path/to/CAMUS/database --patients 3 --views 4CH,2CH
```

The importer parses NIfTI headers and gzip itself, encodes the PNGs with
nothing but `zlib`, and pulls outlines off the expert masks by crack-following
plus Douglas–Peucker — no dependencies, and the traced polygons come out
within about 1% of the mask areas measured against the source segmentation.

## Adding or editing a view

Everything is data. A view is one file in `src/data/` exporting a `Diagram`: a
`viewBox`, an `art` layer of illustration paths, and a list of `Region`s. Each
region carries an SVG path, a name, a group, and a sentence on why it matters —
that sentence is what gets shown after every answer, right or wrong.

Regions are hit-tested in declaration order, last one wins, so small structures
sitting inside larger ones must be declared after them. Labels place themselves
at the point furthest inside each shape, so `label` only needs setting when you
want the text outside the structure.

### Drawing an echo view

The window-by-window views are not cut from artwork; they are built from shape
helpers in `src/data/echo/`. `geom.ts` holds the sector and the primitives —
smooth closed curves, bands of a given width along a line, rings and ring
segments — and `build.ts` turns a list of parts into a `Diagram`. Each part is
both the artwork and the hit region, painted in a fixed echo tone:

```ts
{ id: 'ias', name: 'Interatrial septum', group: 'septum', tone: 'muscle',
  note: N.ias, confusableWith: ['inf-ivs'],
  d: band([[320, 358], [312, 420], [306, 462]], 8) },
```

Notes shared between views live in `notes.ts`, and pieces that recur —
the aortic valve's three cusps, the six-segment LV ring, the RV crescent — are
in `shared.ts`, with a turn angle for views that show them rotated. A view file
exports its list; `src/data/index.ts` gives the window its band.

### Building a view from an illustration

Four scripts do the work, all needing `inkscape` on the path:

```bash
node scripts/lynch-bbox.cjs art.svg              # what each path is, by bounding box
```

```bash
node scripts/lynch-explode.cjs art.svg out.png --grid --only 4,5
```

Renders paths numbered and colour-coded over a coordinate grid, so you can see
which path is which structure and read off the coordinates for cutter shapes.

```bash
node scripts/lynch-cut.cjs art.svg spec.json regions.json
```

Applies boolean operations to derive regions from the artwork's own paths. A
spec entry names a starting shape and operations to apply — intersect the right
heart's blood pool with a half-plane at the tricuspid annulus and you have the
atrium and the ventricle as separate, exact regions:

```json
{ "id": "right-atrium", "from": { "path": 4 },
  "ops": [{ "op": "intersection", "shape": "M 60 170 L 420 210 L 420 440 L 60 440 Z" }] }
```

```bash
node scripts/lynch-verify.cjs art.svg regions.json out.png
```

Overlays every region on the artwork in a different colour. Check this before
writing any prose — it is where mistakes are obvious.

Then write a meta file with the names, groups and notes, and assemble:

```bash
node scripts/lynch-import.cjs art.svg regions.json meta.json src/data/newView.ts
```

Add the export to `src/data/index.ts` and it appears on the home screen with its
own progress tracking.

### Previewing without the app

```bash
node scripts/render-diagram.cjs src/data/plax.ts plax /tmp/plax.png --highlight aortic-valve
```
