(function () {
  'use strict';

  const CERTIFIED_MIN_SCORE = 75;
  const CERTIFIED_MIN_CRITICS = 6;
  const SAHI_THRESHOLD = 60;

  const state = {
    mode: 'api', // switches to 'static' only if backend /api is unavailable
    user: null,
    userReviews: [],
    titles: [],
    facets: { languages: [], genres: [] },
    filters: {
      q: '',
      language: 'All',
      genre: 'All',
      type: 'All',
      certified: false,
      sort: 'trending',
    },
    selectedVerdict: 'sahi',
    authTab: 'login',
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(dateStr) {
    if (!dateStr) return 'TBA';
    const d = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00Z` : dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  // ---- Static-host localStorage fallback engine ----
  const LOCAL_KEY = 'sahinahi_static_store_v1';

  function loadLocalStore() {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch {
        // re-init below
      }
    }
    const seed = window.SAHINAHI_SEED || { titles: [], criticReviews: [], audienceReviews: [] };
    const init = {
      titles: seed.titles,
      criticReviews: seed.criticReviews,
      audienceReviews: seed.audienceReviews,
      users: [{ username: 'cinephile', displayName: 'Aarav Sharma', password: 'sahi123' }],
      currentUser: null,
    };
    localStorage.setItem(LOCAL_KEY, JSON.stringify(init));
    return init;
  }

  function saveLocalStore(data) {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
  }

  function computeLocalMetrics(title, criticReviews, audienceReviews) {
    const c = criticReviews.filter((r) => r.titleSlug === title.slug);
    const a = audienceReviews.filter((r) => r.titleSlug === title.slug);
    const criticSahiCount = c.filter((r) => r.verdict === 'sahi').length;
    const audienceSahiCount = a.filter((r) => r.verdict === 'sahi').length;
    const criticScore = c.length ? Math.round((criticSahiCount / c.length) * 100) : null;
    const audienceScore = a.length ? Math.round((audienceSahiCount / a.length) * 100) : null;
    return {
      ...title,
      posterUrl: `/posters/${title.slug}.svg`,
      criticScore,
      criticReviewCount: c.length,
      criticSahiCount,
      criticVerdict: criticScore === null ? 'unrated' : criticScore >= SAHI_THRESHOLD ? 'sahi' : 'nahi',
      audienceScore,
      audienceReviewCount: a.length,
      audienceSahiCount,
      audienceVerdict: audienceScore === null ? 'unrated' : audienceScore >= SAHI_THRESHOLD ? 'sahi' : 'nahi',
      certifiedSahi: typeof criticScore === 'number' && criticScore >= CERTIFIED_MIN_SCORE && c.length >= CERTIFIED_MIN_CRITICS,
    };
  }

  // ---- Unified API client ----
  async function apiRequest(path, options = {}) {
    if (state.mode === 'static') {
      return localApiRequest(path, options);
    }
    try {
      const res = await fetch(path, {
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options,
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        state.mode = 'static';
        return localApiRequest(path, options);
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.error || `Request failed (${res.status})`);
        err.status = res.status;
        throw err;
      }
      return data;
    } catch (err) {
      if (err.status) throw err;
      // Network failure / static deployment fallback
      state.mode = 'static';
      return localApiRequest(path, options);
    }
  }

  function localApiRequest(path, options = {}) {
    const store = loadLocalStore();
    const method = (options.method || 'GET').toUpperCase();
    const body = options.body ? JSON.parse(options.body) : {};
    const [pathname, queryStr] = path.split('?');
    const params = new URLSearchParams(queryStr || '');

    if (method === 'GET' && pathname === '/api/titles') {
      const enriched = store.titles.map((t) => computeLocalMetrics(t, store.criticReviews, store.audienceReviews));
      const q = (params.get('q') || '').trim().toLowerCase();
      const lang = (params.get('language') || '').toLowerCase();
      const genre = (params.get('genre') || '').toLowerCase();
      const type = (params.get('type') || '').toLowerCase();
      const cert = params.get('certified') === 'true';
      const sort = params.get('sort') || 'trending';
      let list = enriched.filter((t) => {
        if (lang && lang !== 'all' && t.language.toLowerCase() !== lang) return false;
        if (type && type !== 'all' && t.type.toLowerCase() !== type) return false;
        if (genre && genre !== 'all' && !t.genres.some((g) => g.toLowerCase() === genre)) return false;
        if (cert && !t.certifiedSahi) return false;
        if (q) {
          const hay = [t.title, t.language, t.director, t.platform, t.synopsis, ...t.cast, ...t.genres].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      if (sort === 'critic') list.sort((a, b) => (b.criticScore ?? -1) - (a.criticScore ?? -1));
      else if (sort === 'audience') list.sort((a, b) => (b.audienceScore ?? -1) - (a.audienceScore ?? -1));
      else if (sort === 'newest') list.sort((a, b) => String(b.releaseDate).localeCompare(String(a.releaseDate)));
      else list.sort((a, b) => (b.trendingRank ? 1 : 0) - (a.trendingRank ? 1 : 0) || (a.trendingRank || 999) - (b.trendingRank || 999));

      return {
        titles: list,
        total: list.length,
        facets: {
          languages: [...new Set(store.titles.map((t) => t.language))],
          genres: [...new Set(store.titles.flatMap((t) => t.genres))].sort(),
        },
      };
    }

    const detailMatch = pathname.match(/^\/api\/titles\/([^/]+)$/);
    if (method === 'GET' && detailMatch) {
      const slug = decodeURIComponent(detailMatch[1]);
      const title = store.titles.find((t) => t.slug === slug);
      if (!title) throw Object.assign(new Error('Title not found'), { status: 404 });
      return {
        title: computeLocalMetrics(title, store.criticReviews, store.audienceReviews),
        criticReviews: store.criticReviews.filter((r) => r.titleSlug === slug),
        audienceReviews: store.audienceReviews
          .filter((r) => r.titleSlug === slug)
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
      };
    }

    if (method === 'GET' && pathname === '/api/auth/me') {
      if (!store.currentUser) return { user: null, reviews: [] };
      const u = store.users.find((x) => x.username === store.currentUser);
      if (!u) return { user: null, reviews: [] };
      const reviews = store.audienceReviews
        .filter((r) => r.username === u.username)
        .map((r) => ({ ...r, titleName: (store.titles.find((t) => t.slug === r.titleSlug) || {}).title || r.titleSlug }));
      return { user: { username: u.username, displayName: u.displayName }, reviews };
    }

    if (method === 'POST' && pathname === '/api/auth/login') {
      const u = store.users.find((x) => x.username === String(body.username || '').toLowerCase() && x.password === body.password);
      if (!u) throw Object.assign(new Error('Invalid username or password.'), { status: 401 });
      store.currentUser = u.username;
      saveLocalStore(store);
      return { user: { username: u.username, displayName: u.displayName } };
    }

    if (method === 'POST' && pathname === '/api/auth/register') {
      const username = String(body.username || '').trim().toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(username)) throw Object.assign(new Error('Invalid username format.'), { status: 400 });
      if (store.users.some((x) => x.username === username)) throw Object.assign(new Error('Username already taken.'), { status: 409 });
      const user = { username, displayName: String(body.displayName || '').trim() || username, password: String(body.password || '') };
      store.users.push(user);
      store.currentUser = user.username;
      saveLocalStore(store);
      return { user: { username: user.username, displayName: user.displayName } };
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      store.currentUser = null;
      saveLocalStore(store);
      return { ok: true };
    }

    const postReviewMatch = pathname.match(/^\/api\/titles\/([^/]+)\/reviews$/);
    if (method === 'POST' && postReviewMatch) {
      if (!store.currentUser) throw Object.assign(new Error('Please sign in first.'), { status: 401 });
      const u = store.users.find((x) => x.username === store.currentUser);
      const slug = decodeURIComponent(postReviewMatch[1]);
      const title = store.titles.find((t) => t.slug === slug);
      const now = new Date().toISOString();
      const idx = store.audienceReviews.findIndex((r) => r.titleSlug === slug && r.username === u.username);
      const item = {
        id: idx >= 0 ? store.audienceReviews[idx].id : `ar-local-${Date.now()}`,
        titleSlug: slug,
        username: u.username,
        displayName: u.displayName,
        verdict: body.verdict,
        text: String(body.text || '').trim() || (body.verdict === 'sahi' ? 'Marked Sahi!' : 'Marked Nahi.'),
        createdAt: now,
      };
      if (idx >= 0) store.audienceReviews[idx] = item;
      else store.audienceReviews.push(item);
      saveLocalStore(store);
      return {
        review: item,
        title: computeLocalMetrics(title, store.criticReviews, store.audienceReviews),
        audienceReviews: store.audienceReviews.filter((r) => r.titleSlug === slug).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
      };
    }

    const delReviewMatch = pathname.match(/^\/api\/titles\/([^/]+)\/reviews\/([^/]+)$/);
    if (method === 'DELETE' && delReviewMatch) {
      const slug = decodeURIComponent(delReviewMatch[1]);
      const id = decodeURIComponent(delReviewMatch[2]);
      const title = store.titles.find((t) => t.slug === slug);
      store.audienceReviews = store.audienceReviews.filter((r) => !(r.id === id && r.username === store.currentUser));
      saveLocalStore(store);
      return {
        deleted: true,
        title: computeLocalMetrics(title, store.criticReviews, store.audienceReviews),
        audienceReviews: store.audienceReviews.filter((r) => r.titleSlug === slug).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
      };
    }

    throw Object.assign(new Error('Endpoint not found'), { status: 404 });
  }

  // ---- UI Rendering Helpers ----
  function renderCard(t) {
    const cIcon = t.criticVerdict === 'sahi' ? '✓' : '✕';
    const aIcon = t.audienceVerdict === 'sahi' ? '✓' : '✕';
    return `
      <a href="#/title/${encodeURIComponent(t.slug)}" class="title-card" data-slug="${esc(t.slug)}">
        <div class="poster-wrap">
          ${t.certifiedSahi ? '<span class="pill pill-certified poster-badge-top">★ Certified Sahi</span>' : ''}
          <img src="${esc(t.posterUrl)}" alt="${esc(t.title)} poster" loading="lazy" />
        </div>
        <div class="card-body">
          <div class="card-scores">
            <span class="score-mini ${esc(t.criticVerdict)}" title="Critic Sahi%">
              <span>${cIcon} ${t.criticScore ?? '—'}%</span>
              <span class="score-mini-label">Critic</span>
            </span>
            <span class="score-mini ${esc(t.audienceVerdict)}" title="Audience Sahi%">
              <span>${aIcon} ${t.audienceScore ?? '—'}%</span>
              <span class="score-mini-label">Fan</span>
            </span>
          </div>
          <h3 class="card-title">${esc(t.title)}</h3>
          <div class="card-meta">${esc(t.language)} · ${t.type === 'ott' ? 'OTT' : 'Movie'} · ${esc(String(t.releaseDate).slice(0, 4))}</div>
        </div>
      </a>
    `;
  }

  function renderAuthControls() {
    const el = document.getElementById('auth-controls');
    if (state.user) {
      el.innerHTML = `
        <button type="button" class="btn btn-outline btn-sm" id="open-profile-btn">@${esc(state.user.username)}</button>
        <button type="button" class="btn btn-primary btn-sm" id="logout-btn">Sign Out</button>
      `;
      document.getElementById('open-profile-btn').addEventListener('click', openProfileModal);
      document.getElementById('logout-btn').addEventListener('click', handleLogout);
    } else {
      el.innerHTML = `
        <button type="button" class="btn btn-outline btn-sm" id="open-login-btn">Sign In</button>
        <button type="button" class="btn btn-primary btn-sm" id="open-register-btn">Join</button>
      `;
      document.getElementById('open-login-btn').addEventListener('click', () => openAuthModal('login'));
      document.getElementById('open-register-btn').addEventListener('click', () => openAuthModal('register'));
    }
  }

  function updateActiveNav(route) {
    document.querySelectorAll('.header-nav a').forEach((a) => {
      a.classList.toggle('active', a.dataset.nav === route);
    });
  }

  // ---- Views ----
  async function renderHome() {
    updateActiveNav('home');
    const root = document.getElementById('app-root');
    const data = await apiRequest('/api/titles?sort=trending');
    state.titles = data.titles;
    state.facets = data.facets;

    const trending = data.titles.filter((t) => t.trendingRank !== null).slice(0, 8);
    const newReleases = [...data.titles]
      .filter((t) => t.isNewRelease || String(t.releaseDate).startsWith('2024'))
      .sort((a, b) => String(b.releaseDate).localeCompare(String(a.releaseDate)))
      .slice(0, 8);
    const certified = data.titles.filter((t) => t.certifiedSahi).slice(0, 8);
    const spotlight = data.titles.find((t) => t.slug === 'laapataa-ladies') || certified[0] || data.titles[0];

    root.innerHTML = `
      <div class="container">
        <section class="hero">
          <div>
            <div class="hero-eyebrow">🇮🇳 India’s Sahi / Nahi Review Meter</div>
            <h1>Is it Sahi or Nahi? Find the best of Indian Cinema &amp; OTT.</h1>
            <p>
              Aggregating critic and audience verdicts across Bollywood, Tamil, Telugu, Malayalam, Kannada, Bengali, and Marathi movies &amp; streaming shows.
            </p>
            <div class="hero-actions">
              <a href="#/browse" class="btn btn-sahi">Explore All ${data.titles.length} Titles</a>
              <a href="#/browse?certified=true" class="btn btn-outline">★ Certified Sahi</a>
            </div>
            <div class="hero-stats">
              <div><strong>${data.titles.length}</strong>Indian Titles</div>
              <div><strong>${data.facets.languages.length}</strong>Languages</div>
              <div><strong>${data.titles.filter((t) => t.certifiedSahi).length}</strong>Certified Sahi</div>
            </div>
          </div>

          ${
            spotlight
              ? `<a href="#/title/${encodeURIComponent(spotlight.slug)}" class="hero-spotlight">
                  <img src="${esc(spotlight.posterUrl)}" alt="${esc(spotlight.title)} poster" />
                  <div class="hero-spotlight-info">
                    ${spotlight.certifiedSahi ? '<span class="pill pill-certified">★ Certified Sahi</span>' : ''}
                    <h3>${esc(spotlight.title)}</h3>
                    <div class="hero-spotlight-meta">${esc(spotlight.language)} · ${esc(spotlight.genres.join(', '))}</div>
                    <div class="chip-row">
                      <span class="pill pill-sahi">✓ ${spotlight.criticScore}% Critics</span>
                      <span class="pill pill-sahi">✓ ${spotlight.audienceScore}% Audience</span>
                    </div>
                  </div>
                </a>`
              : ''
          }
        </section>

        <section class="section" style="margin-bottom:26px;">
          <div class="chip-row" aria-label="Quick browse by language and category">
            <a href="#/browse" class="chip active">All ${data.titles.length} Titles</a>
            ${data.facets.languages
              .map((l) => `<a href="#/browse?language=${encodeURIComponent(l)}" class="chip">${esc(l)}</a>`)
              .join('')}
            <a href="#/browse?type=ott" class="chip">OTT Shows</a>
            <a href="#/browse?certified=true" class="chip" style="background:var(--gold-bg);color:var(--gold);border-color:var(--gold-border);">★ Certified Sahi</a>
          </div>
        </section>

        <section class="section">
          <div class="section-header">
            <div>
              <h2 class="section-title">Trending Now</h2>
              <p class="section-subtitle">Most talked-about Indian movies and OTT series right now</p>
            </div>
            <a href="#/browse" class="section-link">Browse all →</a>
          </div>
          <div class="card-grid">${trending.map(renderCard).join('')}</div>
        </section>

        <section class="section">
          <div class="section-header">
            <div>
              <h2 class="section-title">New Releases</h2>
              <p class="section-subtitle">Recent 2024 theatrical and OTT premieres across India</p>
            </div>
            <a href="#/browse?sort=newest" class="section-link">View newest →</a>
          </div>
          <div class="card-grid">${newReleases.map(renderCard).join('')}</div>
        </section>

        <section class="section">
          <div class="section-header">
            <div>
              <h2 class="section-title">★ Certified Sahi</h2>
              <p class="section-subtitle">Awarded strictly to titles with ≥75% Critic Sahi across at least 6 critic reviews</p>
            </div>
            <a href="#/browse?certified=true" class="section-link">See all certified →</a>
          </div>
          <div class="card-grid">${certified.map(renderCard).join('')}</div>
        </section>
      </div>
    `;
  }

  async function renderBrowse(queryParams) {
    const params = new URLSearchParams(queryParams || '');
    state.filters.q = params.get('q') || '';
    state.filters.language = params.get('language') || 'All';
    state.filters.genre = params.get('genre') || 'All';
    state.filters.type = params.get('type') || 'All';
    state.filters.certified = params.get('certified') === 'true';
    state.filters.sort = params.get('sort') || 'trending';

    if (state.filters.type === 'ott') updateActiveNav('ott');
    else if (state.filters.certified) updateActiveNav('certified');
    else updateActiveNav('browse');

    const headerSearch = document.getElementById('global-search-input');
    if (headerSearch) headerSearch.value = state.filters.q;

    const apiParams = new URLSearchParams();
    if (state.filters.q) apiParams.set('q', state.filters.q);
    if (state.filters.language !== 'All') apiParams.set('language', state.filters.language);
    if (state.filters.genre !== 'All') apiParams.set('genre', state.filters.genre);
    if (state.filters.type !== 'All') apiParams.set('type', state.filters.type);
    if (state.filters.certified) apiParams.set('certified', 'true');
    apiParams.set('sort', state.filters.sort);

    const data = await apiRequest(`/api/titles?${apiParams.toString()}`);
    state.facets = data.facets;

    const languages = ['All', ...data.facets.languages];
    const genres = ['All', ...data.facets.genres];

    const root = document.getElementById('app-root');
    root.innerHTML = `
      <div class="container">
        <div class="section-header">
          <div>
            <h1 class="section-title">Explore Indian Movies &amp; OTT</h1>
            <p class="section-subtitle">Filter by language, genre, format, or Certified Sahi status</p>
          </div>
        </div>

        <div class="filter-panel">
          <div class="chip-row" role="group" aria-label="Filter by language">
            ${languages
              .map(
                (lang) =>
                  `<button type="button" class="chip ${state.filters.language.toLowerCase() === lang.toLowerCase() ? 'active' : ''}" data-lang="${esc(lang)}">${esc(lang)}</button>`
              )
              .join('')}
          </div>

          <div class="filter-controls">
            <input id="browse-search" type="search" value="${esc(state.filters.q)}" placeholder="Filter by title, cast, director..." aria-label="Search titles" />

            <select id="filter-genre" aria-label="Filter by genre">
              ${genres
                .map(
                  (g) =>
                    `<option value="${esc(g)}" ${state.filters.genre.toLowerCase() === g.toLowerCase() ? 'selected' : ''}>${g === 'All' ? 'All Genres' : esc(g)}</option>`
                )
                .join('')}
            </select>

            <select id="filter-type" aria-label="Filter by format">
              <option value="All" ${state.filters.type === 'All' ? 'selected' : ''}>Movies &amp; OTT</option>
              <option value="movie" ${state.filters.type === 'movie' ? 'selected' : ''}>Movies Only</option>
              <option value="ott" ${state.filters.type === 'ott' ? 'selected' : ''}>OTT Shows Only</option>
            </select>

            <select id="filter-sort" aria-label="Sort titles">
              <option value="trending" ${state.filters.sort === 'trending' ? 'selected' : ''}>Sort: Trending</option>
              <option value="critic" ${state.filters.sort === 'critic' ? 'selected' : ''}>Highest Critic Sahi%</option>
              <option value="audience" ${state.filters.sort === 'audience' ? 'selected' : ''}>Highest Audience Sahi%</option>
              <option value="newest" ${state.filters.sort === 'newest' ? 'selected' : ''}>Newest Releases</option>
            </select>

            <label class="toggle-label">
              <input id="filter-certified" type="checkbox" ${state.filters.certified ? 'checked' : ''} />
              ★ Certified Sahi Only
            </label>

            <span class="result-count">${data.total} ${data.total === 1 ? 'title' : 'titles'}</span>
          </div>
        </div>

        ${
          data.titles.length
            ? `<div class="card-grid">${data.titles.map(renderCard).join('')}</div>`
            : `<div class="empty-state">
                <p>No Indian titles match your current filters.</p>
                <button type="button" class="btn btn-outline btn-sm" id="reset-filters-btn">Reset Filters</button>
              </div>`
        }
      </div>
    `;

    function applyBrowseFilters() {
      const next = new URLSearchParams();
      if (state.filters.q) next.set('q', state.filters.q);
      if (state.filters.language && state.filters.language !== 'All') next.set('language', state.filters.language);
      if (state.filters.genre && state.filters.genre !== 'All') next.set('genre', state.filters.genre);
      if (state.filters.type && state.filters.type !== 'All') next.set('type', state.filters.type);
      if (state.filters.certified) next.set('certified', 'true');
      if (state.filters.sort && state.filters.sort !== 'trending') next.set('sort', state.filters.sort);
      const qs = next.toString();
      window.location.hash = qs ? `#/browse?${qs}` : '#/browse';
    }

    root.querySelectorAll('[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.language = btn.dataset.lang;
        applyBrowseFilters();
      });
    });

    const searchInput = document.getElementById('browse-search');
    let debounce;
    searchInput.addEventListener('input', () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        state.filters.q = searchInput.value.trim();
        applyBrowseFilters();
      }, 220);
    });

    document.getElementById('filter-genre').addEventListener('change', (e) => {
      state.filters.genre = e.target.value;
      applyBrowseFilters();
    });
    document.getElementById('filter-type').addEventListener('change', (e) => {
      state.filters.type = e.target.value;
      applyBrowseFilters();
    });
    document.getElementById('filter-sort').addEventListener('change', (e) => {
      state.filters.sort = e.target.value;
      applyBrowseFilters();
    });
    document.getElementById('filter-certified').addEventListener('change', (e) => {
      state.filters.certified = e.target.checked;
      applyBrowseFilters();
    });

    const resetBtn = document.getElementById('reset-filters-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        window.location.hash = '#/browse';
      });
    }
  }

  async function renderTitleDetail(slug) {
    updateActiveNav('');
    const root = document.getElementById('app-root');
    let data;
    try {
      data = await apiRequest(`/api/titles/${encodeURIComponent(slug)}`);
    } catch {
      root.innerHTML = `<div class="container"><div class="empty-state"><h2>Title not found</h2><a href="#/" class="btn btn-primary btn-sm">Back to Home</a></div></div>`;
      return;
    }

    const { title: t, criticReviews, audienceReviews } = data;
    const myReview = state.user ? audienceReviews.find((r) => r.username === state.user.username) : null;
    state.selectedVerdict = myReview ? myReview.verdict : 'sahi';

    const cVerdictText = t.criticVerdict === 'sahi' ? 'Sahi (Fresh)' : 'Nahi (Rotten)';
    const aVerdictText = t.audienceVerdict === 'sahi' ? 'Sahi (Fresh)' : 'Nahi (Rotten)';

    root.innerHTML = `
      <div class="container">
        <a href="#/browse" class="back-link">← Back to Catalog</a>

        <article class="detail-hero">
          <div class="detail-poster">
            <img src="${esc(t.posterUrl)}" alt="${esc(t.title)} poster" />
          </div>

          <div>
            <div class="detail-badges">
              <span class="pill pill-neutral">${esc(t.language)} (${esc(t.nativeScript)})</span>
              <span class="pill pill-neutral">${t.type === 'ott' ? 'OTT Show' : 'Feature Film'}</span>
              ${t.certifiedSahi ? '<span class="pill pill-certified" data-testid="certified-badge">★ Certified Sahi</span>' : ''}
            </div>

            <h1 class="detail-title">${esc(t.title)}</h1>
            <div class="detail-submeta">
              Released ${esc(formatDate(t.releaseDate))} · ${esc(t.runtime)} · ${esc(t.genres.join(', '))}
            </div>
            <p class="detail-synopsis">${esc(t.synopsis)}</p>

            <div class="scoreboard">
              <div class="meter-box">
                <div class="meter-header">
                  <span class="meter-label">Critic SahiMeter</span>
                  <span class="pill ${t.criticVerdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${cVerdictText}</span>
                </div>
                <div class="meter-value ${esc(t.criticVerdict)}" id="critic-score-value">
                  <span>${t.criticVerdict === 'sahi' ? '✓' : '✕'}</span>
                  <span>${t.criticScore ?? '—'}%</span>
                </div>
                <div class="meter-bar"><div class="meter-fill ${esc(t.criticVerdict)}" style="width:${t.criticScore ?? 0}%"></div></div>
                <div class="meter-sub">${t.criticSahiCount} Sahi of ${t.criticReviewCount} critic reviews${t.certifiedSahi ? ' · Qualifies for Certified Sahi' : ''}</div>
              </div>

              <div class="meter-box">
                <div class="meter-header">
                  <span class="meter-label">Audience SahiMeter</span>
                  <span class="pill ${t.audienceVerdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}" id="audience-verdict-pill">${aVerdictText}</span>
                </div>
                <div class="meter-value ${esc(t.audienceVerdict)}" id="audience-score-value">
                  <span>${t.audienceVerdict === 'sahi' ? '✓' : '✕'}</span>
                  <span>${t.audienceScore ?? '—'}%</span>
                </div>
                <div class="meter-bar"><div class="meter-fill ${esc(t.audienceVerdict)}" id="audience-meter-fill" style="width:${t.audienceScore ?? 0}%"></div></div>
                <div class="meter-sub" id="audience-score-sub">${t.audienceSahiCount} Sahi of ${t.audienceReviewCount} audience ratings</div>
              </div>
            </div>

            <div class="detail-facts">
              <div><span class="fact-label">Director / Creator</span>${esc(t.director)}</div>
              <div><span class="fact-label">Language</span>${esc(t.language)}</div>
              <div><span class="fact-label">Release Date</span>${esc(formatDate(t.releaseDate))}</div>
              <div><span class="fact-label">Where to Watch</span>${esc(t.platform)}</div>
              <div style="grid-column: 1 / -1;"><span class="fact-label">Cast</span>${esc(t.cast.join(', '))}</div>
            </div>
          </div>
        </article>

        <section class="panel" id="rate-panel">
          <h2>${myReview ? 'Update Your Sahi / Nahi Rating' : 'Rate This Title'}</h2>
          ${
            state.user
              ? `<form id="review-form">
                  <div class="verdict-picker">
                    <button type="button" class="verdict-option ${state.selectedVerdict === 'sahi' ? 'selected-sahi' : ''}" data-verdict="sahi">
                      <span>✓ SAHI</span>
                      <small>Fresh / Recommend</small>
                    </button>
                    <button type="button" class="verdict-option ${state.selectedVerdict === 'nahi' ? 'selected-nahi' : ''}" data-verdict="nahi">
                      <span>✕ NAHI</span>
                      <small>Rotten / Skip</small>
                    </button>
                  </div>
                  <label class="sr-only" for="review-text-input">Short review</label>
                  <textarea id="review-text-input" class="review-textarea" maxlength="500" placeholder="Write a short review (optional, up to 500 characters)...">${esc(myReview ? myReview.text : '')}</textarea>
                  <div class="review-form-actions">
                    <div class="chip-row">
                      <button type="submit" class="btn btn-primary">${myReview ? 'Update Review' : 'Post Review'}</button>
                      ${myReview ? `<button type="button" class="btn btn-outline" id="delete-review-btn" data-id="${esc(myReview.id)}">Delete My Review</button>` : ''}
                    </div>
                    <span class="review-outlet">Signed in as <strong>${esc(state.user.displayName)}</strong> (@${esc(state.user.username)})</span>
                  </div>
                </form>`
              : `<p style="margin:0 0 12px;color:var(--muted);">Sign in or create a free account to mark <strong>${esc(t.title)}</strong> as Sahi or Nahi and update the live Audience SahiMeter.</p>
                 <div class="chip-row">
                   <button type="button" class="btn btn-sahi" id="inline-demo-signin-btn">Try Instant Demo (@cinephile)</button>
                   <button type="button" class="btn btn-primary" id="inline-signin-btn">Sign In</button>
                   <button type="button" class="btn btn-outline" id="inline-register-btn">Create Account</button>
                 </div>`
          }
        </section>

        <div class="detail-grid">
          <section class="panel">
            <h2>Critic Reviews (${criticReviews.length})</h2>
            <div class="review-list">
              ${criticReviews
                .map(
                  (r) => `
                  <div class="review-item">
                    <div class="review-head">
                      <div>
                        <div class="review-author">${esc(r.author)}</div>
                        <div class="review-outlet">${esc(r.outlet)} · ${esc(formatDate(r.createdAt))}</div>
                      </div>
                      <span class="pill ${r.verdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${r.verdict === 'sahi' ? '✓ Sahi' : '✕ Nahi'}</span>
                    </div>
                    <p class="review-text">“${esc(r.text)}”</p>
                  </div>
                `
                )
                .join('')}
            </div>
          </section>

          <section class="panel">
            <h2>Audience Reviews (<span id="audience-count-heading">${audienceReviews.length}</span>)</h2>
            <div class="review-list" id="audience-reviews-list">
              ${renderAudienceReviewsHtml(audienceReviews)}
            </div>
          </section>
        </div>
      </div>
    `;

    // Bind rating interactions
    const inlineDemo = document.getElementById('inline-demo-signin-btn');
    if (inlineDemo) inlineDemo.addEventListener('click', handleDemoLogin);
    const inlineSignIn = document.getElementById('inline-signin-btn');
    if (inlineSignIn) inlineSignIn.addEventListener('click', () => openAuthModal('login'));
    const inlineRegister = document.getElementById('inline-register-btn');
    if (inlineRegister) inlineRegister.addEventListener('click', () => openAuthModal('register'));

    const reviewForm = document.getElementById('review-form');
    if (reviewForm) {
      reviewForm.querySelectorAll('[data-verdict]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.selectedVerdict = btn.dataset.verdict;
          reviewForm.querySelectorAll('[data-verdict]').forEach((b) => {
            b.classList.remove('selected-sahi', 'selected-nahi');
            if (b.dataset.verdict === state.selectedVerdict) {
              b.classList.add(state.selectedVerdict === 'sahi' ? 'selected-sahi' : 'selected-nahi');
            }
          });
        });
      });

      reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = document.getElementById('review-text-input').value.trim();
        try {
          await apiRequest(`/api/titles/${encodeURIComponent(slug)}/reviews`, {
            method: 'POST',
            body: JSON.stringify({ verdict: state.selectedVerdict, text }),
          });
          showToast(`Saved your ${state.selectedVerdict === 'sahi' ? 'Sahi' : 'Nahi'} rating!`);
          await refreshAuth();
          await renderTitleDetail(slug);
        } catch (err) {
          showToast(err.message || 'Could not save review');
        }
      });

      const delBtn = document.getElementById('delete-review-btn');
      if (delBtn) {
        delBtn.addEventListener('click', async () => {
          try {
            await apiRequest(`/api/titles/${encodeURIComponent(slug)}/reviews/${encodeURIComponent(delBtn.dataset.id)}`, {
              method: 'DELETE',
            });
            showToast('Deleted your review');
            await refreshAuth();
            await renderTitleDetail(slug);
          } catch (err) {
            showToast(err.message || 'Could not delete review');
          }
        });
      }
    }
  }

  function renderAudienceReviewsHtml(reviews) {
    if (!reviews.length) {
      return '<div class="empty-state">No audience reviews yet. Be the first to rate!</div>';
    }
    return reviews
      .map(
        (r) => `
        <div class="review-item">
          <div class="review-head">
            <div>
              <div class="review-author">${esc(r.displayName)} <span class="review-outlet">@${esc(r.username)}</span></div>
              <div class="review-outlet">${esc(formatDate(r.createdAt))}</div>
            </div>
            <span class="pill ${r.verdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${r.verdict === 'sahi' ? '✓ Sahi' : '✕ Nahi'}</span>
          </div>
          <p class="review-text">${esc(r.text)}</p>
        </div>
      `
      )
      .join('');
  }

  // ---- Modals & Auth ----
  function openAuthModal(tab = 'login') {
    state.authTab = tab;
    const modal = document.getElementById('auth-modal');
    const title = document.getElementById('auth-modal-title');
    const hint = document.getElementById('auth-modal-hint');
    const dnWrap = document.getElementById('auth-displayname-wrap');
    const btn = document.getElementById('auth-submit-btn');
    const err = document.getElementById('auth-error');
    err.classList.add('hidden');
    err.textContent = '';

    document.querySelectorAll('[data-auth-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.authTab === tab);
    });

    if (tab === 'register') {
      title.textContent = 'Join SahiNahi';
      hint.textContent = 'Create a free account to rate movies & OTT shows.';
      dnWrap.classList.remove('hidden');
      btn.textContent = 'Create Account';
    } else {
      title.textContent = 'Sign in to SahiNahi';
      hint.innerHTML = 'Demo account: <code>cinephile</code> / <code>sahi123</code>';
      dnWrap.classList.add('hidden');
      btn.textContent = 'Sign In';
    }

    modal.classList.remove('hidden');
    document.getElementById('auth-username').focus();
  }

  function closeAuthModal() {
    document.getElementById('auth-modal').classList.add('hidden');
  }

  async function openProfileModal() {
    await refreshAuth();
    const modal = document.getElementById('profile-modal');
    const body = document.getElementById('profile-content');
    if (!state.user) return;
    body.innerHTML = `
      <p style="margin:0 0 14px;color:var(--muted);">
        Signed in as <strong>${esc(state.user.displayName)}</strong> (@${esc(state.user.username)}) · ${state.userReviews.length} ${state.userReviews.length === 1 ? 'review' : 'reviews'}
      </p>
      <div class="review-list">
        ${
          state.userReviews.length
            ? state.userReviews
                .map(
                  (r) => `
                  <a href="#/title/${encodeURIComponent(r.titleSlug)}" class="review-item profile-review-link">
                    <div class="review-head">
                      <span class="review-author">${esc(r.titleName)}</span>
                      <span class="pill ${r.verdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${r.verdict === 'sahi' ? '✓ Sahi' : '✕ Nahi'}</span>
                    </div>
                    <p class="review-text">${esc(r.text)}</p>
                  </a>
                `
                )
                .join('')
            : '<div class="empty-state">You have not rated any titles yet. Open any movie or OTT show to leave a Sahi or Nahi rating!</div>'
        }
      </div>
    `;
    body.querySelectorAll('.profile-review-link').forEach((a) => {
      a.addEventListener('click', () => modal.classList.add('hidden'));
    });
    modal.classList.remove('hidden');
  }

  async function handleDemoLogin() {
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { username: 'cinephile', password: 'sahi123' },
      });
      state.user = data.user;
      closeAuthModal();
      renderAuthControls();
      showToast(`Signed in as @${data.user.username}`);
      await route();
    } catch (err) {
      showToast(err.message || 'Demo login failed');
    }
  }

  async function handleLogout() {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    state.user = null;
    state.userReviews = [];
    renderAuthControls();
    showToast('Signed out');
    await route();
  }

  async function refreshAuth() {
    try {
      const data = await apiRequest('/api/auth/me');
      state.user = data.user || null;
      state.userReviews = data.reviews || [];
    } catch {
      state.user = null;
      state.userReviews = [];
    }
    renderAuthControls();
  }

  // ---- Router ----
  async function route() {
    let raw = window.location.hash;
    if (!raw && window.location.pathname.startsWith('/title/')) {
      raw = `#${window.location.pathname}`;
    }
    const clean = (raw || '#/').replace(/^#/, '');
    const [pathPart, queryPart] = clean.split('?');

    if (pathPart.startsWith('/title/')) {
      const slug = decodeURIComponent(pathPart.slice('/title/'.length));
      await renderTitleDetail(slug);
    } else if (pathPart === '/browse') {
      await renderBrowse(queryPart || '');
    } else {
      await renderHome();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function initEvents() {
    document.getElementById('global-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('global-search-input').value.trim();
      window.location.hash = q ? `#/browse?q=${encodeURIComponent(q)}` : '#/browse';
    });

    document.getElementById('auth-modal-close').addEventListener('click', closeAuthModal);
    document.getElementById('auth-modal').addEventListener('click', (e) => {
      if (e.target.id === 'auth-modal') closeAuthModal();
    });

    document.getElementById('profile-modal-close').addEventListener('click', () => {
      document.getElementById('profile-modal').classList.add('hidden');
    });
    document.getElementById('profile-modal').addEventListener('click', (e) => {
      if (e.target.id === 'profile-modal') document.getElementById('profile-modal').classList.add('hidden');
    });

    document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => openAuthModal(btn.dataset.authTab));
    });
    const demoBtn = document.getElementById('demo-signin-btn');
    if (demoBtn) demoBtn.addEventListener('click', handleDemoLogin);

    document.getElementById('auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('auth-error');
      errEl.classList.add('hidden');
      const username = document.getElementById('auth-username').value.trim();
      const displayName = document.getElementById('auth-displayname').value.trim();
      const password = document.getElementById('auth-password').value;

      try {
        const endpoint = state.authTab === 'register' ? '/api/auth/register' : '/api/auth/login';
        const payload = state.authTab === 'register' ? { username, displayName, password } : { username, password };
        await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(payload) });
        closeAuthModal();
        document.getElementById('auth-form').reset();
        await refreshAuth();
        showToast(state.authTab === 'register' ? 'Account created! Welcome to SahiNahi.' : 'Signed in!');
        await route();
      } catch (err) {
        errEl.textContent = err.message || 'Authentication failed.';
        errEl.classList.remove('hidden');
      }
    });

    window.addEventListener('hashchange', route);
  }

  async function boot() {
    initEvents();
    await refreshAuth();
    await route();
  }

  boot();
})();
