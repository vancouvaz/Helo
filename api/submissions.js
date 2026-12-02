// Helo intake dashboard API - /api/submissions
//
// Private. All routes require the shared passcode, set as the
// Vercel env var DASHBOARD_PASSCODE. If that var is unset, every route
// fails closed (login: 503, everything else: 401). The passcode is never
// hardcoded here and never sent to the client.
//
// Routes:
//   POST /api/submissions  {action:'login', passcode}  -> sets an HttpOnly
//       session cookie on success (7 days, Secure, SameSite=Lax).
//   POST /api/submissions  {action:'logout'}           -> clears the cookie.
//   GET  /api/submissions                               -> list submissions
//       (cookie required), newest first, with all fields + status.
//   POST /api/submissions  {action:'mark', id, status} -> status 'new' or
//       'contacted', stored as intake-status/<file>.json in Blob.
// No external dependencies; reads/writes the private Vercel Blob store
// "helo-intake" with BLOB_READ_WRITE_TOKEN.
'use strict';

const crypto = require('crypto');

const BLOB_API = 'https://blob.vercel-storage.com';
const API_VERSION = '7';
const COOKIE_NAME = 'helo_dash';
const ID_RE = /^intake\/[A-Za-z0-9._-]+\.json$/;

function send(res, status, body, extraHeaders) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json' }, extraHeaders || {}));
  res.end(JSON.stringify(body));
}

function getPasscode() {
  const v = process.env.DASHBOARD_PASSCODE;
  return typeof v === 'string' && v.length > 0 ? v : null;
}

function safeEqual(a, b) {
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie || '';
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  });
  return out;
}

function isAuthed(req) {
  const passcode = getPasscode();
  if (!passcode) return false;
  const cookie = parseCookies(req)[COOKIE_NAME];
  return typeof cookie === 'string' && cookie.length > 0 && safeEqual(cookie, passcode);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 20 * 1024) {
        req.destroy();
        reject(new Error('body too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function blobHeaders(token) {
  return {
    Authorization: 'Bearer ' + token,
    'x-api-version': API_VERSION,
    'x-vercel-blob-access': 'private',
    'Content-Type': 'application/json',
  };
}

async function blobList(token, prefix) {
  const out = [];
  let cursor = null;
  do {
    let url = BLOB_API + '/?prefix=' + encodeURIComponent(prefix) + '&limit=100';
    if (cursor) url += '&cursor=' + encodeURIComponent(cursor);
    const res = await fetch(url, { headers: blobHeaders(token) });
    if (!res.ok) throw new Error('blob list failed: ' + res.status);
    const data = await res.json();
    (data.blobs || []).forEach((b) => out.push(b));
    cursor = data.hasMore ? data.cursor : null;
  } while (cursor);
  return out;
}

async function blobGet(token, url) {
  const res = await fetch(url, {
    headers: { Authorization: 'Bearer ' + token, 'x-api-version': API_VERSION },
  });
  if (!res.ok) return null;
  try {
    return await res.json();
  } catch (err) {
    return null;
  }
}

async function blobPut(token, pathname, obj, allowOverwrite) {
  const headers = blobHeaders(token);
  headers['x-add-random-suffix'] = '0';
  if (allowOverwrite) headers['x-allow-overwrite'] = '1';
  const res = await fetch(BLOB_API + '/' + pathname, {
    method: 'PUT',
    headers: headers,
    body: JSON.stringify(obj, null, 2),
  });
  return res.ok;
}

module.exports = async (req, res) => {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    send(res, 500, { ok: false, error: 'Dashboard unavailable.' });
    return;
  }

  if (req.method === 'POST') {
    let data;
    try {
      data = JSON.parse(await readBody(req));
    } catch (err) {
      send(res, 400, { ok: false, error: 'Bad request.' });
      return;
    }
    if (!data || typeof data !== 'object') {
      send(res, 400, { ok: false, error: 'Bad request.' });
      return;
    }

    if (data.action === 'login') {
      const passcode = getPasscode();
      if (!passcode) {
        send(res, 503, { ok: false, error: 'Dashboard not configured yet. Set the DASHBOARD_PASSCODE env var on the Vercel project, then redeploy.' });
        return;
      }
      if (typeof data.passcode !== 'string' || !safeEqual(data.passcode, passcode)) {
        send(res, 401, { ok: false, error: 'Wrong passcode.' });
        return;
      }
      const cookie = COOKIE_NAME + '=' + encodeURIComponent(passcode) +
        '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=' + (7 * 24 * 60 * 60);
      send(res, 200, { ok: true }, { 'Set-Cookie': cookie });
      return;
    }

    if (data.action === 'logout') {
      const cookie = COOKIE_NAME + '=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0';
      send(res, 200, { ok: true }, { 'Set-Cookie': cookie });
      return;
    }

    if (data.action === 'mark') {
      if (!isAuthed(req)) {
        send(res, 401, { ok: false, error: 'Not signed in.' });
        return;
      }
      const id = typeof data.id === 'string' ? data.id : '';
      const status = data.status;
      if (!ID_RE.test(id) || (status !== 'new' && status !== 'contacted')) {
        send(res, 400, { ok: false, error: 'Bad request.' });
        return;
      }
      const base = id.slice('intake/'.length);
      const ok = await blobPut(token, 'intake-status/' + base, {
        id: id,
        status: status,
        updated_at: new Date().toISOString(),
      }, true);
      if (!ok) {
        send(res, 500, { ok: false, error: 'Could not save. Please try again.' });
        return;
      }
      send(res, 200, { ok: true });
      return;
    }

    send(res, 400, { ok: false, error: 'Bad request.' });
    return;
  }

  if (req.method === 'GET') {
    if (!isAuthed(req)) {
      send(res, 401, { ok: false, error: 'Not signed in.' });
      return;
    }
    let blobs;
    try {
      blobs = await blobList(token, 'intake/');
    } catch (err) {
      send(res, 500, { ok: false, error: 'Could not load submissions.' });
      return;
    }
    const submissions = [];
    for (const b of blobs) {
      const rec = await blobGet(token, b.url);
      if (!rec || typeof rec !== 'object') continue;
      submissions.push({
        id: b.pathname,
        submitted_at: rec.submitted_at || b.uploadedAt || '',
        name: rec.name || '',
        company: rec.company || '',
        email: rec.email || '',
        phone: rec.phone || '',
        trade: rec.trade || '',
        team_size: rec.team_size || '',
        jobs: rec.jobs || '',
        status: 'new',
      });
    }
    // Merge saved statuses (best effort; a missing status file means "new").
    try {
      const statusBlobs = await blobList(token, 'intake-status/');
      const byId = {};
      for (const sb of statusBlobs) {
        const s = await blobGet(token, sb.url);
        if (s && typeof s.id === 'string' && (s.status === 'new' || s.status === 'contacted')) {
          byId[s.id] = s.status;
        }
      }
      submissions.forEach((s) => {
        if (byId[s.id]) s.status = byId[s.id];
      });
    } catch (err) {
      // Statuses are a nice-to-have; the submissions themselves still list.
    }
    submissions.sort((a, b) => String(b.submitted_at).localeCompare(String(a.submitted_at)));
    send(res, 200, { ok: true, submissions: submissions });
    return;
  }

  send(res, 405, { ok: false, error: 'Method not allowed.' });
};
