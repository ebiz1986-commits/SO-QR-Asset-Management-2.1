/**
 * SO QR Asset Management — Cloud Sync Worker
 * ------------------------------------------------------------------
 * A tiny serverless proxy that stores the shared {users, sites, theme}
 * state for the app. Deploy this to Cloudflare Workers.
 *
 * It needs:
 *   - a KV namespace binding named  SO_KV
 *   - a secret named                APP_PASSWORD   (your chosen password)
 *
 * The app sends the password in the "X-App-Password" header on every
 * request. Both read (GET) and write (POST) require it, so only your
 * people can see or change the users/sites list. No GitHub token is
 * involved — the data lives in Cloudflare KV, not in your public repo.
 *
 * See CLOUD-SYNC-SETUP.md for click-by-click deploy steps.
 */

const KV_KEY = 'so-config';
const EMPTY = { users: [], sites: [], theme: 'luxury' };

export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-App-Password',
      'Access-Control-Max-Age': '86400',
    };
    const json = (obj, status) =>
      new Response(JSON.stringify(obj), {
        status: status || 200,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    // Guard: the password secret must be configured on the Worker
    if (!env.APP_PASSWORD) {
      return json({ error: 'Worker is missing the APP_PASSWORD secret.' }, 500);
    }

    // Require the shared app password on every request
    const provided = request.headers.get('X-App-Password') || '';
    if (provided !== env.APP_PASSWORD) {
      return json({ error: 'Unauthorized: wrong or missing app password.' }, 401);
    }

    // Read
    if (request.method === 'GET') {
      const stored = await env.SO_KV.get(KV_KEY);
      // Signal "nothing stored yet" with 404 so the app keeps its local data
      // on first use instead of overwriting it with an empty list.
      if (stored === null) {
        return json({ error: 'No data stored yet.', empty: true }, 404);
      }
      return new Response(stored, {
        status: 200,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    // Write
    if (request.method === 'POST' || request.method === 'PUT') {
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: 'Invalid JSON body.' }, 400);
      }
      const clean = {
        users: Array.isArray(body.users) ? body.users : [],
        sites: Array.isArray(body.sites) ? body.sites : [],
        theme: typeof body.theme === 'string' ? body.theme : 'luxury',
      };
      await env.SO_KV.put(KV_KEY, JSON.stringify(clean));
      return json({ status: 'success', config: clean }, 200);
    }

    return json({ error: 'Method not allowed.' }, 405);
  },
};
