import { BODY_MAX, INSERT_REPORT, REPORTS_TABLE, checkReport, insertValues } from './report';

/** The site is static files. This Worker only answers /api/* (see
 *  run_worker_first in wrangler.jsonc); every other request goes straight to
 *  the files without starting it. */

interface Env {
  ASSETS: Fetcher;
  /** Problem reports. Created automatically on the first deploy. */
  REPORTS: D1Database;
  /** At most 10 reports a minute from one address. */
  REPORT_LIMIT?: RateLimit;
}

const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });

let tableReady = false;

async function report(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405, { allow: 'POST' });

  // Only the app itself may send reports, not other sites' pages.
  const origin = request.headers.get('origin');
  if (origin !== new URL(request.url).origin) return json({ error: 'Wrong origin.' }, 403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return json({ error: 'Send JSON.' }, 415);
  }

  if (env.REPORT_LIMIT) {
    // The address is used as the key only; it is never stored.
    const key = request.headers.get('cf-connecting-ip') ?? 'unknown';
    const { success } = await env.REPORT_LIMIT.limit({ key });
    if (!success) return json({ error: 'Too many reports. Try again in a minute.' }, 429);
  }

  const text = await request.text();
  if (text.length > BODY_MAX) return json({ error: 'Report too long.' }, 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: 'Not valid JSON.' }, 400);
  }
  const checked = checkReport(body);
  if (!checked.ok) return json({ error: checked.error }, 400);

  try {
    if (!tableReady) {
      await env.REPORTS.prepare(REPORTS_TABLE).run();
      tableReady = true;
    }
    const result = await env.REPORTS.prepare(INSERT_REPORT)
      .bind(...insertValues(checked.report))
      .run();
    return json({ ok: true, id: result.meta.last_row_id }, 201);
  } catch (e) {
    console.error('report insert failed', e);
    return json({ error: 'Could not save the report.' }, 503);
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/report') return report(request, env);
    if (pathname.startsWith('/api/')) return json({ error: 'Not found.' }, 404);
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
