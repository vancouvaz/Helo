// Helo early-access intake — POST /api/intake
//
// Stores one JSON file per submission in the private Vercel Blob store
// "helo-intake" using BLOB_READ_WRITE_TOKEN. No external dependencies.
// Accepts POST JSON only, validates server-side, never logs secrets.
'use strict';

const crypto = require('crypto');

const BLOB_API = 'https://blob.vercel-storage.com';
const API_VERSION = '7';

const ALLOWED_ORIGINS = [
  'https://helo-vancouvazs-projects.vercel.app',
  'https://helo-wine.vercel.app',
];
const TRADES = ['Electrical', 'HVAC', 'Plumbing', 'Multiple trades'];
const TEAM_SIZES = ['1-5', '6-20', '21-50', '50+'];
const MAX_BODY_BYTES = 20 * 1024;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function corsHeaders(req) {
  const origin = req.headers.origin || '';
  const headers = { Vary: 'Origin' };
  if (ALLOWED_ORIGINS.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}

function send(res, status, headers, body) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json' }, headers));
  res.end(JSON.stringify(body));
}

function clean(value, max) {
  if (typeof value !== 'string') return '';
  const s = value.trim();
  return s.length > max ? '' : s;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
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

module.exports = async (req, res) => {
  const headers = corsHeaders(req);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, headers);
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    send(res, 405, headers, { ok: false, error: 'Method not allowed.' });
    return;
  }

  const contentType = String(req.headers['content-type'] || '');
  if (!contentType.includes('application/json')) {
    send(res, 400, headers, { ok: false, error: 'Expected JSON.' });
    return;
  }

  let data;
  try {
    data = JSON.parse(await readBody(req));
  } catch (err) {
    send(res, 400, headers, { ok: false, error: 'Could not read the form. Please try again.' });
    return;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    send(res, 400, headers, { ok: false, error: 'Could not read the form. Please try again.' });
    return;
  }

  // Honeypot: bots fill the hidden "website" field; accept silently, store nothing.
  if (typeof data.website === 'string' && data.website.trim() !== '') {
    send(res, 200, headers, { ok: true });
    return;
  }

  const name = clean(data.name, 100);
  const company = clean(data.company, 150);
  const email = clean(data.email, 254);
  const phone = clean(data.phone, 30);
  const trade = clean(data.trade, 30);
  const teamSize = clean(data.team_size, 10);
  const jobs = typeof data.jobs === 'string' ? data.jobs.trim() : '';

  if (!name) {
    send(res, 400, headers, { ok: false, error: 'Please enter your name.' });
    return;
  }
  if (!company) {
    send(res, 400, headers, { ok: false, error: 'Please enter your company.' });
    return;
  }
  if (!email || !EMAIL_RE.test(email)) {
    send(res, 400, headers, { ok: false, error: 'Please enter a valid work email.' });
    return;
  }
  if (!TRADES.includes(trade)) {
    send(res, 400, headers, { ok: false, error: 'Please choose a trade.' });
    return;
  }
  if (teamSize && !TEAM_SIZES.includes(teamSize)) {
    send(res, 400, headers, { ok: false, error: 'Please choose a team size.' });
    return;
  }
  if (!jobs || jobs.length > 2000) {
    send(res, 400, headers, { ok: false, error: 'Please tell us which jobs you would want help with most.' });
    return;
  }

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    send(res, 500, headers, { ok: false, error: 'Intake is unavailable right now. Please email Troy instead.' });
    return;
  }

  const submittedAt = new Date().toISOString();
  const stamp = submittedAt.replace(/[:.]/g, '-');
  const rand = crypto.randomBytes(8).toString('hex');
  const pathname = 'intake/' + stamp + '-' + rand + '.json';

  const record = {
    submitted_at: submittedAt,
    name: name,
    company: company,
    email: email,
    phone: phone,
    trade: trade,
    team_size: teamSize,
    jobs: jobs,
    source: 'helo-website',
  };

  let putRes;
  try {
    putRes = await fetch(BLOB_API + '/' + pathname, {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer ' + token,
        'x-api-version': API_VERSION,
        'x-vercel-blob-access': 'private',
        'x-add-random-suffix': '0',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(record, null, 2),
    });
  } catch (err) {
    send(res, 500, headers, { ok: false, error: 'Something went wrong. Please try again.' });
    return;
  }
  if (!putRes.ok) {
    send(res, 500, headers, { ok: false, error: 'Something went wrong. Please try again.' });
    return;
  }

  send(res, 201, headers, { ok: true });
};
