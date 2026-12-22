#!/usr/bin/env node
// Lists the problem reports people have sent from the app, newest first.
//
//   npm run reports                  open reports
//   npm run reports -- --all         every report, including resolved ones
//   npm run reports -- --done 3 7    mark reports 3 and 7 as resolved
//   npm run reports -- --reopen 3    mark report 3 as open again
//   npm run reports -- --limit 100   show more than the latest 50
//   npm run reports -- --local       the local database from `wrangler dev`
//
// Reports live in the D1 database "cardiac-anatomy-quiz-reports" in your
// Cloudflare account, created by the first deploy. The Cloudflare dashboard
// (Storage & Databases > D1) shows the same table.

import { spawnSync } from 'node:child_process';
import { REPORT_KINDS } from '../worker/report.ts';

const DB = 'REPORTS';
const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const idsAfter = (flag) => {
  const i = args.indexOf(flag);
  if (i < 0) return [];
  const ids = [];
  for (const a of args.slice(i + 1)) {
    if (a.startsWith('--')) break;
    if (!/^\d+$/.test(a)) fail(`"${a}" is not a report number.`);
    ids.push(Number(a));
  }
  if (!ids.length) fail(`Give at least one report number after ${flag}.`);
  return ids;
};

function fail(message) {
  console.error(message);
  process.exit(1);
}

function sql(command) {
  const where = has('--local') ? '--local' : '--remote';
  const run = spawnSync('npx', ['wrangler', 'd1', 'execute', DB, where, '--json', '--command', command], {
    encoding: 'utf8',
    stdio: ['inherit', 'pipe', 'pipe'],
  });
  if (run.status !== 0) {
    const text = `${run.stdout}\n${run.stderr}`;
    if (/no such table/i.test(text)) return [];
    if (/couldn't find a D1 DB|not found/i.test(text)) {
      fail('No reports database yet. It is created by the first `npm run deploy` after this change.');
    }
    fail(text.trim());
  }
  const out = JSON.parse(run.stdout);
  return out[0]?.results ?? [];
}

const done = has('--done') ? idsAfter('--done') : [];
const reopen = has('--reopen') ? idsAfter('--reopen') : [];
if (done.length) {
  sql(`UPDATE reports SET status = 'resolved' WHERE id IN (${done.join(',')})`);
  console.log(`Marked ${done.map((n) => `#${n}`).join(', ')} as resolved.`);
}
if (reopen.length) {
  sql(`UPDATE reports SET status = 'open' WHERE id IN (${reopen.join(',')})`);
  console.log(`Marked ${reopen.map((n) => `#${n}`).join(', ')} as open.`);
}
if (done.length || reopen.length) process.exit(0);

const limitArg = has('--limit') ? Number(args[args.indexOf('--limit') + 1]) : 50;
const limit = Number.isInteger(limitArg) && limitArg > 0 ? limitArg : 50;
const rows = sql(
  `SELECT * FROM reports ${has('--all') ? '' : "WHERE status = 'open'"} ORDER BY id DESC LIMIT ${limit}`,
);
const [{ open = 0 } = {}] = sql("SELECT COUNT(*) AS open FROM reports WHERE status = 'open'");

const tty = process.stdout.isTTY;
const bold = (s) => (tty ? `\x1b[1m${s}\x1b[0m` : s);
const dim = (s) => (tty ? `\x1b[2m${s}\x1b[0m` : s);

if (!rows.length) {
  console.log(has('--all') ? 'No reports yet.' : 'No open reports.');
  process.exit(0);
}

for (const r of rows) {
  const when = new Date(`${r.created_at.replace(' ', 'T')}Z`).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const status = r.status === 'open' ? '' : dim(`  [${r.status}]`);
  console.log(`${bold(`#${r.id}`)}  ${bold(REPORT_KINDS[r.kind] ?? r.kind)}${status}  ${dim(when)}`);
  console.log(`     ${r.area}`);
  if (r.question) console.log(`     Question: ${r.question}`);
  if (r.picked || r.answer) {
    console.log(`     ${[r.picked && `Their answer: ${r.picked}`, r.answer && `App's answer: ${r.answer}`].filter(Boolean).join(' · ')}`);
  }
  if (r.message) console.log(`     "${r.message.replace(/\s+/g, ' ')}"`);
  console.log(dim(`     ${[r.ref, r.path, r.browser, r.version && `build ${r.version}`].filter(Boolean).join(' · ')}`));
  console.log();
}
console.log(dim(`${open} open. Mark one resolved with: npm run reports -- --done <number>`));
