# Interface redesign

Apply on top of `bbd5fa4`. Copy the contents of
`anatomy-quiz-ui-redesign.zip` over the project root, then run:

```bash
npm install
```

That installs three new packages, pinned in `package.json`:
`@fontsource-variable/atkinson-hyperlegible-next` 5.3.0,
`@fontsource-variable/atkinson-hyperlegible-mono` 5.3.0 and `lucide-react` 1.88.0.

Then check it builds, and commit with `COMMIT_MESSAGE.txt`:

```bash
npm run build
```

```bash
git add -A && git commit -F COMMIT_MESSAGE.txt
```

No files are deleted.

## New files (19)

| File | What it is |
|---|---|
| src/router.ts | URL routes, links and Back |
| src/theme.ts | System / Scan room / Study theme setting, revealed from the switch used |
| src/icons.tsx | Custom window, anatomy and view-plane icons |
| src/content.ts | Windows, topics, plates, scans and consoles, how they link, and their identity colours |
| src/practice.ts | Session builders and the tests registry |
| src/components/Shell.tsx | Tab bar and rail with a gliding highlight, header, footer, page header, cards |
| src/components/session.tsx | Shared question-screen pieces and keyboard shortcuts |
| src/components/LabelAll.tsx | Label the view test |
| src/components/MatchPairs.tsx | Match abbreviations test |
| src/pages/Today.tsx | Today |
| src/pages/Learn.tsx | Learn, window, topic, plates and scans pages |
| src/pages/ViewPage.tsx | A single view with Echo / Illustration / Real scans tabs |
| src/pages/Practice.tsx | Practice, view setup and test setup |
| src/pages/Scanning.tsx | Consoles and procedures |
| src/pages/Progress.tsx | Progress, history and settings, with a press-and-hold reset |
| src/pages/shared.tsx | Mastery helpers and thumbnails |
| src/pages/NotFound.tsx | Page not found |
| src/motion.ts | Toggle squash, the theme reveal and the reduced-motion check |
| src/components/motion.tsx | Hold-to-confirm and progress buttons, skeletons |

## Changed files (20)

| File | Change |
|---|---|
| src/App.tsx | Rewritten as the route table; skeleton while the 3D heart loads |
| src/styles.css | Rewritten with the design tokens, including the identity colours and motion |
| src/components/Quiz.tsx | One question screen for every kind of question |
| src/components/HeartQuiz.tsx | 3D sessions on the shared screen; grey-out during feedback; Start practice shows the model loading |
| src/components/Heart3D.tsx | New answer colours, grey-out, option buttons, wording, loading skeleton and progress |
| src/components/Workflow.tsx | Procedures on the shared screen |
| src/components/Study.tsx | Structure list beside the image |
| src/components/DiagramView.tsx | Greys the artwork while an answer is shown; scan images fade in over a placeholder |
| src/quiz.ts | Pick questions, mixed sessions, question-type wording |
| src/storage.ts | Session history, resume, review schedule |
| src/data/heart3dQuiz.ts, src/data/heart3d.ts, src/data/workflows.ts | Wording |
| src/main.tsx | Loads the fonts and the toggle squash |
| index.html | Theme applied before first paint |
| public/favicon.svg | New heart icon |
| package.json, package-lock.json | Fonts and icons |
| README.md | Describes the new sections |
| .gitignore | Ignores the 3D model's build cache |

## Checked

- `tsc -b`, `npm run lint` and `npm run build` pass. Lint shows three
  fast-refresh warnings, which affect development only.
- In the browser, in both themes, at phone, tablet and wide widths:
  - Today, Learn, a view page, a topic page, Practice, view setup, Scanning,
    a procedure, Progress, and the footer.
  - A 2D session: wrong answer in red, grey-out, hints, keyboard shortcuts
    and Esc.
  - A 3D session: wrong answer in red, with the rest of the heart greyed out.
  - Which view is this?, Match abbreviations and Label the view.
  - Identity colours on Today, Learn, a window page, Practice and Progress,
    in both themes. Every identity colour is at least 5:1 on cards and 4:1 on
    its own tinted well.
  - Motion: the pill glides between tabs in the rail and the tab bar; the
    theme switch reveals the new theme with every switch kept in step; a
    short tap on reset explains, an early release drains, and a full hold
    resets; with the model download slowed, Start practice counts up as a
    progress bar and turns back into the button; all 80 scans fade in.
