(function () {
  'use strict';

  const state = {
    user: null,
    userReviews: [],
    titles: [],
    facets: { languages: [], genres: [] },
    useLocalFallback: false,
    spotlightIdx: 0,
    filters: {
      q: '',
      language: 'All',
      genre: 'All',
      type: 'All',
      certified: false,
      sort: 'trending',
    },
    selectedVerdict: 'sahi',
    reviewFilter: { critic: 'all', audience: 'all' },
    authTab: 'login',
  };

  // ---- Bespoke Inline SVG Icons (Zero Emojis) ----
  function iconSahi(size = 18) {
    return `<svg class="ic" viewBox="0 0 20 20" width="${size}" height="${size}" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#16A34A"/><path d="M6 10.3L8.8 13.1L14.3 7.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  function iconNahi(size = 18) {
    return `<svg class="ic" viewBox="0 0 20 20" width="${size}" height="${size}" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#DC2626"/><path d="M6.8 6.8L13.2 13.2M13.2 6.8L6.8 13.2" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>`;
  }

  function iconAudience(verdict, size = 18) {
    const fill = verdict === 'sahi' ? '#16A34A' : '#DC2626';
    return `<svg class="ic" viewBox="0 0 20 20" width="${size}" height="${size}" aria-hidden="true"><path d="M4.5 7.5h11l-1.1 10H5.6l-1.1-10z" fill="${fill}"/><path d="M6.2 7.5a2.1 2.1 0 0 1 2.4-2.2 2.4 2.4 0 0 1 2.8 0 2.1 2.1 0 0 1 2.4 2.2" fill="none" stroke="${fill}" stroke-width="1.8" stroke-linecap="round"/><path d="M8 10.2v4.6M10 10.2v4.6M12 10.2v4.6" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  }

  function iconCertified(size = 16) {
    return `<svg class="ic" viewBox="0 0 20 20" width="${size}" height="${size}" aria-hidden="true"><path d="M10 1.5l2.1 2.2 3-.4.9 2.9 2.7 1.4-1 2.8 1 2.8-2.7 1.4-.9 2.9-3-.4L10 18.5l-2.1-2.2-3 .4-.9-2.9-2.7-1.4 1-2.8-1-2.8 2.7-1.4.9-2.9 3 .4L10 1.5z" fill="#D97706"/><path d="M7 10.2l2 2 4-4.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initialsOf(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return (parts[0]?.[0] || '') + (parts[parts.length - 1]?.[0] || '');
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
  const LOCAL_KEY = 'sahinahi_static_store_v2';

  function loadLocalStore() {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      try { return JSON.parse(raw); } catch { /* re-init */ }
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

  function saveLocalStore(store) {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(store));
  }

  function computeLocalMetrics(title, criticReviews, audienceReviews) {
    const c = criticReviews.filter((r) => r.titleSlug === title.slug);
    const a = audienceReviews.filter((r) => r.titleSlug === title.slug);
    const cSahi = c.filter((r) => r.verdict === 'sahi').length;
    const aSahi = a.filter((r) => r.verdict === 'sahi').length;
    const criticScore = c.length ? Math.round((cSahi / c.length) * 100) : null;
    const audienceScore = a.length ? Math.round((aSahi / a.length) * 100) : null;
    return {
      ...title,
      posterUrl: title.posterUrl || `/posters/${title.slug}.jpg`,
      castProfiles: title.castProfiles || [],
      criticScore,
      criticReviewCount: c.length,
      criticSahiCount: cSahi,
      criticVerdict: criticScore !== null && criticScore >= 60 ? 'sahi' : 'nahi',
      audienceScore,
      audienceReviewCount: a.length,
      audienceSahiCount: aSahi,
      audienceVerdict: audienceScore !== null && audienceScore >= 60 ? 'sahi' : 'nahi',
      certifiedSahi: criticScore !== null && criticScore >= 75 && c.length >= 6,
    };
  }

  async function apiRequest(path, options = {}) {
    if (state.useLocalFallback) return localApiRequest(path, options);
    try {
      const res = await fetch(path, {
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options,
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        if (window.SAHINAHI_SEED) {
          state.useLocalFallback = true;
          return localApiRequest(path, options);
        }
        throw new Error('Unexpected server response');
      }
      const data = await res.json();
      if (!res.ok) {
        const err = new Error(data.error || `Request failed (${res.status})`);
        err.status = res.status;
        throw err;
      }
      return data;
    } catch (err) {
      if (!err.status && window.SAHINAHI_SEED) {
        state.useLocalFallback = true;
        return localApiRequest(path, options);
      }
      throw err;
    }
  }

  function localApiRequest(urlStr, options = {}) {
    const store = loadLocalStore();
    const method = (options.method || 'GET').toUpperCase();
    const parsed = new URL(urlStr, window.location.origin);
    const pathname = parsed.pathname;
    const body = options.body ? JSON.parse(options.body) : {};

    if (method === 'GET' && pathname === '/api/titles') {
      let list = store.titles.map((t) => computeLocalMetrics(t, store.criticReviews, store.audienceReviews));
      const q = (parsed.searchParams.get('q') || '').trim().toLowerCase();
      const lang = (parsed.searchParams.get('language') || '').trim().toLowerCase();
      const genre = (parsed.searchParams.get('genre') || '').trim().toLowerCase();
      const type = (parsed.searchParams.get('type') || '').trim().toLowerCase();
      const certified = parsed.searchParams.get('certified') === 'true';
      const sort = (parsed.searchParams.get('sort') || 'trending').toLowerCase();

      if (q) list = list.filter((t) => [t.title, t.language, t.director, ...(t.cast || []), ...(t.genres || []), t.platform].join(' ').toLowerCase().includes(q));
      if (lang && lang !== 'all') list = list.filter((t) => t.language.toLowerCase() === lang);
      if (genre && genre !== 'all') list = list.filter((t) => t.genres.some((g) => g.toLowerCase() === genre));
      if (type && type !== 'all') list = list.filter((t) => t.type === type);
      if (certified) list = list.filter((t) => t.certifiedSahi);

      list.sort((a, b) => {
        if (sort === 'newest') return String(b.releaseDate).localeCompare(String(a.releaseDate));
        if (sort === 'critic') return (b.criticScore || 0) - (a.criticScore || 0);
        if (sort === 'audience') return (b.audienceScore || 0) - (a.audienceScore || 0);
        if (sort === 'title') return a.title.localeCompare(b.title);
        return (a.trendingRank ?? 999) - (b.trendingRank ?? 999) || (b.criticScore || 0) - (a.criticScore || 0);
      });

      return {
        titles: list,
        total: list.length,
        facets: {
          languages: [...new Set(store.titles.map((t) => t.language))],
          genres: [...new Set(store.titles.flatMap((t) => t.genres))].sort(),
        },
      };
    }

    const titleMatch = pathname.match(/^\/api\/titles\/([^/]+)$/);
    if (method === 'GET' && titleMatch) {
      const slug = decodeURIComponent(titleMatch[1]);
      const title = store.titles.find((t) => t.slug === slug);
      if (!title) throw Object.assign(new Error('Title not found'), { status: 404 });
      return {
        title: computeLocalMetrics(title, store.criticReviews, store.audienceReviews),
        criticReviews: store.criticReviews.filter((r) => r.titleSlug === slug),
        audienceReviews: store.audienceReviews.filter((r) => r.titleSlug === slug).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
      };
    }

    if (method === 'GET' && pathname === '/api/auth/me') {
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
        text: String(body.text || '').trim() || (body.verdict === 'sahi' ? 'Marked Sahi.' : 'Marked Nahi.'),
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
    const cIcon = t.criticVerdict === 'sahi' ? iconSahi(16) : iconNahi(16);
    const aIcon = iconAudience(t.audienceVerdict, 16);
    return `
      <a href="#/title/${encodeURIComponent(t.slug)}" class="title-card" data-slug="${esc(t.slug)}">
        <div class="poster-wrap">
          <img src="${esc(t.posterUrl)}" alt="${esc(t.title)} poster" loading="lazy" />
          ${t.certifiedSahi ? `<span class="poster-cert-seal">${iconCertified(13)} Certified Sahi</span>` : ''}
        </div>
        <div class="card-body">
          <div class="card-scores">
            <span class="score-mini ${esc(t.criticVerdict)}" title="Critic SahiMeter">${cIcon} ${t.criticScore ?? '—'}%</span>
            <span class="score-mini ${esc(t.audienceVerdict)}" title="Audience SahiMeter">${aIcon} ${t.audienceScore ?? '—'}%</span>
          </div>
          <h3 class="card-title">${esc(t.title)}</h3>
          <div class="card-meta">${esc(t.language)} &middot; ${t.type === 'ott' ? 'OTT' : 'Film'} &middot; ${esc(String(t.releaseDate).slice(0, 4))}</div>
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

  function renderSpotlightContent(featured, idx) {
    const s = featured[idx] || featured[0];
    const cIcon = s.criticVerdict === 'sahi' ? iconSahi(22) : iconNahi(22);
    const aIcon = iconAudience(s.audienceVerdict, 22);
    return `
      <div class="spotlight-backdrop" style="background-image:url('${esc(s.posterUrl)}')"></div>
      <div class="spotlight-scrim"></div>
      <div class="spotlight-body">
        <a href="#/title/${encodeURIComponent(s.slug)}">
          <img class="spotlight-poster" src="${esc(s.posterUrl)}" alt="${esc(s.title)} poster" />
        </a>
        <div class="spotlight-copy">
          <div class="spotlight-kicker">
            <span class="pill pill-dark">${esc(s.language)} &middot; ${s.type === 'ott' ? 'OTT Series' : 'Feature Film'}</span>
            ${s.certifiedSahi ? `<span class="pill pill-certified">${iconCertified(13)} Certified Sahi</span>` : ''}
          </div>
          <h1 class="spotlight-title"><a href="#/title/${encodeURIComponent(s.slug)}">${esc(s.title)}</a></h1>
          <div class="spotlight-meta">${esc(s.genres.join(' / '))} &middot; Dir. ${esc(s.director)} &middot; ${esc(String(s.releaseDate).slice(0, 4))}</div>
          <p class="spotlight-consensus">${esc(s.consensus || s.synopsis)}</p>
          <div class="spotlight-scores">
            <div class="score-stat">
              ${cIcon}
              <div>
                <span class="score-stat-num">${s.criticScore}%</span>
                <span class="score-stat-lbl">Critics (${s.criticReviewCount})</span>
              </div>
            </div>
            <div class="score-stat">
              ${aIcon}
              <div>
                <span class="score-stat-num">${s.audienceScore}%</span>
                <span class="score-stat-lbl">Audience (${s.audienceReviewCount})</span>
              </div>
            </div>
          </div>
          <a href="#/title/${encodeURIComponent(s.slug)}" class="btn btn-brand btn-sm">Read Reviews &amp; Rate</a>
        </div>
      </div>
      <div class="spotlight-thumbs">
        ${featured
          .map(
            (item, i) => `
          <button type="button" class="spotlight-thumb ${i === idx ? 'active' : ''}" data-spot-idx="${i}">
            <img src="${esc(item.posterUrl)}" alt="" />
            <span>${esc(item.title)}</span>
          </button>`
          )
          .join('')}
      </div>
    `;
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

    const featuredSlugs = ['laapataa-ladies', 'maharaja', 'manjummel-boys', '12th-fail'];
    const featured = featuredSlugs.map((sl) => data.titles.find((t) => t.slug === sl)).filter(Boolean);
    const spotlightList = featured.length ? featured : trending.slice(0, 4);

    // Ranked sidebar: top Sahi + notable polarizing/Nahi so visitors see both meters right away
    const sidebarSlugs = ['12th-fail', 'laapataa-ladies', 'manjummel-boys', 'maharaja', 'kalki-2898-ad', 'indian-2', 'adipurush'];
    const sidebarItems = sidebarSlugs.map((sl) => data.titles.find((t) => t.slug === sl)).filter(Boolean);

    root.innerHTML = `
      <div class="container">
        <section class="editorial-top">
          <div class="spotlight-stage" id="spotlight-stage">
            ${renderSpotlightContent(spotlightList, state.spotlightIdx % spotlightList.length)}
          </div>

          <aside class="ranked-sidebar" aria-label="SahiMeter Snapshot">
            <div class="sidebar-head">
              <h2>SahiMeter Snapshot</h2>
              <a href="#/browse" class="section-link">All ${data.titles.length}</a>
            </div>
            <div class="ranked-list">
              ${sidebarItems
                .map(
                  (t) => `
                <a href="#/title/${encodeURIComponent(t.slug)}" class="ranked-row">
                  <img src="${esc(t.posterUrl)}" alt="${esc(t.title)}" />
                  <div class="ranked-info">
                    <div class="ranked-name">${esc(t.title)}</div>
                    <div class="ranked-sub">${esc(t.language)} &middot; ${t.type === 'ott' ? 'OTT' : 'Film'} &middot; ${esc(String(t.releaseDate).slice(0, 4))}</div>
                  </div>
                  <span class="ranked-score ${esc(t.criticVerdict)}">
                    ${t.criticVerdict === 'sahi' ? iconSahi(16) : iconNahi(16)} ${t.criticScore}%
                  </span>
                </a>`
                )
                .join('')}
            </div>
          </aside>
        </section>

        <nav class="lang-bar" aria-label="Browse by language and format">
          <a href="#/browse" class="chip active">All ${data.titles.length} Titles</a>
          ${data.facets.languages
            .map((l) => `<a href="#/browse?language=${encodeURIComponent(l)}" class="chip">${esc(l)}</a>`)
            .join('')}
          <a href="#/browse?type=ott" class="chip">OTT Series</a>
          <a href="#/browse?certified=true" class="chip chip-gold">${iconCertified(14)} Certified Sahi</a>
        </nav>

        <section class="section">
          <div class="section-header">
            <div>
              <h2 class="section-title">Trending in India</h2>
              <p class="section-subtitle">Most talked-about Bollywood, regional cinema, and OTT releases</p>
            </div>
            <a href="#/browse" class="section-link">View all &rarr;</a>
          </div>
          <div class="card-grid">${trending.map(renderCard).join('')}</div>
        </section>

        <section class="section">
          <div class="section-header">
            <div>
              <h2 class="section-title">New Releases</h2>
              <p class="section-subtitle">Recent 2024 theatrical and streaming premieres across India</p>
            </div>
            <a href="#/browse?sort=newest" class="section-link">View newest &rarr;</a>
          </div>
          <div class="card-grid">${newReleases.map(renderCard).join('')}</div>
        </section>

        <section class="section">
          <div class="section-header">
            <div>
              <h2 class="section-title">Certified Sahi</h2>
              <p class="section-subtitle">Strictly awarded to titles with &ge;75% Critic Sahi across at least 6 critic reviews</p>
            </div>
            <a href="#/browse?certified=true" class="section-link">See all certified &rarr;</a>
          </div>
          <div class="card-grid">${certified.map(renderCard).join('')}</div>
        </section>
      </div>
    `;

    function bindSpotlightThumbs() {
      const stage = document.getElementById('spotlight-stage');
      if (!stage) return;
      stage.querySelectorAll('[data-spot-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.spotlightIdx = Number(btn.dataset.spotIdx) || 0;
          stage.innerHTML = renderSpotlightContent(spotlightList, state.spotlightIdx);
          bindSpotlightThumbs();
        });
      });
    }
    bindSpotlightThumbs();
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
    else if (state.filters.type === 'movie') updateActiveNav('movie');
    else if (state.filters.certified) updateActiveNav('certified');
    else updateActiveNav('browse');

    const globalInput = document.getElementById('global-search-input');
    if (globalInput) globalInput.value = state.filters.q;

    const apiParams = new URLSearchParams();
    if (state.filters.q) apiParams.set('q', state.filters.q);
    if (state.filters.language !== 'All') apiParams.set('language', state.filters.language);
    if (state.filters.genre !== 'All') apiParams.set('genre', state.filters.genre);
    if (state.filters.type !== 'All') apiParams.set('type', state.filters.type);
    if (state.filters.certified) apiParams.set('certified', 'true');
    apiParams.set('sort', state.filters.sort);

    const data = await apiRequest(`/api/titles?${apiParams.toString()}`);
    state.facets = data.facets;

    const root = document.getElementById('app-root');
    const heading = state.filters.certified
      ? 'Certified Sahi Titles'
      : state.filters.type === 'ott'
      ? 'Indian OTT Shows'
      : state.filters.type === 'movie'
      ? 'Indian Feature Films'
      : state.filters.language !== 'All'
      ? `${state.filters.language} Cinema & OTT`
      : 'Explore Indian Cinema & OTT';

    root.innerHTML = `
      <div class="container">
        <div class="section-header">
          <div>
            <h1 class="section-title">${esc(heading)}</h1>
            <p class="section-subtitle">Filter by regional language, genre, format, or Certified Sahi status</p>
          </div>
        </div>

        <section class="filter-panel" aria-label="Catalog filters">
          <div class="chip-row" role="group" aria-label="Language filter">
            ${['All', ...data.facets.languages]
              .map(
                (lang) =>
                  `<button type="button" class="chip ${state.filters.language.toLowerCase() === lang.toLowerCase() ? 'active' : ''}" data-lang="${esc(lang)}">${esc(lang)}</button>`
              )
              .join('')}
          </div>

          <div class="filter-controls">
            <input type="search" id="browse-search" placeholder="Filter by title, cast, director..." value="${esc(state.filters.q)}" aria-label="Filter text" />

            <select id="filter-genre" aria-label="Filter by genre">
              <option value="All">All Genres</option>
              ${data.facets.genres
                .map((g) => `<option value="${esc(g)}" ${state.filters.genre.toLowerCase() === g.toLowerCase() ? 'selected' : ''}>${esc(g)}</option>`)
                .join('')}
            </select>

            <select id="filter-type" aria-label="Filter by format">
              <option value="All" ${state.filters.type === 'All' ? 'selected' : ''}>Movies &amp; OTT</option>
              <option value="movie" ${state.filters.type === 'movie' ? 'selected' : ''}>Movies Only</option>
              <option value="ott" ${state.filters.type === 'ott' ? 'selected' : ''}>OTT Shows Only</option>
            </select>

            <select id="filter-sort" aria-label="Sort titles">
              <option value="trending" ${state.filters.sort === 'trending' ? 'selected' : ''}>Sort: Trending</option>
              <option value="critic" ${state.filters.sort === 'critic' ? 'selected' : ''}>Sort: Critic Sahi%</option>
              <option value="audience" ${state.filters.sort === 'audience' ? 'selected' : ''}>Sort: Audience Sahi%</option>
              <option value="newest" ${state.filters.sort === 'newest' ? 'selected' : ''}>Sort: Newest</option>
              <option value="title" ${state.filters.sort === 'title' ? 'selected' : ''}>Sort: A–Z</option>
            </select>

            <label class="toggle-label">
              <input type="checkbox" id="filter-certified" ${state.filters.certified ? 'checked' : ''} />
              ${iconCertified(14)} Certified Sahi Only
            </label>

            <span class="result-count">${data.total} ${data.total === 1 ? 'title' : 'titles'}</span>
          </div>
        </section>

        ${
          data.titles.length
            ? `<div class="card-grid" id="browse-grid">${data.titles.map(renderCard).join('')}</div>`
            : `<div class="empty-state">
                 <h3>No titles match those filters</h3>
                 <p>Try clearing your search or switching languages.</p>
                 <button type="button" class="btn btn-primary btn-sm" id="reset-filters-btn">Reset Filters</button>
               </div>`
        }
      </div>
    `;

    function applyBrowseFilters() {
      const next = new URLSearchParams();
      if (state.filters.q) next.set('q', state.filters.q);
      if (state.filters.language !== 'All') next.set('language', state.filters.language);
      if (state.filters.genre !== 'All') next.set('genre', state.filters.genre);
      if (state.filters.type !== 'All') next.set('type', state.filters.type);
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

    document.getElementById('filter-genre').addEventListener('change', (e) => { state.filters.genre = e.target.value; applyBrowseFilters(); });
    document.getElementById('filter-type').addEventListener('change', (e) => { state.filters.type = e.target.value; applyBrowseFilters(); });
    document.getElementById('filter-sort').addEventListener('change', (e) => { state.filters.sort = e.target.value; applyBrowseFilters(); });
    document.getElementById('filter-certified').addEventListener('change', (e) => { state.filters.certified = e.target.checked; applyBrowseFilters(); });

    const resetBtn = document.getElementById('reset-filters-btn');
    if (resetBtn) resetBtn.addEventListener('click', () => { window.location.hash = '#/browse'; });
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
    let currentAudienceReviews = audienceReviews;
    const myReview = state.user ? currentAudienceReviews.find((r) => r.username === state.user.username) : null;
    state.selectedVerdict = myReview ? myReview.verdict : 'sahi';
    state.reviewFilter = { critic: 'all', audience: 'all' };

    const cVerdictText = t.criticVerdict === 'sahi' ? 'Sahi (Fresh)' : 'Nahi (Rotten)';
    const aVerdictText = t.audienceVerdict === 'sahi' ? 'Sahi (Fresh)' : 'Nahi (Rotten)';

    const castProfiles = (t.castProfiles && t.castProfiles.length)
      ? t.castProfiles
      : [
          { name: t.director, role: t.type === 'ott' ? 'Creator' : 'Director', photoUrl: null },
          ...(t.cast || []).map((name) => ({ name, role: 'Cast', photoUrl: null })),
        ];

    function renderCriticList(filter) {
      const list = filter === 'all' ? criticReviews : criticReviews.filter((r) => r.verdict === filter);
      if (!list.length) return '<div class="empty-state">No critic reviews in this filter.</div>';
      return list
        .map(
          (r) => `
          <div class="review-item">
            <div class="review-head">
              <div>
                <div class="review-author">${esc(r.author)}</div>
                <div class="review-outlet">${esc(r.outlet)} &middot; ${esc(formatDate(r.createdAt))}</div>
              </div>
              <span class="pill ${r.verdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${r.verdict === 'sahi' ? `${iconSahi(13)} Sahi` : `${iconNahi(13)} Nahi`}</span>
            </div>
            <p class="review-text">&ldquo;${esc(r.text)}&rdquo;</p>
          </div>`
        )
        .join('');
    }

    function renderAudienceList(reviews, filter) {
      const list = filter === 'all' ? reviews : reviews.filter((r) => r.verdict === filter);
      if (!list.length) return '<div class="empty-state">No audience reviews in this filter yet.</div>';
      return list
        .map(
          (r) => `
          <div class="review-item">
            <div class="review-head">
              <div>
                <div class="review-author">${esc(r.displayName)} <span class="review-outlet">@${esc(r.username)}</span></div>
                <div class="review-outlet">${esc(formatDate(r.createdAt))}</div>
              </div>
              <span class="pill ${r.verdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${r.verdict === 'sahi' ? `${iconSahi(13)} Sahi` : `${iconNahi(13)} Nahi`}</span>
            </div>
            <p class="review-text">${esc(r.text)}</p>
          </div>`
        )
        .join('');
    }

    root.innerHTML = `
      <div class="container">
        <a href="#/browse" class="back-link">&larr; Back to Catalog</a>

        <article class="detail-banner">
          <div class="detail-banner-bg" style="background-image:url('${esc(t.posterUrl)}')"></div>
          <div class="detail-banner-scrim"></div>
          <div class="detail-hero">
            <div class="detail-poster">
              <img src="${esc(t.posterUrl)}" alt="${esc(t.title)} poster" />
            </div>

            <div>
              <div class="detail-badges">
                <span class="pill pill-dark">${esc(t.language)} (${esc(t.nativeScript)})</span>
                <span class="pill pill-dark">${t.type === 'ott' ? 'OTT Series' : 'Feature Film'}</span>
                ${t.certifiedSahi ? `<span class="pill pill-certified" data-testid="certified-badge">${iconCertified(14)} Certified Sahi</span>` : ''}
              </div>

              <h1 class="detail-title">${esc(t.title)}</h1>
              <div class="detail-submeta">
                Released ${esc(formatDate(t.releaseDate))} &middot; ${esc(t.runtime)} &middot; ${esc(t.genres.join(', '))}
              </div>

              ${
                t.consensus
                  ? `<div class="consensus-box">
                       <div class="consensus-label">Critics Consensus</div>
                       <p class="consensus-text">${esc(t.consensus)}</p>
                     </div>`
                  : ''
              }

              <p class="detail-synopsis">${esc(t.synopsis)}</p>

              <div class="scoreboard">
                <div class="meter-box">
                  <div class="meter-header">
                    <span class="meter-label">Critic SahiMeter</span>
                    <span class="pill ${t.criticVerdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${cVerdictText}</span>
                  </div>
                  <div class="meter-value ${esc(t.criticVerdict)}" id="critic-score-value">
                    ${t.criticVerdict === 'sahi' ? iconSahi(28) : iconNahi(28)}
                    <span>${t.criticScore ?? '—'}%</span>
                  </div>
                  <div class="meter-bar"><div class="meter-fill ${esc(t.criticVerdict)}" style="width:${t.criticScore ?? 0}%"></div></div>
                  <div class="meter-sub">${t.criticSahiCount} Sahi of ${t.criticReviewCount} critic reviews${t.certifiedSahi ? ' &middot; Certified Sahi' : ''}</div>
                </div>

                <div class="meter-box">
                  <div class="meter-header">
                    <span class="meter-label">Audience SahiMeter</span>
                    <span class="pill ${t.audienceVerdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}" id="audience-verdict-pill">${aVerdictText}</span>
                  </div>
                  <div class="meter-value ${esc(t.audienceVerdict)}" id="audience-score-value">
                    ${iconAudience(t.audienceVerdict, 28)}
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
              </div>
            </div>
          </div>
        </article>

        <section class="cast-section" aria-label="Cast and Crew">
          <div class="section-header">
            <h2 class="section-title">Cast &amp; Crew</h2>
          </div>
          <div class="cast-grid">
            ${castProfiles
              .map(
                (p) => `
              <div class="cast-card">
                ${
                  p.photoUrl
                    ? `<img class="cast-avatar" src="${esc(p.photoUrl)}" alt="${esc(p.name)}" loading="lazy" />`
                    : `<div class="cast-initials" aria-hidden="true">${esc(initialsOf(p.name))}</div>`
                }
                <div class="cast-name">${esc(p.name)}</div>
                <div class="cast-role">${esc(p.role)}</div>
              </div>`
              )
              .join('')}
          </div>
        </section>

        <section class="panel" id="rate-panel">
          <div class="panel-head">
            <h2>${myReview ? 'Update Your Sahi / Nahi Rating' : 'Rate This Title'}</h2>
          </div>
          ${
            state.user
              ? `<form id="review-form">
                  <div class="verdict-picker">
                    <button type="button" class="verdict-option ${state.selectedVerdict === 'sahi' ? 'selected-sahi' : ''}" data-verdict="sahi">
                      ${iconSahi(22)}
                      <span>SAHI<small>Fresh / Recommend</small></span>
                    </button>
                    <button type="button" class="verdict-option ${state.selectedVerdict === 'nahi' ? 'selected-nahi' : ''}" data-verdict="nahi">
                      ${iconNahi(22)}
                      <span>NAHI<small>Rotten / Skip</small></span>
                    </button>
                  </div>
                  <label class="sr-only" for="review-text-input">Short review</label>
                  <textarea id="review-text-input" class="review-textarea" maxlength="500" placeholder="Share a short review (optional, up to 500 characters)...">${esc(myReview ? myReview.text : '')}</textarea>
                  <div class="review-form-actions">
                    <div class="chip-row">
                      <button type="submit" class="btn btn-brand">${myReview ? 'Update Rating' : 'Submit Rating'}</button>
                      ${myReview ? `<button type="button" class="btn btn-outline" id="delete-review-btn" data-id="${esc(myReview.id)}">Delete My Review</button>` : ''}
                    </div>
                    <span class="review-outlet">Signed in as <strong>${esc(state.user.displayName)}</strong> (@${esc(state.user.username)})</span>
                  </div>
                </form>`
              : `<p style="margin:0 0 14px;color:var(--muted);font-size:0.9rem;">Sign in or create an account to mark <strong>${esc(t.title)}</strong> as Sahi or Nahi and update the live Audience SahiMeter.</p>
                 <div class="chip-row">
                   <button type="button" class="btn btn-sahi" id="inline-demo-signin-btn">Try Instant Demo (@cinephile)</button>
                   <button type="button" class="btn btn-primary" id="inline-signin-btn">Sign In</button>
                   <button type="button" class="btn btn-outline" id="inline-register-btn">Create Account</button>
                 </div>`
          }
        </section>

        <div class="detail-grid">
          <section class="panel">
            <div class="panel-head">
              <h2>Critic Reviews (${criticReviews.length})</h2>
              <div class="chip-row" id="critic-filter-tabs">
                <button type="button" class="chip active" data-cf="all">All</button>
                <button type="button" class="chip" data-cf="sahi">Sahi</button>
                <button type="button" class="chip" data-cf="nahi">Nahi</button>
              </div>
            </div>
            <div class="review-list" id="critic-reviews-list">${renderCriticList('all')}</div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2>Audience Reviews (<span id="audience-count-heading">${currentAudienceReviews.length}</span>)</h2>
              <div class="chip-row" id="audience-filter-tabs">
                <button type="button" class="chip active" data-af="all">All</button>
                <button type="button" class="chip" data-af="sahi">Sahi</button>
                <button type="button" class="chip" data-af="nahi">Nahi</button>
              </div>
            </div>
            <div class="review-list" id="audience-reviews-list">${renderAudienceList(currentAudienceReviews, 'all')}</div>
          </section>
        </div>
      </div>
    `;

    // Review filter tabs
    root.querySelectorAll('[data-cf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.reviewFilter.critic = btn.dataset.cf;
        root.querySelectorAll('[data-cf]').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('critic-reviews-list').innerHTML = renderCriticList(btn.dataset.cf);
      });
    });

    root.querySelectorAll('[data-af]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.reviewFilter.audience = btn.dataset.af;
        root.querySelectorAll('[data-af]').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('audience-reviews-list').innerHTML = renderAudienceList(currentAudienceReviews, btn.dataset.af);
      });
    });

    // Auth & Rating bindings
    const inlineDemo = document.getElementById('inline-demo-signin-btn');
    if (inlineDemo) inlineDemo.addEventListener('click', handleDemoLogin);
    const inlineSignIn = document.getElementById('inline-signin-btn');
    if (inlineSignIn) inlineSignIn.addEventListener('click', () => openAuthModal('login'));
    const inlineRegister = document.getElementById('inline-register-btn');
    if (inlineRegister) inlineRegister.addEventListener('click', () => openAuthModal('register'));

    function applyUpdatedAudience(updatedTitle, updatedReviews) {
      currentAudienceReviews = updatedReviews;
      const valEl = document.getElementById('audience-score-value');
      const pillEl = document.getElementById('audience-verdict-pill');
      const fillEl = document.getElementById('audience-meter-fill');
      const subEl = document.getElementById('audience-score-sub');
      const countEl = document.getElementById('audience-count-heading');
      const listEl = document.getElementById('audience-reviews-list');

      valEl.className = `meter-value ${updatedTitle.audienceVerdict}`;
      valEl.innerHTML = `${iconAudience(updatedTitle.audienceVerdict, 28)}<span>${updatedTitle.audienceScore ?? '—'}%</span>`;
      pillEl.className = `pill ${updatedTitle.audienceVerdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}`;
      pillEl.textContent = updatedTitle.audienceVerdict === 'sahi' ? 'Sahi (Fresh)' : 'Nahi (Rotten)';
      fillEl.className = `meter-fill ${updatedTitle.audienceVerdict}`;
      fillEl.style.width = `${updatedTitle.audienceScore ?? 0}%`;
      subEl.textContent = `${updatedTitle.audienceSahiCount} Sahi of ${updatedTitle.audienceReviewCount} audience ratings`;
      countEl.textContent = String(updatedReviews.length);
      listEl.innerHTML = renderAudienceList(updatedReviews, state.reviewFilter.audience);
    }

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
          const resp = await apiRequest(`/api/titles/${encodeURIComponent(t.slug)}/reviews`, {
            method: 'POST',
            body: JSON.stringify({ verdict: state.selectedVerdict, text }),
          });
          applyUpdatedAudience(resp.title, resp.audienceReviews);
          showToast(`Saved your ${state.selectedVerdict === 'sahi' ? 'Sahi' : 'Nahi'} rating — Audience SahiMeter is now ${resp.title.audienceScore}%`);
          await refreshAuth();
          await renderTitleDetail(t.slug);
        } catch (err) {
          showToast(err.message || 'Could not save review');
        }
      });

      const delBtn = document.getElementById('delete-review-btn');
      if (delBtn) {
        delBtn.addEventListener('click', async () => {
          try {
            const resp = await apiRequest(`/api/titles/${encodeURIComponent(t.slug)}/reviews/${encodeURIComponent(delBtn.dataset.id)}`, { method: 'DELETE' });
            applyUpdatedAudience(resp.title, resp.audienceReviews);
            showToast('Your review was deleted.');
            await refreshAuth();
            await renderTitleDetail(t.slug);
          } catch (err) {
            showToast(err.message || 'Could not delete review');
          }
        });
      }
    }
  }

  // ---- Auth & Profile Modals ----
  function openAuthModal(tab) {
    state.authTab = tab || 'login';
    const modal = document.getElementById('auth-modal');
    const title = document.getElementById('auth-modal-title');
    const hint = document.getElementById('auth-modal-hint');
    const displayWrap = document.getElementById('auth-displayname-wrap');
    const submitBtn = document.getElementById('auth-submit-btn');
    const errEl = document.getElementById('auth-error');

    errEl.classList.add('hidden');
    modal.querySelectorAll('[data-auth-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.authTab === state.authTab);
    });

    if (state.authTab === 'register') {
      title.textContent = 'Create your SahiNahi account';
      hint.textContent = 'Rate Indian movies and OTT shows as Sahi or Nahi and shape live scores.';
      displayWrap.classList.remove('hidden');
      submitBtn.textContent = 'Create Account';
    } else {
      title.textContent = 'Sign in to SahiNahi';
      hint.innerHTML = 'Demo account: <code>cinephile</code> / <code>sahi123</code>';
      displayWrap.classList.add('hidden');
      submitBtn.textContent = 'Sign In';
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
    const body = document.getElementById('profile-body');
    const reviews = state.userReviews || [];
    body.innerHTML = `
      <p style="margin:0 0 14px;color:var(--muted);">Signed in as <strong>${esc(state.user.displayName)}</strong> (@${esc(state.user.username)})</p>
      <div class="review-list">
        ${
          reviews.length
            ? reviews
                .map(
                  (r) => `
                  <a href="#/title/${encodeURIComponent(r.titleSlug)}" class="review-item profile-review-link">
                    <div class="review-head">
                      <span class="review-author">${esc(r.titleName)}</span>
                      <span class="pill ${r.verdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${r.verdict === 'sahi' ? `${iconSahi(13)} Sahi` : `${iconNahi(13)} Nahi`}</span>
                    </div>
                    <p class="review-text">${esc(r.text)}</p>
                  </a>`
                )
                .join('')
            : '<div class="empty-state">You have not rated any titles yet. Open any movie or OTT show to rate it Sahi or Nahi.</div>'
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
      await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: 'cinephile', password: 'sahi123' }),
      });
      closeAuthModal();
      await refreshAuth();
      showToast('Signed in as @cinephile');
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

  // ---- Instant Search Dropdown ----
  function initInstantSearch() {
    const input = document.getElementById('global-search-input');
    const dropdown = document.getElementById('search-dropdown');
    let timer;

    function hide() { dropdown.classList.add('hidden'); }

    input.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 2) return hide();
      timer = setTimeout(async () => {
        try {
          const res = await apiRequest(`/api/titles?q=${encodeURIComponent(q)}`);
          const hits = (res.titles || []).slice(0, 5);
          if (!hits.length) {
            dropdown.innerHTML = `<div class="search-item"><span class="search-item-meta">No titles matching &ldquo;${esc(q)}&rdquo;</span></div>`;
          } else {
            dropdown.innerHTML = hits
              .map(
                (t) => `
              <a href="#/title/${encodeURIComponent(t.slug)}" class="search-item">
                <img src="${esc(t.posterUrl)}" alt="" />
                <div class="search-item-info">
                  <div class="search-item-title">${esc(t.title)}</div>
                  <div class="search-item-meta">${esc(t.language)} &middot; ${t.type === 'ott' ? 'OTT' : 'Film'} &middot; ${esc(String(t.releaseDate).slice(0, 4))}</div>
                </div>
                <span class="search-item-score">${t.criticVerdict === 'sahi' ? iconSahi(15) : iconNahi(15)} ${t.criticScore}%</span>
              </a>`
              )
              .join('');
          }
          dropdown.classList.remove('hidden');
          dropdown.querySelectorAll('a').forEach((a) => a.addEventListener('click', hide));
        } catch {
          hide();
        }
      }, 150);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrap')) hide();
    });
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
      await renderTitleDetail(decodeURIComponent(pathPart.slice('/title/'.length)));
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
      document.getElementById('search-dropdown').classList.add('hidden');
      const q = document.getElementById('global-search-input').value.trim();
      window.location.hash = q ? `#/browse?q=${encodeURIComponent(q)}` : '#/browse';
    });

    initInstantSearch();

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
        showToast(state.authTab === 'register' ? 'Account created. Welcome to SahiNahi.' : 'Signed in.');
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
