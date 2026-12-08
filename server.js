'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');

const { buildSeedState } = require('./data/seed');
const { computeTitleMetrics, filterAndSortTitles } = require('./lib/scoring');
const { renderPosterSvg } = require('./lib/posters');

const PUBLIC_DIR = path.join(__dirname, 'public');
const DEFAULT_DATA_FILE = path.join(__dirname, 'data', 'store.json');
const CAST_PHOTOS_FILE = path.join(__dirname, 'data', 'cast-photos.json');
const CAST_PHOTOS = fs.existsSync(CAST_PHOTOS_FILE)
  ? JSON.parse(fs.readFileSync(CAST_PHOTOS_FILE, 'utf8'))
  : {};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function parseCookies(cookieHeader) {
  const map = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) map[k] = decodeURIComponent(v);
  }
  return map;
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Request body too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function createInitialStore() {
  const seed = buildSeedState();
  return {
    titles: seed.titles,
    criticReviews: seed.criticReviews,
    audienceReviews: seed.audienceReviews,
    users: [
      {
        username: 'cinephile',
        displayName: 'Aarav Sharma',
        passwordHash: hashPassword('sahi123'),
        createdAt: '2024-11-01T09:00:00.000Z',
      },
    ],
    sessions: {},
  };
}

function createApp(options = {}) {
  const dataFile = options.dataFile || process.env.DATA_FILE || DEFAULT_DATA_FILE;

  function loadStore() {
    if (fs.existsSync(dataFile)) {
      try {
        return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
      } catch {
        // Fall through and re-seed if corrupted
      }
    }
    const fresh = createInitialStore();
    saveStore(fresh);
    return fresh;
  }

  function saveStore(data) {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    const tmp = `${dataFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, dataFile);
  }

  const store = loadStore();

  function getAuthUser(req) {
    const authHeader = req.headers.authorization || '';
    let token = '';
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else {
      const cookies = parseCookies(req.headers.cookie);
      token = cookies.sahinahi_session || '';
    }
    if (!token || !store.sessions[token]) return null;
    const username = store.sessions[token];
    const user = store.users.find((u) => u.username === username);
    if (!user) return null;
    return { username: user.username, displayName: user.displayName, token };
  }

  function enrichTitle(title) {
    const cReviews = store.criticReviews.filter((r) => r.titleSlug === title.slug);
    const aReviews = store.audienceReviews.filter((r) => r.titleSlug === title.slug);
    const jpgPath = path.join(PUBLIC_DIR, 'posters', `${title.slug}.jpg`);
    const posterUrl = fs.existsSync(jpgPath) ? `/posters/${title.slug}.jpg` : `/posters/${title.slug}.svg`;
    const directors = String(title.director || '').split(/[,&]/).map((s) => s.trim()).filter(Boolean);
    const castProfiles = [
      ...directors.map((name) => ({ name, role: title.type === 'ott' ? 'Creator' : 'Director', photoUrl: CAST_PHOTOS[name] || null })),
      ...(title.cast || []).map((name) => ({ name, role: 'Cast', photoUrl: CAST_PHOTOS[name] || null })),
    ];
    return {
      ...computeTitleMetrics(title, cReviews, aReviews),
      posterUrl,
      castProfiles,
    };
  }

  function getAllEnrichedTitles() {
    return store.titles.map(enrichTitle);
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const pathname = url.pathname;
      const method = req.method.toUpperCase();

      // Health endpoint
      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, {
          status: 'ok',
          app: 'SahiNahi',
          titleCount: store.titles.length,
          criticReviewCount: store.criticReviews.length,
          audienceReviewCount: store.audienceReviews.length,
        });
      }

      // Dynamic SVG poster endpoint
      if (method === 'GET' && pathname.startsWith('/posters/') && pathname.endsWith('.svg')) {
        const slug = decodeURIComponent(pathname.slice('/posters/'.length, -4));
        const title = store.titles.find((t) => t.slug === slug);
        if (!title) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Poster not found');
          return;
        }
        const svg = renderPosterSvg(title);
        res.writeHead(200, {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        });
        res.end(svg);
        return;
      }

      // List titles with search & filters
      if (method === 'GET' && pathname === '/api/titles') {
        const all = getAllEnrichedTitles();
        const filtered = filterAndSortTitles(all, {
          q: url.searchParams.get('q') || '',
          language: url.searchParams.get('language') || '',
          genre: url.searchParams.get('genre') || '',
          type: url.searchParams.get('type') || '',
          certified: url.searchParams.get('certified') || '',
          sort: url.searchParams.get('sort') || 'trending',
        });
        const languages = [...new Set(store.titles.map((t) => t.language))];
        const genres = [...new Set(store.titles.flatMap((t) => t.genres))].sort();
        return sendJson(res, 200, {
          titles: filtered,
          total: filtered.length,
          facets: { languages, genres },
        });
      }

      // Single title detail
      const titleMatch = pathname.match(/^\/api\/titles\/([^/]+)$/);
      if (method === 'GET' && titleMatch) {
        const slug = decodeURIComponent(titleMatch[1]);
        const title = store.titles.find((t) => t.slug === slug);
        if (!title) return sendJson(res, 404, { error: 'Title not found' });
        const enriched = enrichTitle(title);
        const criticReviews = store.criticReviews.filter((r) => r.titleSlug === slug);
        const audienceReviews = store.audienceReviews
          .filter((r) => r.titleSlug === slug)
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        return sendJson(res, 200, {
          title: enriched,
          criticReviews,
          audienceReviews,
        });
      }

      // Auth: Register
      if (method === 'POST' && pathname === '/api/auth/register') {
        const body = await readJsonBody(req);
        const username = String(body.username || '').trim().toLowerCase();
        const displayName = String(body.displayName || '').trim() || username;
        const password = String(body.password || '');

        if (!/^[a-z0-9_]{3,24}$/.test(username)) {
          return sendJson(res, 400, {
            error: 'Username must be 3–24 characters using letters, numbers, or underscores.',
          });
        }
        if (password.length < 4) {
          return sendJson(res, 400, { error: 'Password must be at least 4 characters.' });
        }
        if (displayName.length > 40) {
          return sendJson(res, 400, { error: 'Display name must be 40 characters or fewer.' });
        }
        if (store.users.some((u) => u.username === username)) {
          return sendJson(res, 409, { error: 'That username is already taken.' });
        }

        const user = {
          username,
          displayName,
          passwordHash: hashPassword(password),
          createdAt: new Date().toISOString(),
        };
        store.users.push(user);
        const token = crypto.randomBytes(24).toString('hex');
        store.sessions[token] = username;
        saveStore(store);

        return sendJson(
          res,
          201,
          {
            user: { username: user.username, displayName: user.displayName },
            token,
          },
          {
            'Set-Cookie': `sahinahi_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`,
          }
        );
      }

      // Auth: Login
      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req);
        const username = String(body.username || '').trim().toLowerCase();
        const password = String(body.password || '');
        const user = store.users.find((u) => u.username === username);
        if (!user || !verifyPassword(password, user.passwordHash)) {
          return sendJson(res, 401, { error: 'Invalid username or password.' });
        }
        const token = crypto.randomBytes(24).toString('hex');
        store.sessions[token] = user.username;
        saveStore(store);

        return sendJson(
          res,
          200,
          {
            user: { username: user.username, displayName: user.displayName },
            token,
          },
          {
            'Set-Cookie': `sahinahi_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`,
          }
        );
      }

      // Auth: Logout
      if (method === 'POST' && pathname === '/api/auth/logout') {
        const auth = getAuthUser(req);
        if (auth && auth.token) {
          delete store.sessions[auth.token];
          saveStore(store);
        }
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': 'sahinahi_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' }
        );
      }

      // Auth: Current user + user reviews
      if (method === 'GET' && pathname === '/api/auth/me') {
        const auth = getAuthUser(req);
        if (!auth) return sendJson(res, 200, { user: null, reviews: [] });
        const userReviews = store.audienceReviews
          .filter((r) => r.username === auth.username)
          .map((r) => {
            const t = store.titles.find((x) => x.slug === r.titleSlug);
            return { ...r, titleName: t ? t.title : r.titleSlug };
          })
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        return sendJson(res, 200, {
          user: { username: auth.username, displayName: auth.displayName },
          reviews: userReviews,
        });
      }

      // Post or update user review for a title
      const reviewPostMatch = pathname.match(/^\/api\/titles\/([^/]+)\/reviews$/);
      if (method === 'POST' && reviewPostMatch) {
        const auth = getAuthUser(req);
        if (!auth) {
          return sendJson(res, 401, { error: 'Please sign in to rate and review titles.' });
        }
        const slug = decodeURIComponent(reviewPostMatch[1]);
        const title = store.titles.find((t) => t.slug === slug);
        if (!title) return sendJson(res, 404, { error: 'Title not found.' });

        const body = await readJsonBody(req);
        const verdict = String(body.verdict || '').toLowerCase();
        const text = String(body.text || '').trim();
        if (verdict !== 'sahi' && verdict !== 'nahi') {
          return sendJson(res, 400, { error: 'Verdict must be either "sahi" or "nahi".' });
        }
        if (text.length > 500) {
          return sendJson(res, 400, { error: 'Review must be 500 characters or fewer.' });
        }

        const existingIdx = store.audienceReviews.findIndex(
          (r) => r.titleSlug === slug && r.username === auth.username
        );
        const now = new Date().toISOString();
        let savedReview;
        if (existingIdx >= 0) {
          savedReview = {
            ...store.audienceReviews[existingIdx],
            verdict,
            text: text || (verdict === 'sahi' ? 'Marked Sahi!' : 'Marked Nahi.'),
            updatedAt: now,
            createdAt: now,
          };
          store.audienceReviews[existingIdx] = savedReview;
        } else {
          savedReview = {
            id: `ar-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
            titleSlug: slug,
            username: auth.username,
            displayName: auth.displayName,
            verdict,
            text: text || (verdict === 'sahi' ? 'Marked Sahi!' : 'Marked Nahi.'),
            createdAt: now,
          };
          store.audienceReviews.push(savedReview);
        }
        saveStore(store);

        const updatedTitle = enrichTitle(title);
        const audienceReviews = store.audienceReviews
          .filter((r) => r.titleSlug === slug)
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        return sendJson(res, existingIdx >= 0 ? 200 : 201, {
          review: savedReview,
          title: updatedTitle,
          audienceReviews,
        });
      }

      // Delete own review
      const reviewDeleteMatch = pathname.match(/^\/api\/titles\/([^/]+)\/reviews\/([^/]+)$/);
      if (method === 'DELETE' && reviewDeleteMatch) {
        const auth = getAuthUser(req);
        if (!auth) return sendJson(res, 401, { error: 'Unauthorized.' });
        const slug = decodeURIComponent(reviewDeleteMatch[1]);
        const reviewId = decodeURIComponent(reviewDeleteMatch[2]);
        const title = store.titles.find((t) => t.slug === slug);
        if (!title) return sendJson(res, 404, { error: 'Title not found.' });

        const idx = store.audienceReviews.findIndex(
          (r) => r.id === reviewId && r.titleSlug === slug && r.username === auth.username
        );
        if (idx === -1) return sendJson(res, 404, { error: 'Review not found.' });

        store.audienceReviews.splice(idx, 1);
        saveStore(store);

        const updatedTitle = enrichTitle(title);
        const audienceReviews = store.audienceReviews
          .filter((r) => r.titleSlug === slug)
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        return sendJson(res, 200, {
          deleted: true,
          title: updatedTitle,
          audienceReviews,
        });
      }

      // Static file serving from public/
      if (method === 'GET' || method === 'HEAD') {
        const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const safePath = path.normalize(path.join(PUBLIC_DIR, relPath));
        if (safePath.startsWith(PUBLIC_DIR) && fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
          const ext = path.extname(safePath).toLowerCase();
          const headers = { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' };
          if (['.jpg', '.jpeg', '.png', '.webp', '.svg'].includes(ext)) {
            headers['Cache-Control'] = 'public, max-age=86400';
          }
          res.writeHead(200, headers);
          if (method === 'HEAD') return res.end();
          return fs.createReadStream(safePath).pipe(res);
        }
        // SPA fallback for client routes like /title/:slug or /browse
        if (!pathname.startsWith('/api/')) {
          const indexHtml = path.join(PUBLIC_DIR, 'index.html');
          if (fs.existsSync(indexHtml)) {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            if (method === 'HEAD') return res.end();
            return fs.createReadStream(indexHtml).pipe(res);
          }
        }
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      const code = err.statusCode || 500;
      sendJson(res, code, { error: err.message || 'Internal server error' });
    }
  });

  return { server, store };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  const { server } = createApp();
  server.listen(port, host, () => {
    console.log(`SahiNahi running at http://localhost:${port}`);
  });
}

module.exports = { createApp };
