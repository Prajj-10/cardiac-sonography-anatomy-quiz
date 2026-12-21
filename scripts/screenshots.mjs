#!/usr/bin/env node
// Takes the README screenshots: serves a built copy of the app, drives a
// headless Firefox through each screen over WebDriver BiDi, and writes WebP
// images (about a third the size of PNG).
// Needs only Node 22+ and Firefox on the path — no browser packages.
//
//   npm run build && npm run screenshots
//   node scripts/screenshots.mjs --dist dist --out docs/screenshots --only today,question
//   node scripts/screenshots.mjs --config my-shots.mjs     (a module exporting { shots })
//
// Every shot starts from the same believable progress — a week of practice,
// further along on the parasternal views than the subcostal ones — made
// from the app's own data, so the pages look lived in. Pass --demo off for
// an empty slate.
//
// Build from a clean checkout so nothing gitignored (the CAMUS scans) ends
// up in a published picture.

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const DIST = resolve(args.dist ?? 'dist');
const OUT = resolve(args.out ?? 'docs/screenshots');
const ONLY = args.only ? new Set(args.only.split(',')) : null;
const DEMO = args.demo !== 'off';

const VIEWPORTS = {
  desktop: { width: 1280, height: 800, dpr: 1.5 },
  phone: { width: 390, height: 844, dpr: 2 },
};

// Helpers every step can use: click(text) presses the first button or link
// whose text starts with `text`; waitFor(selector) waits for an element.
const PRELUDE = `
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const waitFor = async (sel, ms = 20000) => {
    const t = Date.now();
    while (!document.querySelector(sel)) {
      if (Date.now() - t > ms) throw new Error('timed out waiting for ' + sel);
      await sleep(100);
    }
    return document.querySelector(sel);
  };
  const click = async (text) => {
    const el = [...document.querySelectorAll('button, a, [role=button]')].find((b) => b.textContent.trim().startsWith(text));
    if (!el) throw new Error('nothing to click: ' + text);
    el.click();
    await sleep(250);
  };
`;

/** Answer "Name it" questions until one is answered wrongly, so the shot
 *  shows the wrong pick in red and the right one in green. */
const ANSWER_WRONGLY = `
  for (let i = 0; i < 12; i++) {
    const first = await waitFor('.choice');
    first.click();
    await sleep(300);
    if (!first.classList.contains('is-correct')) return;
    await click('Continue');
  }
`;

const SHOTS = [
  { name: 'today', path: '/' },
  { name: 'learn', path: '/learn/window/parasternal' },
  { name: 'study', path: '/learn/view/echo-plax', steps: `await click('Show all labels');` },
  {
    name: 'question',
    path: '/practice/view/echo-plax',
    steps: `await click('Find it'); await click('Start'); ${ANSWER_WRONGLY}`,
  },
  { name: 'heart3d', path: '/learn/3d', steps: `await waitFor('.heart3d-canvas.ready'); await sleep(800);` },
  { name: 'console', path: '/scanning/study/ge-logiq-console', steps: `await click('Show all labels');` },
  { name: 'progress', path: '/progress' },
  { name: 'phone-today', path: '/', viewport: 'phone', themes: ['dark'] },
  {
    name: 'phone-question',
    path: '/practice/view/echo-a4c',
    viewport: 'phone',
    themes: ['dark'],
    steps: `await click('Find it'); await click('Start'); ${ANSWER_WRONGLY}`,
  },
  {
    name: 'phone-heart3d',
    path: '/learn/3d',
    viewport: 'phone',
    themes: ['dark'],
    steps: `await waitFor('.heart3d-canvas.ready'); await sleep(800);`,
  },
];

// ------------------------------------------------------------ demo progress

/** A store, in the app's own localStorage format, that looks like a week of
 *  use. Loads the view data through Vite so the ids are always real. */
async function demoStore() {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  try {
    const data = await vite.ssrLoadModule('/src/data/index.ts');
    const heart = await vite.ssrLoadModule('/src/data/heart3dQuiz.ts');
    const now = Date.now();
    const day = 86400000;
    // A fixed pseudo-random sequence, so every run draws the same progress.
    let x = 7;
    const rand = () => ((x = (x * 16807) % 2147483647) / 2147483647);
    const stats = {};
    const fill = (diagramId, ids, share) => {
      for (const id of ids) {
        const r = rand();
        const lastSeen = now - Math.floor(rand() * 6 + 1) * day;
        if (r < share) stats[`${diagramId}/${id}`] = { seen: 3, correct: 3, streak: 2 + Math.floor(rand() * 2), lastSeen };
        else if (r < share + 0.08) stats[`${diagramId}/${id}`] = { seen: 2, correct: 1, streak: 0, lastSeen };
      }
    };
    const shares = { 'echo-parasternal': 0.7, 'echo-apical': 0.45, 'echo-subcostal': 0.15 };
    for (const w of data.echoWindows) for (const d of w.diagrams) fill(d.id, d.regions.map((r) => r.id), shares[w.id] ?? 0.3);
    for (const d of data.illustrated) fill(d.id, d.regions.map((r) => r.id), 0.35);
    fill(heart.HEART_DIAGRAM_ID, heart.ALL_HEART_UNIT_IDS, 0.25);
    const sessions = [
      ['PLAX', 11, 12, 6], ['Which view is this?', 9, 10, 5], ['A4C', 8, 12, 4],
      ['3D heart', 7, 10, 3], ['PSAX · aortic valve', 10, 12, 2], ['Mixed review', 9, 10, 1],
    ].map(([title, correct, total, ago]) => ({ title, correct, total, at: now - ago * day }));
    return {
      stats,
      history: [],
      workflows: {
        'ge-basic-exam': { runs: 3, bestMisses: 1, lastRun: now - 2 * day },
        'ge-shutdown': { runs: 2, bestMisses: 0, lastRun: now - 4 * day },
      },
      sessions,
      resume: { path: '/practice/view/echo-plax', title: 'PLAX', at: now - day },
    };
  } finally {
    await vite.close();
  }
}

