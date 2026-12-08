'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { createApp } = require('../server');
const { CERTIFIED_SAHI_MIN_SCORE, CERTIFIED_SAHI_MIN_CRITICS } = require('../lib/scoring');

let server;
let baseUrl;
let tmpDir;

test.before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sahinahi-test-'));
  const dataFile = path.join(tmpDir, 'store.json');
  const app = createApp({ dataFile });
  server = app.server;
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function api(route, options = {}) {
  const res = await fetch(`${baseUrl}${route}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, text, json };
}

test('health endpoint and seeded dataset cover ~20 real Indian titles across all 7 languages + OTT', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.status, 'ok');
  assert.equal(health.json.titleCount, 22);

  const list = await api('/api/titles');
  assert.equal(list.status, 200);
  assert.equal(list.json.total, 22);

  const languages = new Set(list.json.titles.map((t) => t.language));
  for (const required of ['Hindi', 'Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Bengali', 'Marathi']) {
    assert.ok(languages.has(required), `Missing required language: ${required}`);
  }

  const movies = list.json.titles.filter((t) => t.type === 'movie');
  const ott = list.json.titles.filter((t) => t.type === 'ott');
  assert.ok(movies.length >= 15, 'Expected at least 15 movies');
  assert.ok(ott.length >= 4, 'Expected at least 4 OTT shows');

  // Verify every title has required detail fields
  for (const t of list.json.titles) {
    assert.ok(t.title && t.slug && t.posterUrl && t.language && t.releaseDate && t.director);
    assert.ok(Array.isArray(t.cast) && t.cast.length >= 3);
    assert.ok(typeof t.criticScore === 'number' && t.criticScore >= 0 && t.criticScore <= 100);
    assert.ok(typeof t.audienceScore === 'number' && t.audienceScore >= 0 && t.audienceScore <= 100);
  }
});

test('Certified Sahi badge strictly applies ONLY to qualifying titles (>=75% critic Sahi & >=6 critic reviews)', async () => {
  const { json } = await api('/api/titles');
  const bySlug = Object.fromEntries(json.titles.map((t) => [t.slug, t]));

  for (const t of json.titles) {
    const expected = t.criticScore >= CERTIFIED_SAHI_MIN_SCORE && t.criticReviewCount >= CERTIFIED_SAHI_MIN_CRITICS;
    assert.equal(
      t.certifiedSahi,
      expected,
      `Certified Sahi mismatch for ${t.slug}: score=${t.criticScore}, critics=${t.criticReviewCount}`
    );
  }

  // Explicit boundary checks
  assert.equal(bySlug['stree-2'].criticScore, 75);
  assert.equal(bySlug['stree-2'].criticReviewCount, 8);
  assert.equal(bySlug['stree-2'].certifiedSahi, true, 'Exact 75% with 8 critics should be Certified Sahi');

  assert.equal(bySlug['kalki-2898-ad'].criticScore, 71);
  assert.equal(bySlug['kalki-2898-ad'].criticVerdict, 'sahi');
  assert.equal(bySlug['kalki-2898-ad'].certifiedSahi, false, '71% critic score must NOT be Certified Sahi');

  assert.equal(bySlug['kerala-crime-files'].criticScore, 80);
  assert.equal(bySlug['kerala-crime-files'].criticReviewCount, 5);
  assert.equal(bySlug['kerala-crime-files'].certifiedSahi, false, '80% with only 5 critic reviews must NOT be Certified Sahi');

  assert.equal(bySlug['adipurush'].criticVerdict, 'nahi');
  assert.equal(bySlug['adipurush'].certifiedSahi, false);

  assert.equal(bySlug['indian-2'].criticVerdict, 'nahi');
  assert.equal(bySlug['indian-2'].certifiedSahi, false);
});

test('search and filters work across language, genre, type, certified, and text query', async () => {
  const mal = await api('/api/titles?language=Malayalam');
  assert.equal(mal.status, 200);
  assert.equal(mal.json.total, 3);
  assert.ok(mal.json.titles.every((t) => t.language === 'Malayalam'));

  const thriller = await api('/api/titles?genre=Thriller');
  assert.ok(thriller.json.total >= 6);
  assert.ok(thriller.json.titles.every((t) => t.genres.includes('Thriller')));

  const combo = await api('/api/titles?language=Tamil&genre=Thriller&type=ott');
  assert.equal(combo.json.total, 1);
  assert.equal(combo.json.titles[0].slug, 'suzhal-the-vortex');

  const actorSearch = await api('/api/titles?q=Fahadh');
  assert.ok(actorSearch.json.titles.some((t) => t.slug === 'aavesham'));
  assert.ok(actorSearch.json.titles.some((t) => t.slug === 'vikram'));

  const certifiedOnly = await api('/api/titles?certified=true');
  assert.equal(certifiedOnly.json.total, 17);
  assert.ok(certifiedOnly.json.titles.every((t) => t.certifiedSahi === true));
});

test('user account signup, login, rating Sahi/Nahi updates audience score, edit, and delete work end-to-end', async () => {
  // Unauthenticated review blocked
  const unauth = await api('/api/titles/kalki-2898-ad/reviews', {
    method: 'POST',
    body: JSON.stringify({ verdict: 'nahi', text: 'Should fail' }),
  });
  assert.equal(unauth.status, 401);

  // Register new user
  const reg = await api('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username: 'priya_test', displayName: 'Priya Menon', password: 'password123' }),
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.json.user.username, 'priya_test');
  const token = reg.json.token;
  assert.ok(token);

  // Duplicate username rejected
  const dup = await api('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username: 'priya_test', displayName: 'Dup', password: 'password123' }),
  });
  assert.equal(dup.status, 409);

  // Inspect Kalki before rating: 4/5 = 80%
  const before = await api('/api/titles/kalki-2898-ad');
  assert.equal(before.status, 200);
  assert.equal(before.json.title.audienceReviewCount, 5);
  assert.equal(before.json.title.audienceScore, 80);

  // Post a NAHI review -> 4/6 = 67%
  const postNahi = await api('/api/titles/kalki-2898-ad/reviews', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ verdict: 'nahi', text: 'Stunning visuals but pacing dragged in Act 1.' }),
  });
  assert.equal(postNahi.status, 201);
  assert.equal(postNahi.json.title.audienceReviewCount, 6);
  assert.equal(postNahi.json.title.audienceScore, 67);
  const reviewId = postNahi.json.review.id;

  // Update same user's review to SAHI -> 5/6 = 83% (count stays 6)
  const updateSahi = await api('/api/titles/kalki-2898-ad/reviews', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ verdict: 'sahi', text: 'Changed my mind on rewatch—climax is epic!' }),
  });
  assert.equal(updateSahi.status, 200);
  assert.equal(updateSahi.json.title.audienceReviewCount, 6);
  assert.equal(updateSahi.json.title.audienceScore, 83);

  // Verify /api/auth/me includes user's review
  const me = await api('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(me.status, 200);
  assert.equal(me.json.user.username, 'priya_test');
  assert.equal(me.json.reviews.length, 1);
  assert.equal(me.json.reviews[0].titleSlug, 'kalki-2898-ad');

  // Delete review -> reverts to 4/5 = 80%
  const del = await api(`/api/titles/kalki-2898-ad/reviews/${reviewId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(del.status, 200);
  assert.equal(del.json.title.audienceReviewCount, 5);
  assert.equal(del.json.title.audienceScore, 80);

  // Seeded demo login works
  const demoLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'cinephile', password: 'sahi123' }),
  });
  assert.equal(demoLogin.status, 200);
  assert.equal(demoLogin.json.user.username, 'cinephile');
});

