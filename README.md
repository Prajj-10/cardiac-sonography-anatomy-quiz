<div align="center">

<img src="public/favicon.svg" width="72" alt="" />

# Cardiac anatomy drill

**Learn the anatomy of every standard echo view, then test yourself until it sticks.**

A study and quiz app for cardiac sonography: labelled echo views, real scans,
a rotatable 3D heart, the ultrasound consoles you scan on, and a review
schedule that brings back what you miss.

[![Live demo](https://img.shields.io/badge/live_demo-open_the_app-111214?style=for-the-badge)](https://cardiac-anatomy-quiz.in-progress.workers.dev)

![React 19](https://img.shields.io/badge/React-19-3b82f6?style=flat-square&logo=react&logoColor=white)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-2f74c0?style=flat-square&logo=typescript&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-7c5cff?style=flat-square&logo=vite&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-0.187-111214?style=flat-square&logo=threedotjs&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-f38020?style=flat-square&logo=cloudflare&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-1f9d55?style=flat-square)](LICENSE)

[Features](#features) · [Screenshots](#screenshots) · [Version history](#version-history) ·
[Getting started](#getting-started) · [Adding content](#adding-content) · [Credits](#credits-and-licences)

<br />

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/today-light.webp" />
  <img src="docs/screenshots/today-dark.webp" alt="The Today page: continue the last session, structures due for review, weak spots, quick practice, and the three echo windows with mastery rings" width="900" />
</picture>

</div>

---

## Features

| | |
|---|---|
| 🫀 **22 echo views** | Every view of a standard transthoracic study, grouped by acoustic window (parasternal, apical, subcostal, suprasternal), plus four illustrated plates. Each shows its probe position, marker direction and screen orientation. |
| 🎯 **Real practice** | *Find it* (select the structure) and *Name it* (choose from four). Wrong options are the structures people actually confuse, not random ones. Hints, a 90-second timed round, and a results screen that lets you redo the ones you missed. |
| 🧪 **Tests** | *Which view is this?*, *Identify the window*, *Label the view* (place every label), and *Match abbreviations*. |
| 🩺 **Scanning skills** | Place the M-mode cursor, CW line or PW and tissue Doppler sample volume on the view; fix a badly set-up image; recall ASE normal values; spot eight common abnormal findings drawn beside their normal views; and say which view comes next in a standard study. |
| 🔁 **Review schedule** | Two correct in a row without a hint marks a structure mastered. Anything missed comes back first, then after 1, 3 and 7 days. |
| 🧊 **3D heart** | A rotatable heart from open anatomical meshes. Cut it along the PSAX, PLAX and A4C planes and play a sweep through each, open it apart at the valves, watch the blood flow through it, and quiz on it, including which coronary artery supplies each wall. |
| 🖥️ **Ultrasound consoles** | GE LOGIQ S8 and Philips Affiniti 70 drawn key by key: what each control does, which one fixes a given problem, and its counterpart on the other machine. Three step-by-step procedures. |
| 🩻 **Real scans** (optional) | Apical two- and four-chamber echoes from the CAMUS dataset, with a clinical expert's outlines as the answer key. |
| 🔍 **Search** | Find any structure, view, console control, procedure, 3D heart part or setting by name or abbreviation (PLAX, LV, IVC), typos included. A result opens with the thing selected. |
| 📝 **Mock exam** | 20, 40 or 60 multiple-choice questions, timed, with no marking until you submit. Go back, change answers and flag questions, then get a score by window and by question type. |
| 🎯 **Weak spots** | Everything you miss most often in one list, worst first, with a link to study each one and a button to practise them all. |
| 💾 **Backup and restore** | Save your progress to a file and restore it on another phone, browser, or the installed app, combining or replacing what is there. |
| ✈️ **Fully offline** | One button saves every page, scan and the 3D heart (about 14 MB), so the whole app works with no signal. |
| 🚩 **Report a problem** | Every question and view has a report link. Reports carry the question and answer with them and go to a database in your Cloudflare account, with no sign-in for whoever reports. |
| 🔄 **Update notice** | An app left open for days learns when a new version is deployed, and offers to reload (never in the middle of a session). |
| 📲 **Installs as an app** | On Android, iPhone, iPad, Mac, Windows, Linux and ChromeOS, with its own icon. Opens in its own window and works offline for anything opened before. |
| ♿ **Built for everyone** | Keyboard shortcuts, screen-reader announcements, a list alternative to pointing, Atkinson Hyperlegible type, dark and light themes, and reduced motion respected. |

The app has five sections: **Today**, **Learn**, **Practice**, **Scanning** and
**Progress**. Every page has its own URL, so pages can be bookmarked and Back
works. Progress is stored only in the browser.

## Screenshots

The desktop screenshots follow your GitHub theme: dark (*Scan room*) in dark
mode, light (*Study*) in light mode. Open a section to see more.

<details open>
<summary><b>Desktop</b></summary>
<br />

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/question-light.webp" />
        <img src="docs/screenshots/question-dark.webp" alt="A Name it question on the parasternal long axis: the wrong pick in red, the right answer in green, and an explanation" />
      </picture>
      <p align="center"><sub><b>A question</b>: the wrong pick in red, the answer in green, and why it matters</sub></p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/study-light.webp" />
        <img src="docs/screenshots/study-dark.webp" alt="The PLAX view page with every structure labelled and the probe, window and marker card" />
      </picture>
      <p align="center"><sub><b>A view</b>: every structure labelled, with probe, window and marker</sub></p>
    </td>
  </tr>
  <tr>
    <td>
      <picture>
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/heart3d-light.webp" />
        <img src="docs/screenshots/heart3d-dark.webp" alt="The 3D heart with the practice panel beside it" />
      </picture>
      <p align="center"><sub><b>3D heart</b>: rotate, cut along echo planes, and quiz on it</sub></p>
    </td>
    <td>
      <picture>
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/console-light.webp" />
        <img src="docs/screenshots/console-dark.webp" alt="The GE LOGIQ S8 console with every key labelled" />
      </picture>
      <p align="center"><sub><b>Consoles</b>: every key labelled, then drilled</sub></p>
    </td>
  </tr>
  <tr>
    <td>
      <picture>
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/learn-light.webp" />
        <img src="docs/screenshots/learn-dark.webp" alt="The parasternal window page listing its eight views with mastery rings" />
      </picture>
      <p align="center"><sub><b>Learn</b>: views grouped by acoustic window</sub></p>
    </td>
    <td>
      <picture>
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/progress-light.webp" />
        <img src="docs/screenshots/progress-dark.webp" alt="The Progress page with overall mastery and bars by window and by topic" />
      </picture>
      <p align="center"><sub><b>Progress</b>: mastery by window and by topic</sub></p>
    </td>
  </tr>
</table>

</details>

<details>
<summary><b>Phone</b></summary>
<br />

<table>
  <tr>
    <td width="33%"><img src="docs/screenshots/phone-today.webp" alt="Today on a phone, with the bottom tab bar" /><p align="center"><sub>Today</sub></p></td>
    <td width="33%"><img src="docs/screenshots/phone-question.webp" alt="A question on the apical four chamber view on a phone" /><p align="center"><sub>A question on A4C</sub></p></td>
    <td width="33%"><img src="docs/screenshots/phone-heart3d.webp" alt="The 3D heart on a phone" /><p align="center"><sub>3D heart</sub></p></td>
  </tr>
</table>

</details>

<details>
<summary><b>Both themes side by side</b></summary>
<br />

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/question-dark.webp" alt="A question in the dark Scan room theme" /><p align="center"><sub><b>Scan room</b>: pitch black, for dim rooms</sub></p></td>
    <td width="50%"><img src="docs/screenshots/question-light.webp" alt="A question in the light Study theme" /><p align="center"><sub><b>Study</b>: light, for reading</sub></p></td>
  </tr>
</table>

Echo views, scans and the 3D heart always sit on black, as they would on the
machine. Answer colours mean only answers (amber for the question, green for
correct, red for incorrect, blue for hints), and six muted identity colours
tell windows, topics, tests and consoles apart.

</details>

## Version history

<details open>
<summary><b>v4 · Interface redesign</b> · December 2026 (current)</summary>
<br />

- Five sections (Today, Learn, Practice, Scanning, Progress) with a tab bar on
  phones and a rail on wider screens, and a real URL for every page.
- Dark *Scan room* and light *Study* themes, answer colours that only ever mean
  answers, and identity colours for windows, topics and tests.
- One question screen for every kind of question, with a three-step hint
  ladder, keyboard shortcuts and screen-reader support.
- New tests: *Which view is this?*, *Identify the window*, *Label the view*,
  *Match abbreviations*, and a 90-second timed round.
- Motion: the theme grows from its switch, the tab highlight glides, reset needs
  a press and hold, and loading shows skeletons and a progress bar.

The screenshots above are this version.

</details>

<details>
<summary><b>v3 · 3D heart and the standard echo views</b> · 17 December 2026</summary>
<br />

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/history/v3-home.webp" alt="Version 3 home screen with the parasternal window band" /></td>
    <td width="50%"><img src="docs/screenshots/history/v3-feature.webp" alt="Version 3 3D heart" /></td>
  </tr>
</table>

- A rotatable 3D heart built from BodyParts3D, with cuts along the echo planes
  and its own quiz (find, name, echo plane, blood supply, trace the blood flow).
- Seventeen window-by-window echo views drawn the way the machine shows them,
  with AHA 17-segment wall names.

</details>

<details>
<summary><b>v2 · Ultrasound consoles</b> · 21 September 2026</summary>
<br />

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/history/v2-home.webp" alt="Version 2 home screen with the GE LOGIQ S8 consoles" /></td>
    <td width="50%"><img src="docs/screenshots/history/v2-feature.webp" alt="Version 2 Other machine question on the GE console" /></td>
  </tr>
</table>

- Eight console views of the GE LOGIQ S8 and Philips Affiniti 70.
- Three new question types: *What it does*, *Do the job* and *Other machine*.
- Step-by-step procedure drills: a GE exam, a GE shutdown and a Philips exam.

</details>

<details>
<summary><b>v1 · First release</b> · 31 August 2026</summary>
<br />

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/history/v1-home.webp" alt="Version 1 home screen with four illustrated views" /></td>
    <td width="50%"><img src="docs/screenshots/history/v1-feature.webp" alt="Version 1 Find it question on the four chamber view" /></td>
  </tr>
</table>

- Four illustrated views (chest cross-section, four chamber, PLAX, PSAX at the
  aortic valve) with *Find it* and *Name it* questions and progress tracking.
- The importer for real scans from the CAMUS dataset.

</details>

## Getting started

**You need:** [Node.js](https://nodejs.org/) 20.19+ or 22.12+ (22 LTS recommended) and npm.

```bash
git clone https://github.com/Prajj-10/cardiac-sonography-anatomy-quiz.git
```

```bash
cd cardiac-sonography-anatomy-quiz && npm install
```

```bash
npm run dev
```

Open http://localhost:5173. That's the whole setup: no server, database, API
keys or environment variables.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server with hot reload |
| `npm run build` | Type-checks, then builds static files into `dist/` |
| `npm run preview` | Serves the built `dist/` locally, the way it will be deployed |
| `npm run lint` | Lints with oxlint |
| `npm run deploy` | Builds, then deploys to Cloudflare Workers with wrangler |
| `npm run import:camus` | Downloads and imports real scans (see [Real scans](#real-scans-camus)) |
| `npm run build:heart` | Rebuilds the 3D heart model (see [The 3D heart](#the-3d-heart)) |
| `npm run build:icons` | Rebuilds the app icons in `public/icons/` (needs inkscape) |
| `npm run reports` | Lists open problem reports (see [Problem reports](#problem-reports)) |
| `npm run screenshots` | Retakes the README screenshots (see [Screenshots script](#screenshots-script)) |

### Deploying

**Cloudflare Workers** (how the live demo is hosted): `wrangler.jsonc` serves
`dist/` as static assets, falls back to `index.html` so deep links work, and
runs the small Worker in `worker/` for `/api/*` only.

```bash
npm run deploy
```

The first deploy also creates the D1 database for problem reports
(`cardiac-anatomy-quiz-reports`) in your Cloudflare account; the Worker creates
its table on the first report. Nothing to set up by hand.

**Any other static host:** build command `npm run build`, output directory
`dist`. Set up a single-page-app fallback to `index.html` so reloading
`/learn/view/echo-plax` works. Everything works except sending problem
reports, which need the Worker.

### Problem reports

People report from the link under each answered question, on every Learn view,
or from **Progress › Settings › Feedback**. A report holds the kind of problem,
an optional description, what was on screen (view, question, their answer, the
app's answer), the app version and a coarse browser and device ("Safari on
iPhone, installed"). No names, emails or IP addresses are stored; the address
is used only for the rate limit of 10 reports a minute. A report made offline
waits on the device and is sent later.

```bash
npm run reports                  # open reports, newest first
npm run reports -- --all         # including resolved ones
npm run reports -- --done 3 7    # mark #3 and #7 resolved
npm run reports -- --reopen 3
npm run reports -- --local       # the local database from `npx wrangler dev`
```

The same table is in the Cloudflare dashboard under **Storage & databases › D1**.
In `npm run dev` there is no Worker, so a report is checked and printed in the
terminal instead of saved. To try the real Worker locally, run
`npm run build && npx wrangler dev`.

### Updates

Each build writes `version.json`. The app checks it when it opens, when it comes
back to the screen and every half hour, and shows **A new version is
available** with Reload and Later. It waits until a running session ends.
**Progress › Settings › App** shows the version and has **Check for updates**.

## Using the app

### Install it

Open **Progress › Settings › App**. Where the browser can install directly
(Chrome, Edge, Samsung Internet and other Chromium browsers), there's an
**Install app** button, also shown as an install icon next to the theme
switch. Elsewhere, the section shows that browser's own steps:

| Device | How |
|---|---|
| Android | **Install app** button, or browser menu › *Install app* / *Add to Home screen* |
| iPhone and iPad | Share › *Add to Home Screen* (Safari, Chrome and other iOS browsers) |
| Mac | **Install app** in Chrome or Edge, or *File › Add to Dock* in Safari |
| Windows, Linux, ChromeOS | **Install app** in Chrome or Edge, or the install icon in the address bar |

Firefox on a computer can't install web apps; open the site in another browser.
Once installed, the app opens in its own window and anything you've opened
before (pages, the 3D model, scans) works offline. New versions arrive the next
time it opens with a connection.

### Search, weak spots, mock exam, 3D heart animations and offline use

- **Search**: the magnifier in the top bar on a phone (it opens full
  screen), the box at the top of the side rail elsewhere, or <kbd>/</kbd> or
  <kbd>Ctrl</kbd> <kbd>K</kbd> from anywhere. It matches names,
  abbreviations, and "4" for "four", forgives a typo, and remembers your
  last six picks. A structure opens on the view named after it where there
  is one (IVC on Subcostal IVC), already selected; a 3D heart part opens
  selected on the model; a setting scrolls to it.

- **Weak spots** (Practice › Weak spots): anything answered at least twice with
  less than 70% right, worst first, grouped into echo structures, view and
  window recognition, scanning skills, console controls and the 3D heart.
  Each row opens the view with that structure selected. An item leaves the list after three right
  answers in a row.
- **Mock exam** (Practice › Mock exam): about 70% name an outlined structure,
  15% name the view and 15% name the window, spread evenly over the three
  windows and drawn at random rather than from your progress. Timed at 45
  seconds a question; at zero it submits what you have. Results list every
  answer with the view, the note and a report link, and *Practise the missed*
  turns the misses into a normal session. Answers count towards progress.
- **Backup and restore** (Progress › Settings › Your progress): *Back up
  progress* saves a `.json` file (on a phone it opens the share sheet: Save to
  Files, AirDrop and so on). *Restore from a backup* asks whether to combine
  with this device (the newer result wins for each structure) or replace it.
  On iPhone and iPad the installed app has separate storage from Safari, so
  this is how progress moves between them.
- **3D heart animations** (Learn › 3D heart): *Play the sweep* on a PSAX,
  PLAX or A4C cut steps the plane through the standard levels (aortic
  valve to apex; PLAX to RV inflow; A4C to A5C), with the matching echo
  view linked beside it. *Open the heart* separates it at the valve plane;
  *Show the blood flow* runs particles from the venae cavae to the lungs
  and from the pulmonary veins to the aorta over a faint line of the whole
  route, clipped to any cut. They speed up through the valves and slow in
  the chambers (illustrative, not measured). Blue is oxygen-poor and red
  oxygen-rich; the legend notes these are not Doppler colours. Choosing a
  part turns the camera to it and fades the walls if it is inside. There
  is deliberately no beating or valve motion: the model has no data for
  it. With reduced motion set on the device, moves jump to the end.
- **Offline use** (Progress › Settings › App): *Save everything for offline
  use* downloads every file listed in `offline-manifest.json`, which the build
  writes. After an update the new files are fetched automatically.

### Scanning skills

Under Practice › Scanning skills, and in Learn for the parts worth reading
first:

- **Doppler and M-mode placement**: tap the view to put the M-mode cursor, CW
  line, PW sample volume or tissue Doppler sample volume where it belongs, then
  check. A cursor or CW line counts if the line from the transducer passes
  through the target; a sample volume counts if it sits inside it. Sixteen
  placements across PLAX, PSAX, the apical views, the subcostal IVC and
  abdominal aorta, and the suprasternal arch.
- **Image optimisation**: a problem with the image or the Doppler trace, and
  four controls to choose from. Gain and TGC problems are drawn over the view.
  Written for any machine; the consoles under Scanning show where each control
  is on the GE and Philips machines.
- **Normal values**: cut-offs for LV size, wall thickness, mass and ejection
  fraction, LA volume, the right heart, IVC and RA pressure, and diastolic
  function. Each answer names its source guideline.
- **Abnormal findings** (Learn › Abnormal findings): pericardial and pleural
  effusion, dilated LV and RV, left atrial enlargement, LV hypertrophy, apical
  thrombus and a dilated IVC, each drawn on the standard view with a tab to the
  normal one. The test mixes in normal views, so *No abnormality* is sometimes
  the answer. The drawings are schematic: what to look for, not how to grade it.
- **Exam order** (Learn › Standard exam order): the 21 views of a
  comprehensive study in the ASE 2019 sequence, with what each adds. The test
  asks which view comes next. Labs adapt the order, and the app says so.

### Shortcuts and features

| Key | Action |
|---|---|
| <kbd>1</kbd>–<kbd>4</kbd> | Choose an answer |
| <kbd>Enter</kbd> | Continue to the next question |
| <kbd>H</kbd> | Show a hint |
| <kbd>Esc</kbd> | End the session |
| <kbd>/</kbd> or <kbd>Ctrl</kbd> <kbd>K</kbd> | Search |
| <kbd>←</kbd> <kbd>→</kbd>, <kbd>F</kbd> | Mock exam: previous and next question, flag |
| Hold <kbd>Space</kbd> | Confirm *Reset all progress* (or press and hold it) |

- **Hints:** each question has up to three. On a choice question each removes a
  wrong answer. On a find question they give the structure's group, then outline
  the candidates, then show the answer. A hinted answer does not count as known.
- **Zoom:** every image pinches, drags and zooms up to 6×, so small structures
  are easy to select on a phone. A drag pans rather than answering.
- **Without pointing:** find questions offer *Choose from a list instead*, and
  verdicts are announced to screen readers.
- **What's stored:** progress per structure and per view, session history,
  the theme and recent searches, all in `localStorage` on this device. Back
  it up from Settings; *Reset all progress* clears it.

## Project structure

```text
├── public/
│   ├── manifest.webmanifest    App name, icons, shortcuts for installing
│   ├── sw.js                   Service worker: offline use once installed
│   ├── icons/                  App icons for every platform (npm run build:icons)
│   ├── screenshots/            Shown in the browser's install dialog
│   ├── models/heart.glb        3D heart (generated, committed)
│   └── scans/                  CAMUS scan images (generated, gitignored)
├── worker/
│   ├── index.ts                The Worker: answers /api/report, passes the rest to the files
│   └── report.ts               Report rules, shared by the Worker, the app and the dev server
├── scripts/                    Model builder, scan importer, artwork tools, screenshots, reports
├── docs/screenshots/           README images (npm run screenshots)
└── src/
    ├── App.tsx                 Route table
    ├── router.ts               URLs, links and Back
    ├── content.ts              Windows, topics, plates, consoles and identity colours
    ├── practice.ts             Session builders and the tests registry
    ├── skills.ts               Placement, image, normal-value, finding and exam-order questions
    ├── quiz.ts                 Question picking, choices and ordering
    ├── storage.ts              Progress, review schedule and history (localStorage)
    ├── theme.ts · motion.ts    Theme setting and shared motion helpers
    ├── install.ts              Install prompt, platform detection, offline worker
    ├── update.ts · report.ts   New-version check; sending and queueing problem reports
    ├── offline.ts              Saving every file for offline use
    ├── search.ts               The search index, ranking and recent searches
    ├── styles.css              Design tokens and all styles
    ├── pages/                  Today, Learn, ViewPage, Practice, WeakSpots, Exam, Scanning, Progress, Skills
    ├── components/
    │   ├── Shell.tsx           Tab bar, rail, page header, cards
    │   ├── session.tsx         Shared question-screen pieces
    │   ├── Quiz.tsx            Question sessions on 2D views
    │   ├── DiagramView.tsx     Draws a view: art, hit regions, callouts, zoom
    │   ├── marks.tsx           Cursors, sample volumes and image faults drawn over a view
    │   ├── Heart3D.tsx         The 3D viewer (three.js, lazy-loaded)
    │   ├── HeartQuiz.tsx       Quizzing on the 3D heart
    │   ├── LabelAll.tsx · MatchPairs.tsx · Workflow.tsx   Tests and procedures
    │   ├── ReportProblem.tsx   The report link and form
    │   ├── Sheet.tsx           The dialog used by reports, restore and the exam
    │   ├── Search.tsx          The search dialog and its keyboard shortcut
    │   ├── heartMotion.ts      3D heart camera moves, opening and blood flow
    │   ├── Backup.tsx · OfflineCopy.tsx   Settings: backup and restore, offline copy
    │   ├── UpdateNotice.tsx    The new-version notice and the version line in Settings
    │   └── motion.tsx          Hold-to-confirm and progress buttons, skeletons
    └── data/
        ├── echo/               The window-by-window echo views, abnormal findings and shape helpers
        ├── doppler.ts          Cursor and sample-volume placements and how they are marked
        ├── knobs.ts            Image-optimisation problems and fixes
        ├── normals.ts          Normal values, with their guideline
        ├── protocol.ts         The standard order of a study
        ├── machines/           The consoles, built from geometry
        ├── scans/              CAMUS views (generated, gitignored)
        ├── heart3d.ts · heart3dQuiz.ts   3D heart parts and questions
        ├── workflows.ts        Console procedures
        └── *.ts                The four illustrated plates
```

## Adding content

Everything is data. A view is one file in `src/data/` that exports a `Diagram`:
a `viewBox`, an `art` layer of illustration paths, and a list of `Region`s. Each
region has an SVG path, a name, a group, and a sentence on why it matters,
which is shown after every answer, right or wrong. New views get progress
tracking, practice and tests without any new components.

Regions are hit-tested in declaration order, last one wins, so small structures
inside larger ones must be declared after them. Labels place themselves at the
point furthest inside each shape, so `label` only needs setting when the text
should sit outside the structure.

<details>
<summary><b>Drawing an echo view</b></summary>
<br />

The window-by-window views are built from shape helpers in `src/data/echo/`,
not cut from artwork. `geom.ts` holds the sector and the primitives (smooth
closed curves, bands of a given width along a line, strips that split one
vessel into parts, rings and ring segments),
and `build.ts` turns a list of parts into a `Diagram`. Each part is both the
artwork and the hit region, painted in a fixed echo tone:

```ts
{ id: 'ias', name: 'Interatrial septum', group: 'septum', tone: 'muscle',
  note: N.ias, confusableWith: ['inf-ivs'],
  d: band([[320, 358], [312, 420], [306, 462]], 8) },
```

Notes shared between views live in `notes.ts`. Pieces that recur, such as the
aortic valve's three cusps, the six-segment LV ring and the RV crescent, are in
`shared.ts`, with a turn angle for views that show them rotated. A view file
exports its list, and `src/data/index.ts` gives the window its band.

Wall names follow the AHA 17-segment model, so a wall keeps its name from one
view to the next: the septum in A4C is the *inferior* septum, in A3C the
*anterior* septum.

</details>

<details>
<summary><b>Building a view from an illustration</b></summary>
<br />

Four scripts do the work. All need `inkscape` on the path.

```bash
node scripts/lynch-bbox.cjs art.svg
```

Lists every path with its bounding box, to see what each one is.

```bash
node scripts/lynch-explode.cjs art.svg out.png --grid --only 4,5
```

Renders paths numbered and colour-coded over a coordinate grid, to read off
coordinates for cutter shapes.

```bash
node scripts/lynch-cut.cjs art.svg spec.json regions.json
```

Derives regions from the artwork's own paths with boolean operations. Intersect
the right heart's blood pool with a half-plane at the tricuspid annulus and you
have the atrium and the ventricle as separate, exact regions:

```json
{ "id": "right-atrium", "from": { "path": 4 },
  "ops": [{ "op": "intersection", "shape": "M 60 170 L 420 210 L 420 440 L 60 440 Z" }] }
```

```bash
node scripts/lynch-verify.cjs art.svg regions.json out.png
```

Overlays every region on the artwork in a different colour. Check this before
writing any notes; mistakes are obvious here. Then write a meta file with the
names, groups and notes, and assemble:

```bash
node scripts/lynch-import.cjs art.svg regions.json meta.json src/data/newView.ts
```

Add the export to `src/data/index.ts`. To preview a view without the app:

```bash
node scripts/render-diagram.cjs src/data/plax.ts plax /tmp/plax.png --highlight aortic-valve
```

About a hundred more cardiac plates from the same collection are in
[Category:Medical illustrations by Patrick Lynch](https://commons.wikimedia.org/wiki/Category:Medical_illustrations_by_Patrick_Lynch)
on Wikimedia Commons, including subcostal and TEE views, the 17-segment model,
and around forty pathology plates.

</details>

<details>
<summary><b>Drawing a console</b></summary>
<br />

The consoles are **not traced from photographs**. Manufacturer imagery is
copyrighted, and a traced photo gives rough hit boxes over pixels. Each console
is built from geometry in `src/data/machines/` with the helpers in `shapes.ts`:

```ts
const FREEZE = { x: 828, y: 556, w: 86, h: 40 };
// ...the artwork and the hit region both come from the same numbers
{ d: rrect(FREEZE.x, FREEZE.y, FREEZE.w, FREEZE.h, 10), fill: 'var(--machine-key-live)' }
```

A key's artwork and its hit region can never drift apart, and the bundle holds
the numbers rather than path data. Adding a console means one new file and one
line in `src/data/machines/index.ts`. Procedures live in `src/data/workflows.ts`.
Steps that are local convention rather than machine behaviour (which preset a
department uses, how many beats a loop stores) are flagged as such during the
drill.

</details>

<details>
<summary id="the-3d-heart"><b>The 3D heart</b></summary>
<br />

`public/models/heart.glb` (0.5 MB) is generated, and committed so the site
builds without network access. To rebuild it:

```bash
npm run build:heart
```

That downloads the 125 source meshes from BodyParts3D into `.bp3d-cache/`
(about 2.6 MB, cached after the first run), or reads them from a folder with
`--from DIR`. Two parts have no mesh in BodyParts3D and are **derived**:

- **Ventricular myocardium.** BodyParts3D models the cavities, not the wall
  around them. The script voxelizes the cavities, grows a wall outward by
  distance transform, calibrates its thickness against where the coronary
  arteries lie on its surface (LV about 8 mm, RV about 3 mm), and labels each
  point with its AHA segment.
- **Ligamentum arteriosum**, as a short cord from the pulmonary trunk to the
  aortic arch.

The script checks its own output and stops rather than writing a wrong model,
for example if the posteromedial papillary muscle does not land in the inferior
half of the short-axis ring. three.js loads only when the 3D page opens, so the
rest of the app doesn't pay for it.

</details>

<details>
<summary id="real-scans-camus"><b>Real scans (CAMUS)</b></summary>
<br />

The [CAMUS dataset](https://www.creatis.insa-lyon.fr/Challenge/camus/)
(CREATIS, Université de Lyon) has 500 patients of apical two- and four-chamber
echoes, each with a clinical expert's outline of the LV cavity, myocardium and
left atrium. Those outlines become the hit regions, so the answers come from the
cardiologist who drew them.

The dataset is **not bundled**: it is CC BY-NC-SA 4.0, non-commercial. The
importer downloads straight from the dataset's own
[Human Heart Project](https://humanheart-project.creatis.insa-lyon.fr/) server:

```bash
npm run import:camus -- --patients 20 --views 4CH,2CH
```

That fetches 20 patients (from `patient0001`), writes a PNG per frame into
`public/scans/` and a view module into `src/data/scans/`. The views appear under
Learn › Real scans. Downloads are cached in `.camus-cache/`. Use `--start` to
pick another range, for example `--start 101 --patients 20`. To read a local copy
instead, pass its `database` folder:

```bash
npm run import:camus -- /path/to/CAMUS/database --patients 3 --views 4CH,2CH
```

All three folders are gitignored. If you deploy the scan views, the
non-commercial term and the citation named on the CAMUS page apply to your site
too. The importer has no dependencies: it parses NIfTI and gzip itself, encodes
PNGs with `zlib`, and traces outlines that land within about 1% of the expert
mask areas.

</details>

<details>
<summary id="screenshots-script"><b>Screenshots script</b></summary>
<br />

`scripts/screenshots.mjs` takes every image in `docs/screenshots/` (apart from
the version history). It serves a built copy of the app, drives a headless
Firefox over WebDriver BiDi, and saves WebP. It needs Node 22+ and Firefox
installed, and no other packages.

```bash
npm run build && npm run screenshots
```

```bash
node scripts/screenshots.mjs --only question,heart3d
```

Each shot starts from the same demo progress, built from the app's own data, so
the pages don't look empty. Pass `--demo off` for a clean slate. Build from a
fresh clone so the gitignored CAMUS scans never appear in a published picture.

</details>

<details>
<summary><b>Everything that's in the app</b></summary>
<br />

**Illustrated plates**

| View | Structures | Covers |
| --- | --- | --- |
| Chest cross-section | 10 | Lungs, pericardium, ventricles, spine, sternum, descending aorta, oesophagus, and the parasternal window |
| Four chamber | 14 | Both AV valves, both septa, all four chambers, the atrial and ventricular walls, apex, left pulmonary vein |
| Parasternal long axis | 14 | RVOT through to the descending aorta: LVOT, aortic root, sinotubular junction, both mitral leaflets, pericardium |
| Short axis · aortic valve | 10 | All three aortic cusps, RVOT, pulmonic valve, pulmonary trunk, both atria, the septum |

**Echo views by window**

| Window | Views |
| --- | --- |
| Parasternal | PLAX · RV inflow · RV outflow · PSAX at the bifurcation, aortic valve, mitral valve, papillary muscles and apex |
| Apical | A4C · RV-focused A4C · coronary sinus view · A5C · A3C · A2C · apical long axis |
| Subcostal | Subcostal 4C · IVC · abdominal aorta · SAX at the aortic valve · SAX at the mitral valve |
| Suprasternal | Long axis of the arch · short axis (arch, right pulmonary artery, left atrium and the four pulmonary veins) |

The RV-focused, coronary sinus, abdominal aorta and both suprasternal views
are drawn from the standard descriptions of the views in the ASE guidelines;
the others follow the course worksheets.

**Consoles**

| View | Controls | Covers |
| --- | --- | --- |
| GE LOGIQ S8 · console | 26 | Every hard key: power, TGC, the mode row, annotation, trackball, freeze, store |
| GE LOGIQ S8 · touch panel | 16 | Workflow column, probe slots, and the six touch-control types |
| GE LOGIQ S8 · monitor | 10 | Header bar, image area, clipboard, trackball status |
| Philips Affiniti 70 · control panel | 12 | The deck, grouped into the pods your hand learns |
| Philips Affiniti 70 · soft keys and trackball | 13 | Both clusters key by key, plus the arbitration icon |
| Philips Affiniti 70 · touch screen | 10 | Workflow area, tabs, controls, soft key strip |
| Philips Affiniti 70 · image display | 5 | Patient bar, the three panes, status strip |
| Philips Affiniti 70 · system | 11 | The cart: ports, ECG socket, cable hooks, brake |

**Question types**

| Type | Where | What you do |
|---|---|---|
| Find it | Views, scans, 3D heart | Select the named structure |
| Name it | Views, scans, 3D heart | Choose the outlined structure's name from four |
| What it does | Consoles | Choose the highlighted control's function |
| Do the job | Consoles | Select the control that fixes a described problem |
| Other machine | Consoles | Choose the same control on the other manufacturer's console |
| Echo plane | 3D heart | Name the echo view a cut through the heart shows |
| Blood supply | 3D heart | Name the coronary artery that supplies a highlighted wall |
| Place it | Scanning skills | Put the M-mode cursor, CW line or sample volume on the view |
| Fix the image | Scanning skills | Choose the control that fixes a described or drawn problem |
| Normal values | Scanning skills | Choose the guideline cut-off or grade |
| Abnormal finding | Scanning skills | Name what is wrong with a view, or say it is normal |
| What comes next | Scanning skills | Choose the next view in a standard study |

**Procedures:** a full GE exam from registration to End Exam, a GE shutdown, a
full Philips exam, and tracing the blood flow through the 3D heart. A wrong
press names what you pressed and keeps you on the step; the best run is kept.

</details>

## Credits and licences

| What | By | Licence |
|---|---|---|
| The app's code | Prajjwal Veer Basnet | [MIT](LICENSE) |
| Illustrated plates | Patrick J. Lynch and C. Carl Jaffe, MD (Yale) | [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| 3D heart meshes | [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/), © The Database Center for Life Science. Ventricular myocardium and ligamentum arteriosum derived for this app | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Real scans (optional, not bundled) | [CAMUS](https://www.creatis.insa-lyon.fr/Challenge/camus/), CREATIS, Université de Lyon | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| Echo views and console drawings | Original vector drawings made for this app | MIT, with the code |
| Typefaces | [Atkinson Hyperlegible Next and Mono](https://www.brailleinstitute.org/freefont/), Braille Institute | [SIL OFL 1.1](https://openfontlicense.org/) |
| Icons | [Lucide](https://lucide.dev/) | ISC |
| 3D rendering | [three.js](https://threejs.org/) | MIT |

Normal values and the exam order follow the American Society of
Echocardiography guidelines, cited where they are used: Lang et al. 2015
(chamber quantification), Rudski et al. 2010 (right heart), Nagueh et al. 2016
(diastolic function) and Mitchell et al. 2019 (the comprehensive examination).
Only the numbers and the order are used; no figures or text are reproduced.

The credit line under each illustration and under the 3D viewer is part of
its CC BY licence, so leave it in place. GE LOGIQ and Philips Affiniti are
trademarks of their owners. This app is not affiliated with or endorsed by
either company.

This app is a study aid, not a medical device or a substitute for clinical
training and supervision.

## License

The source code is released under the [MIT License](LICENSE). The third-party
artwork, model and scans keep their own licences, listed above.

---

<div align="center">

Made by Prajj, for Deepti ❤️<br />
<sub><code>Built with Claude Opus 5.5</code></sub>

</div>