// ------------------------------------------------------------ static server

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2', '.json': 'application/json',
};

async function serve(dir) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = join(dir, path);
    try {
      if (!(await stat(file)).isFile()) throw new Error();
    } catch {
      file = join(dir, 'index.html'); // single-page app: every route is index.html
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, origin: `http://127.0.0.1:${server.address().port}` };
}

// ------------------------------------------------------------ firefox

async function launchFirefox() {
  const profile = await mkdtemp(join(tmpdir(), 'shots-ff-'));
  const ff = spawn('firefox', ['--headless', '--no-remote', '--profile', profile, '--remote-debugging-port=0', 'about:blank'], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const url = await new Promise((ok, fail) => {
    const timer = setTimeout(() => fail(new Error('Firefox did not start (is it installed?)')), 30000);
    const look = (buf) => {
      const m = /WebDriver BiDi listening on (ws:\/\/\S+)/.exec(buf.toString());
      if (m) {
        clearTimeout(timer);
        ok(m[1]);
      }
    };
    ff.stdout.on('data', look);
    ff.stderr.on('data', look);
    ff.on('error', fail);
  });

  const ws = new WebSocket(`${url}/session`);
  await new Promise((ok, fail) => {
    ws.onopen = ok;
    ws.onerror = () => fail(new Error('could not connect to Firefox'));
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const { ok, fail } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.type === 'error') fail(new Error(`${msg.error}: ${msg.message}`));
      else ok(msg.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((ok, fail) => {
      const n = ++id;
      pending.set(n, { ok, fail });
      ws.send(JSON.stringify({ id: n, method, params }));
    });

  await send('session.new', { capabilities: {} });
  const tree = await send('browsingContext.getTree', {});
  const close = async () => {
    try {
      await send('session.end');
    } catch {
      // Already gone.
    }
    ws.close();
    ff.kill();
    await rm(profile, { recursive: true, force: true });
  };
  return { send, context: tree.contexts[0].context, close };
}

// ------------------------------------------------------------ shots

async function run() {
  let shots = SHOTS;
  if (args.config) shots = (await import(pathToFileURL(resolve(args.config)).href)).shots;
  if (ONLY) shots = shots.filter((s) => ONLY.has(s.name));

  await mkdir(OUT, { recursive: true });
  const demo = DEMO ? JSON.stringify(JSON.stringify(await demoStore())) : null;
  const { server, origin } = await serve(DIST);
  const ff = await launchFirefox();
  const evaluate = async (code) => {
    const r = await ff.send('script.evaluate', {
      expression: `(async () => { ${PRELUDE}\n${code} })()`,
      target: { context: ff.context },
      awaitPromise: true,
    });
    if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
    return r.result;
  };

  try {
    for (const shot of shots) {
      const vp = VIEWPORTS[shot.viewport ?? 'desktop'];
      await ff.send('browsingContext.setViewport', {
        context: ff.context,
        viewport: { width: vp.width, height: vp.height },
        devicePixelRatio: vp.dpr,
      });
      for (const theme of shot.themes ?? ['dark', 'light']) {
        // The theme is a saved setting: store it, then load the page fresh.
        await ff.send('browsingContext.navigate', { context: ff.context, url: origin + '/', wait: 'complete' });
        // Every shot starts from the same saved state: the theme, and the
        // demo progress (or nothing).
        await evaluate(`
          localStorage.clear();
          ${theme ? `localStorage.setItem('cardiac-anatomy-quiz.theme', '${theme}');` : ''}
          ${demo && shot.demo !== false ? `localStorage.setItem('cardiac-anatomy-quiz.v1', ${demo});` : ''}
        `);
        await ff.send('browsingContext.navigate', { context: ff.context, url: origin + shot.path, wait: 'complete' });
        await evaluate(`await document.fonts.ready; await sleep(400);`);
        if (shot.steps) await evaluate(shot.steps);
        // Settle every transition so nothing is caught halfway.
        await evaluate(`
          const s = document.createElement('style');
          s.textContent = '*,*::before,*::after{transition:none!important;animation-duration:0s!important;animation-delay:0s!important}';
          document.head.append(s);
          scrollTo(0, 0);
          await sleep(300);
        `);
        const { data } = await ff.send('browsingContext.captureScreenshot', {
          context: ff.context,
          origin: 'viewport',
          format: { type: 'image/webp', quality: 0.9 },
        });
        const file = join(OUT, `${shot.name}${theme && (shot.themes ?? ['dark', 'light']).length > 1 ? `-${theme}` : ''}.webp`);
        await writeFile(file, Buffer.from(data, 'base64'));
        console.log('wrote', file);
      }
    }
  } finally {
    await ff.close();
    server.close();
  }
}

run().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