test('frontend HTML, responsive CSS, JS, and lightweight SVG posters serve cleanly', async () => {
  const html = await api('/');
  assert.equal(html.status, 200);
  assert.match(html.text, /<meta name="viewport"/);
  assert.match(html.text, /SahiNahi/);

  const css = await api('/styles.css');
  assert.equal(css.status, 200);
  assert.match(css.text, /@media \(max-width: 900px\)/);
  assert.match(css.text, /@media \(max-width: 680px\)/);
  assert.match(css.text, /@media \(max-width: 420px\)/);

  const js = await api('/app.js');
  assert.equal(js.status, 200);
  assert.match(js.text, /renderTitleDetail/);

  // Every seeded title has a valid real poster image (JPEG or SVG) and castProfiles + consensus
  const list = await api('/api/titles');
  for (const t of list.json.titles) {
    const poster = await api(t.posterUrl);
    assert.equal(poster.status, 200, `Poster failed for ${t.slug}`);
    assert.match(poster.headers.get('content-type') || '', /image\/(jpeg|svg\+xml)/);
    assert.ok(Array.isArray(t.castProfiles) && t.castProfiles.length >= 2, `Missing castProfiles for ${t.slug}`);
    assert.ok(t.consensus && t.consensus.length > 20, `Missing consensus for ${t.slug}`);
  }
});
