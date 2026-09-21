# Cardiac anatomy drill

A click-the-structure quiz for cardiac sonography, built on professionally
illustrated echo views with a scheduler that keeps bringing back whatever you
keep missing.

## The views

| View | Structures | Covers |
| --- | --- | --- |
| Chest cross-section | 10 | Lungs, pericardium, ventricles, spine, sternum, descending aorta, oesophagus, and the parasternal window |
| Four chamber | 14 | Both AV valves, both septa, all four chambers, the atrial and ventricular walls, apex, left pulmonary vein |
| Parasternal long axis | 14 | RVOT through to the descending aorta — LVOT, aortic root, sinotubular junction, both mitral leaflets, pericardium |
| Short axis · aortic valve | 10 | All three aortic cusps separately, RVOT, pulmonic valve, pulmonary trunk, both atria, the septum |

Optionally, real echocardiograms — see [Adding real scans](#adding-real-scans).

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

**Two extra quiz modes** come with them. *Do the job* describes a situation —
"the near field is washed out but the apex is too dark" — and you click the
control that fixes it. *Other machine* highlights a control and asks for its
counterpart on the other manufacturer's console, which is what makes moving
between a GE and a Philips room survivable.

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

## Artwork and licensing

The illustrations are by **Patrick J. Lynch** and **C. Carl Jaffe, MD** (Yale),
used under **[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/)**. The
credit line under each diagram is part of that licence — leave it in place.

Around a hundred more cardiac plates from the same collection sit in
[Category:Medical illustrations by Patrick Lynch](https://commons.wikimedia.org/wiki/Category:Medical_illustrations_by_Patrick_Lynch)
on Wikimedia Commons, including subcostal and TEE views, the 17-segment model,
and roughly forty pathology plates. Adding one is the workflow below.

## How it works

The artwork is the visible layer. Hit regions are separate, invisible paths
derived from the illustration's own geometry with boolean operations, so a
highlighted structure lines up with the drawing exactly instead of being a
hand-traced approximation. Highlighting outlines that exact boundary in the
answer's own colour — green for right, red for wrong — rather than washing it
in a neutral tint, so on a crowded console you can see precisely which key is
being talked about.

**Labels are callouts**, the way an anatomical atlas sets them: the name sits
in a gutter clear of the drawing and an arrow points to the structure. Each
name is measured, wrapped, and stacked down whichever side of the frame its
structure is nearest, with the columns rebalanced if one side fills up — so
nothing overlaps even with twenty-six controls named at once. Screens that show
labels reserve the gutters up front, so the drawing does not resize under you
the moment an answer appears.

**Four quiz modes.** *Find it* gives a name and you click the structure; *Name
it* highlights a structure and you pick from four options. Distractors are not
random — each structure lists what it actually gets confused with, so the
moderator band comes up against the papillary muscles rather than the aorta.
The console views add *Do the job* and *Other machine*; a mode only appears on
a view whose data can actually support it, so the echo views still offer two.

**What it remembers**, in `localStorage`, per structure and per view:

- Two correct in a row marks a structure *solid*; the percentage on each card is
  how many of that view's structures are solid.
- Questions are ordered by how overdue they are — never seen first, then low
  accuracy, then whatever has rested longest.
- Taking a hint means the answer does not count, so it comes back round.
- The results screen offers to drill only the ones you missed.

"Reset everything" on the home screen clears it.

## The home screen

Sections fold. Each console gets its own band, the illustrated views get one,
and the procedures get one. The imported scans are last and start folded away —
there can be hundreds of them and they are near-identical cards, so left open
they bury everything else. Opening one gives a denser grid than the rest of the
page uses, for the same reason.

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
