(function () {
  'use strict';

  const I18N = window.SAHINAHI_I18N || { UI_LANGS: [], DICT: { en: {} } };
  const UI_LANG_KEY = 'sahinahi_ui_lang_v1';

  const LANG_NATIVE_MAP = {
    Hindi: 'हिन्दी',
    Tamil: 'தமிழ்',
    Telugu: 'తెలుగు',
    Malayalam: 'മലയാളം',
    Kannada: 'ಕನ್ನಡ',
    Bengali: 'বাংলা',
    Marathi: 'मराठी',
  };

  const state = {
    uiLang: localStorage.getItem(UI_LANG_KEY) || 'en',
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

  function t(key) {
    const dict = I18N.DICT[state.uiLang] || I18N.DICT.en || {};
    return dict[key] || (I18N.DICT.en && I18N.DICT.en[key]) || key;
  }

  // ---- Bespoke Inline SVG Icons (Zero Emojis) ----
  function iconSahi(size = 18) {
    // Golden Indian Marigold (Genda Phool) for Sahi-Meter
    return `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><circle cx="12" cy="12" r="10.2" fill="#F59E0B" fill-opacity="0.18" stroke="#F59E0B" stroke-width="1.4"/><path d="M12 4.2l1.6 3.5 3.8-.5-1.9 3.3 2.7 2.7-3.8.5-.4 3.8-2-3.2-2 3.2-.4-3.8-3.8-.5 2.7-2.7-1.9-3.3 3.8.5L12 4.2z" fill="#F59E0B"/><circle cx="12" cy="12" r="2.3" fill="#FFFBEB"/></svg>`;
  }

  function iconNahi(size = 18) {
    // Crimson Slashed Seal for Nahi
    return `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#DC2626" fill-opacity="0.22" stroke="#EF4444" stroke-width="1.6"/><path d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6" stroke="#FCA5A5" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  }

  function iconAudience(verdict, size = 18) {
    // Steaming Terracotta Kulhad (Chai Cup) for Janta-Meter
    const cup = verdict === 'sahi' ? '#EA580C' : '#991B1B';
    const steam = verdict === 'sahi' ? '#FDBA74' : '#FCA5A5';
    return `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="M6.2 9.4h11.6l-1.5 9.6a2 2 0 0 1-2 1.7H9.7a2 2 0 0 1-2-1.7L6.2 9.4z" fill="${cup}"/><path d="M5.5 9.4h13" stroke="#FED7AA" stroke-width="1.5" stroke-linecap="round"/><path d="M9 6.6c0-1.2 1-1.6 1-2.8M12 6.6c0-1.2 1-1.6 1-2.8M15 6.6c0-1.2 1-1.6 1-2.8" stroke="${steam}" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  }

  function iconCertified(size = 18) {
    // Gold Wax Seal with Devanagari 'स' (Sahi)
    return `<svg class="ic" viewBox="0 0 28 28" width="${size}" height="${size}" aria-hidden="true"><path d="M14 1.8l2.8 2.4 3.6-.4 1.2 3.5 3.4 1.6-1 3.6 1.5 3.3-2.9 2.3-.5 3.7-3.6.7-2.4 2.8-3.4-1.3-3.4 1.3-2.4-2.8-3.6-.7-.5-3.7-2.9-2.3 1.5-3.3-1-3.6 3.4-1.6 1.2-3.5 3.6.4L14 1.8z" fill="#D97706"/><circle cx="14" cy="14" r="9" fill="none" stroke="#FEF3C7" stroke-width="1.2" stroke-dasharray="2 1.5"/><text x="14" y="18.2" text-anchor="middle" fill="#FFFBEB" font-size="12.5" font-weight="800" font-family="sans-serif">स</text></svg>`;
  }

  function iconReddit(size = 16) {
    return `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#FF5700"/><circle cx="12" cy="13.4" r="5.2" fill="#fff"/><circle cx="10.1" cy="12.9" r="1" fill="#FF5700"/><circle cx="13.9" cy="12.9" r="1" fill="#FF5700"/><path d="M9.8 15.4c.7.6 1.4.9 2.2.9s1.5-.3 2.2-.9" fill="none" stroke="#FF5700" stroke-width="1.2" stroke-linecap="round"/><path d="M12 8.2l1.2-3.2 2.8.7" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16.7" cy="5.9" r="1.1" fill="#fff"/></svg>`;
  }

  function iconExternal(size = 13) {
    return `<svg class="ic" viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6.5 3.5H3.5v9h9v-3M9.5 2.5h4v4M13.5 2.5L7.5 8.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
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

  function applyStaticTranslations() {
    document.documentElement.lang = state.uiLang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    const searchInput = document.getElementById('global-search-input');
    if (searchInput) searchInput.placeholder = t('searchPlaceholder');
    const searchBtn = document.getElementById('global-search-btn');
    if (searchBtn) searchBtn.textContent = t('searchBtn');
    const footerNote = document.getElementById('footer-note');
    if (footerNote) footerNote.textContent = t('footerNote');
    const langSel = document.getElementById('ui-lang-select');
    if (langSel && langSel.value !== state.uiLang) langSel.value = state.uiLang;
  }

  // ---- Static-host localStorage fallback engine ----
  const LOCAL_KEY = 'sahinahi_static_store_v3';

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
      let list = store.titles.map((item) => computeLocalMetrics(item, store.criticReviews, store.audienceReviews));
      const q = (parsed.searchParams.get('q') || '').trim().toLowerCase();
      const lang = (parsed.searchParams.get('language') || '').trim().toLowerCase();
      const genre = (parsed.searchParams.get('genre') || '').trim().toLowerCase();
      const type = (parsed.searchParams.get('type') || '').trim().toLowerCase();
      const certified = parsed.searchParams.get('certified') === 'true';
      const sort = (parsed.searchParams.get('sort') || 'trending').toLowerCase();

      if (q) list = list.filter((x) => [x.title, x.nativeTitle || '', x.language, x.director, ...(x.cast || []), ...(x.genres || []), x.platform].join(' ').toLowerCase().includes(q));
      if (lang && lang !== 'all') list = list.filter((x) => x.language.toLowerCase() === lang);
      if (genre && genre !== 'all') list = list.filter((x) => x.genres.some((g) => g.toLowerCase() === genre));
      if (type && type !== 'all') list = list.filter((x) => x.type === type);
      if (certified) list = list.filter((x) => x.certifiedSahi);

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
          languages: [...new Set(store.titles.map((x) => x.language))],
          genres: [...new Set(store.titles.flatMap((x) => x.genres))].sort(),
        },
      };
    }

    const titleMatch = pathname.match(/^\/api\/titles\/([^/]+)$/);
    if (method === 'GET' && titleMatch) {
      const slug = decodeURIComponent(titleMatch[1]);
      const title = store.titles.find((x) => x.slug === slug);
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
        .map((r) => ({ ...r, titleName: (store.titles.find((x) => x.slug === r.titleSlug) || {}).title || r.titleSlug }));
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
      const title = store.titles.find((x) => x.slug === slug);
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
      const title = store.titles.find((x) => x.slug === slug);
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
  function renderTop10Card(item, rank) {
    const cIcon = item.criticVerdict === 'sahi' ? iconSahi(16) : iconNahi(16);
    const aIcon = iconAudience(item.audienceVerdict, 16);
    const showNativePrimary = state.uiLang !== 'en' && item.nativeTitle;
    return `
      <a href="#/title/${encodeURIComponent(item.slug)}" class="top10-card" data-slug="${esc(item.slug)}">
        <div class="top10-visual">
          <span class="top10-rank" aria-hidden="true">${rank}</span>
          <div class="top10-poster-box">
            <img src="${esc(item.posterUrl)}" alt="${esc(item.title)} poster" loading="lazy" />
            ${item.certifiedSahi ? `<span class="card-cert-wax" title="${esc(t('certifiedSahi'))}">${iconCertified(26)}</span>` : ''}
          </div>
        </div>
        <div class="card-body">
          <div class="card-scores">
            <span class="score-mini ${esc(item.criticVerdict)}" title="${esc(t('sahiMeter'))}">${cIcon} ${item.criticScore ?? '—'}%</span>
            <span class="score-mini ${item.audienceVerdict === 'sahi' ? 'janta-sahi' : 'nahi'}" title="${esc(t('jantaMeter'))}">${aIcon} ${item.audienceScore ?? '—'}%</span>
          </div>
          ${item.nativeTitle ? `<div class="card-native">${esc(showNativePrimary ? item.title : item.nativeTitle)}</div>` : ''}
          <h3 class="card-title">${esc(showNativePrimary ? item.nativeTitle : item.title)}</h3>
          <div class="card-meta">${esc(item.language)} &middot; ${item.type === 'ott' ? 'OTT' : 'Film'} &middot; ${esc(String(item.releaseDate).slice(0, 4))}</div>
        </div>
      </a>
    `;
  }

  function renderCard(item) {
    const cIcon = item.criticVerdict === 'sahi' ? iconSahi(16) : iconNahi(16);
    const aIcon = iconAudience(item.audienceVerdict, 16);
    const showNativePrimary = state.uiLang !== 'en' && item.nativeTitle;
    return `
      <a href="#/title/${encodeURIComponent(item.slug)}" class="title-card" data-slug="${esc(item.slug)}">
        <div class="poster-wrap">
          <img src="${esc(item.posterUrl)}" alt="${esc(item.title)} poster" loading="lazy" />
          ${item.certifiedSahi ? `<span class="card-cert-wax" title="${esc(t('certifiedSahi'))}">${iconCertified(26)}</span>` : ''}
          <span class="poster-lang-tag">${esc(item.nativeScript || item.language)}</span>
        </div>
        <div class="card-body">
          <div class="card-scores">
            <span class="score-mini ${esc(item.criticVerdict)}" title="${esc(t('sahiMeter'))}">${cIcon} ${item.criticScore ?? '—'}%</span>
            <span class="score-mini ${item.audienceVerdict === 'sahi' ? 'janta-sahi' : 'nahi'}" title="${esc(t('jantaMeter'))}">${aIcon} ${item.audienceScore ?? '—'}%</span>
          </div>
          ${item.nativeTitle ? `<div class="card-native">${esc(showNativePrimary ? item.title : item.nativeTitle)}</div>` : ''}
          <h3 class="card-title">${esc(showNativePrimary ? item.nativeTitle : item.title)}</h3>
          <div class="card-meta">${esc(item.language)} &middot; ${item.type === 'ott' ? 'OTT' : 'Film'} &middot; ${esc(String(item.releaseDate).slice(0, 4))}</div>
        </div>
      </a>
    `;
  }

  function renderAuthControls() {
    const el = document.getElementById('auth-controls');
    if (state.user) {
      el.innerHTML = `
        <button type="button" class="btn btn-outline btn-sm" id="open-profile-btn">@${esc(state.user.username)}</button>
        <button type="button" class="btn btn-brand btn-sm" id="logout-btn">${esc(t('signOut'))}</button>
      `;
      document.getElementById('open-profile-btn').addEventListener('click', openProfileModal);
      document.getElementById('logout-btn').addEventListener('click', handleLogout);
    } else {
      el.innerHTML = `
        <button type="button" class="btn btn-outline btn-sm" id="open-login-btn">${esc(t('signIn'))}</button>
        <button type="button" class="btn btn-brand btn-sm" id="open-register-btn">${esc(t('join'))}</button>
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

  function renderSplitCard(item) {
    const isNahi = item.criticVerdict === 'nahi';
    const reason = isNahi
      ? `Nahi Verdict (<60% Critics)`
      : item.criticReviewCount < 6
      ? `Not Certified (${item.criticReviewCount}/6 critics min)`
      : `Not Certified (${item.criticScore}% < 75% threshold)`;
    return `
      <a href="#/title/${encodeURIComponent(item.slug)}" class="split-card" data-slug="${esc(item.slug)}">
        <div class="split-top">
          <img class="split-poster" src="${esc(item.posterUrl)}" alt="${esc(item.title)} poster" loading="lazy" />
          <div class="split-head-copy">
            <h3 class="split-title">${esc(state.uiLang !== 'en' && item.nativeTitle ? item.nativeTitle : item.title)}</h3>
            <div class="split-meta">${esc(item.language)} &middot; ${item.type === 'ott' ? 'OTT' : 'Film'} &middot; ${esc(String(item.releaseDate).slice(0, 4))}</div>
            <span class="pill ${isNahi ? 'pill-nahi' : 'pill-mixed'}">${isNahi ? `${iconNahi(13)} ${esc(t('nahi'))}` : `${iconSahi(13)} ${esc(t('sahi'))}`}</span>
          </div>
        </div>
        <div class="split-bars">
          <div class="split-bar-row">
            <div class="split-bar-lbl"><span>${esc(t('sahiMeter'))}</span><span>${item.criticScore}%</span></div>
            <div class="split-track"><div class="split-fill ${esc(item.criticVerdict)}" style="width:${item.criticScore ?? 0}%"></div></div>
          </div>
          <div class="split-bar-row">
            <div class="split-bar-lbl"><span>${esc(t('jantaMeter'))}</span><span>${item.audienceScore}%</span></div>
            <div class="split-track"><div class="split-fill ${esc(item.audienceVerdict)}" style="width:${item.audienceScore ?? 0}%"></div></div>
          </div>
        </div>
        <div class="split-reason ${isNahi ? 'is-nahi' : 'is-borderline'}">${esc(reason)}</div>
      </a>
    `;
  }

  function renderHeroMarquee(featured, idx) {
    const count = featured.length;
    const current = featured[idx] || featured[0];
    const prevIdx = (idx - 1 + count) % count;
    const nextIdx = (idx + 1) % count;
    const prevItem = featured[prevIdx];
    const nextItem = featured[nextIdx];

    const cIcon = current.criticVerdict === 'sahi' ? iconSahi(26) : iconNahi(26);
    const aIcon = iconAudience(current.audienceVerdict, 26);
    const showNativePrimary = state.uiLang !== 'en' && current.nativeTitle;

    return `
      <div class="hero-bg" style="background-image:url('${esc(current.posterUrl)}')"></div>
      <div class="hero-scrim"></div>
      <div class="hero-grid">
        <div class="hero-copy">
          <div class="marquee-kicker-row">
            <span class="marquee-pill"><span class="live-dot"></span>${esc(t('nowShowing'))} &middot; #${current.trendingRank || idx + 1} ${esc(t('inIndia'))}</span>
            <span class="pill pill-dark">${esc(current.language)} &middot; ${current.type === 'ott' ? esc(t('ottSeries')) : esc(t('featureFilm'))}</span>
            ${current.certifiedSahi ? `<span class="pill pill-certified">${iconCertified(16)} ${esc(t('certifiedSahi'))}</span>` : ''}
          </div>
          <div class="hero-title-row">
            <a href="#/title/${encodeURIComponent(current.slug)}" class="hero-mobile-poster" aria-label="Open ${esc(current.title)}">
              <img src="${esc(current.posterUrl)}" alt="${esc(current.title)} poster" />
            </a>
            <div>
              ${current.nativeTitle ? `<div class="hero-native-eyebrow">${esc(showNativePrimary ? current.title : current.nativeTitle)}</div>` : ''}
              <h1 class="hero-title"><a href="#/title/${encodeURIComponent(current.slug)}">${esc(showNativePrimary ? current.nativeTitle : current.title)}</a></h1>
              <div class="hero-meta">${esc(current.genres.join(' / '))} &middot; Dir. ${esc(current.director)} &middot; ${esc(String(current.releaseDate).slice(0, 4))} &middot; ${esc(current.platform)}</div>
            </div>
          </div>
          <p class="hero-consensus">${esc(current.consensus || current.synopsis)}</p>
          <div class="hero-meters">
            <div class="hero-meter-card">
              ${cIcon}
              <div>
                <span class="hero-meter-num">${current.criticScore}%</span>
                <span class="hero-meter-lbl">${esc(t('sahiMeter'))} &middot; ${current.criticReviewCount} ${esc(t('critics'))}</span>
              </div>
            </div>
            <div class="hero-meter-card">
              ${aIcon}
              <div>
                <span class="hero-meter-num">${current.audienceScore}%</span>
                <span class="hero-meter-lbl">${esc(t('jantaMeter'))} &middot; ${current.audienceReviewCount} ${esc(t('janta'))}</span>
              </div>
            </div>
          </div>
          <div class="hero-actions">
            <a href="#/title/${encodeURIComponent(current.slug)}" class="btn btn-brand">${esc(t('readReviewsRate'))}</a>
            <a href="#/browse" class="btn btn-outline">${esc(t('browseAll'))}</a>
          </div>
        </div>

        <div class="hero-fan-wrap">
          <div class="poster-fan">
            <button type="button" class="fan-card fan-left" data-spot-idx="${prevIdx}" aria-label="Show ${esc(prevItem.title)}">
              <img src="${esc(prevItem.posterUrl)}" alt="${esc(prevItem.title)}" />
            </button>
            <button type="button" class="fan-card fan-right" data-spot-idx="${nextIdx}" aria-label="Show ${esc(nextItem.title)}">
              <img src="${esc(nextItem.posterUrl)}" alt="${esc(nextItem.title)}" />
            </button>
            <a href="#/title/${encodeURIComponent(current.slug)}" class="fan-card fan-main" aria-label="Open ${esc(current.title)}">
              <img src="${esc(current.posterUrl)}" alt="${esc(current.title)} poster" />
              ${current.certifiedSahi ? `<span class="fan-cert-overlay">${iconCertified(34)}</span>` : ''}
            </a>
          </div>
        </div>
      </div>

      <div class="hero-controls-bar">
        <div class="hero-thumbs">
          ${featured
            .map(
              (item, i) => `
            <button type="button" class="hero-thumb ${i === idx ? 'active' : ''}" data-spot-idx="${i}">
              <img src="${esc(item.posterUrl)}" alt="" />
              <span>${esc(item.title)}</span>
            </button>`
            )
            .join('')}
        </div>
        <div class="hero-nav-arrows">
          <button type="button" class="icon-circle-btn" data-spot-idx="${prevIdx}" aria-label="Previous title">&larr;</button>
          <button type="button" class="icon-circle-btn" data-spot-idx="${nextIdx}" aria-label="Next title">&rarr;</button>
        </div>
      </div>
    `;
  }

  // ---- Views ----
  async function renderHome() {
    updateActiveNav('home');
    const globalInput = document.getElementById('global-search-input');
    if (globalInput) globalInput.value = '';
    const root = document.getElementById('app-root');
    const data = await apiRequest('/api/titles?sort=trending');
    state.titles = data.titles;
    state.facets = data.facets;

    const top10 = data.titles.filter((x) => x.trendingRank !== null).slice(0, 10);
    const newReleases = [...data.titles]
      .filter((x) => x.isNewRelease || String(x.releaseDate).startsWith('2024'))
      .sort((a, b) => String(b.releaseDate).localeCompare(String(a.releaseDate)))
      .slice(0, 8);
    const certified = data.titles.filter((x) => x.certifiedSahi).slice(0, 8);

    const featuredSlugs = ['12th-fail', 'laapataa-ladies', 'maharaja', 'manjummel-boys', 'aavesham'];
    const featured = featuredSlugs.map((sl) => data.titles.find((x) => x.slug === sl)).filter(Boolean);
    const spotlightList = featured.length ? featured : top10.slice(0, 5);
    const polarizing = data.titles.filter((x) => !x.certifiedSahi);
    const langCounts = {};
    for (const item of data.titles) langCounts[item.language] = (langCounts[item.language] || 0) + 1;

    root.innerHTML = `
      <div class="container">
        <section class="hero-marquee" id="hero-marquee">
          ${renderHeroMarquee(spotlightList, state.spotlightIdx % spotlightList.length)}
        </section>

        <nav class="lang-bar" aria-label="Browse by language and format">
          <a href="#/browse" class="chip active">${esc(t('allTitles'))} (${data.titles.length})</a>
          ${data.facets.languages
            .map(
              (lang) =>
                `<a href="#/browse?language=${encodeURIComponent(lang)}" class="chip">${esc(lang)} <span class="chip-native">${esc(LANG_NATIVE_MAP[lang] || '')} &middot; ${langCounts[lang] || 0}</span></a>`
            )
            .join('')}
          <a href="#/browse?type=ott" class="chip">${esc(t('ottSeries'))}</a>
          <a href="#/browse?certified=true" class="chip chip-gold">${iconCertified(16)} ${esc(t('certifiedSahi'))}</a>
        </nav>

        <section class="section">
          <div class="section-header">
            <div>
              <h2 class="section-title">${esc(t('top10Title'))}</h2>
              <p class="section-subtitle">${esc(t('top10Sub'))}</p>
            </div>
            <a href="#/browse" class="section-link">${esc(t('viewAll'))} &rarr;</a>
          </div>
          <div class="top10-rail">
            ${top10.map((item, i) => renderTop10Card(item, i + 1)).join('')}
          </div>
        </section>

        <section class="section">
          <div class="section-header">
            <div>
              <h2 class="section-title">${esc(t('newReleasesTitle'))}</h2>
              <p class="section-subtitle">${esc(t('newReleasesSub'))}</p>
            </div>
            <a href="#/browse?sort=newest" class="section-link">${esc(t('viewAll'))} &rarr;</a>
          </div>
          <div class="card-grid">${newReleases.map(renderCard).join('')}</div>
        </section>

        <section class="section">
          <div class="section-header">
            <div>
              <h2 class="section-title">${esc(t('certifiedTitle'))}</h2>
              <p class="section-subtitle">${esc(t('certifiedSub'))}</p>
            </div>
            <a href="#/browse?certified=true" class="section-link">${esc(t('viewAll'))} &rarr;</a>
          </div>
          <div class="card-grid">${certified.map(renderCard).join('')}</div>
        </section>

        ${
          polarizing.length
            ? `<section class="section" id="polarizing-section">
                <div class="section-header">
                  <div>
                    <h2 class="section-title">${esc(t('polarizingTitle'))}</h2>
                    <p class="section-subtitle">${esc(t('polarizingSub'))}</p>
                  </div>
                  <a href="#/browse?sort=critic" class="section-link">${esc(t('viewAll'))} &rarr;</a>
                </div>
                <div class="split-grid">${polarizing.map(renderSplitCard).join('')}</div>
              </section>`
            : ''
        }
      </div>
    `;

    function setSpotlight(nextIdx) {
      const stage = document.getElementById('hero-marquee');
      if (!stage) return;
      state.spotlightIdx = ((nextIdx % spotlightList.length) + spotlightList.length) % spotlightList.length;
      stage.innerHTML = renderHeroMarquee(spotlightList, state.spotlightIdx);
      bindHeroControls();
    }

    function bindHeroControls() {
      const stage = document.getElementById('hero-marquee');
      if (!stage) return;
      stage.querySelectorAll('[data-spot-idx]').forEach((btn) => {
        btn.addEventListener('click', () => setSpotlight(Number(btn.dataset.spotIdx) || 0));
      });
    }
    bindHeroControls();
    state._setHeroSpotlight = setSpotlight;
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
      ? t('certifiedTitle')
      : state.filters.type === 'ott'
      ? t('navOtt')
      : state.filters.type === 'movie'
      ? t('navMovies')
      : state.filters.language !== 'All'
      ? `${state.filters.language} ${LANG_NATIVE_MAP[state.filters.language] || ''}`
      : t('browseAll');

    root.innerHTML = `
      <div class="container">
        <div class="section-header">
          <div>
            <h1 class="section-title">${esc(heading)}</h1>
            <p class="section-subtitle">${esc(t('top10Sub'))}</p>
          </div>
        </div>

        <section class="filter-panel" aria-label="Catalog filters">
          <div class="chip-row" role="group" aria-label="Language filter">
            ${['All', ...data.facets.languages]
              .map(
                (lang) =>
                  `<button type="button" class="chip ${state.filters.language.toLowerCase() === lang.toLowerCase() ? 'active' : ''}" data-lang="${esc(lang)}">${esc(lang === 'All' ? t('all') : lang)}${LANG_NATIVE_MAP[lang] ? ` <span class="chip-native">${esc(LANG_NATIVE_MAP[lang])}</span>` : ''}</button>`
              )
              .join('')}
          </div>

          <div class="filter-controls">
            <input type="search" id="browse-search" placeholder="${esc(t('searchPlaceholder'))}" value="${esc(state.filters.q)}" aria-label="Filter text" />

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
              <option value="critic" ${state.filters.sort === 'critic' ? 'selected' : ''}>Sort: Sahi-Meter %</option>
              <option value="audience" ${state.filters.sort === 'audience' ? 'selected' : ''}>Sort: Janta-Meter %</option>
              <option value="newest" ${state.filters.sort === 'newest' ? 'selected' : ''}>Sort: Newest</option>
              <option value="title" ${state.filters.sort === 'title' ? 'selected' : ''}>Sort: A–Z</option>
            </select>

            <label class="toggle-label">
              <input type="checkbox" id="filter-certified" ${state.filters.certified ? 'checked' : ''} />
              ${iconCertified(16)} ${esc(t('certifiedSahi'))}
            </label>

            ${
              state.filters.q || state.filters.language !== 'All' || state.filters.genre !== 'All' || state.filters.type !== 'All' || state.filters.certified
                ? `<button type="button" class="btn btn-outline btn-sm" id="inline-clear-filters">Clear Filters</button>`
                : ''
            }

            <span class="result-count">${data.total} ${data.total === 1 ? 'title' : 'titles'}</span>
          </div>
        </section>

        ${
          data.titles.length
            ? `<div class="card-grid" id="browse-grid">${data.titles.map(renderCard).join('')}</div>`
            : `<div class="empty-state">
                 <h3>No titles match those filters</h3>
                 <p>Try clearing your search or switching languages.</p>
                 <button type="button" class="btn btn-brand btn-sm" id="reset-filters-btn">Reset Filters</button>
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
    const inlineClear = document.getElementById('inline-clear-filters');
    if (inlineClear) inlineClear.addEventListener('click', () => { window.location.hash = '#/browse'; });
  }

  async function renderTitleDetail(slug) {
    updateActiveNav('');
    const root = document.getElementById('app-root');
    let data;
    try {
      data = await apiRequest(`/api/titles/${encodeURIComponent(slug)}`);
    } catch {
      root.innerHTML = `<div class="container"><div class="empty-state"><h2>Title not found</h2><a href="#/" class="btn btn-brand btn-sm">Back to Home</a></div></div>`;
      return;
    }

    const { title: item, criticReviews, audienceReviews } = data;
    let currentAudienceReviews = audienceReviews;
    const myReview = state.user ? currentAudienceReviews.find((r) => r.username === state.user.username) : null;
    state.selectedVerdict = myReview ? myReview.verdict : 'sahi';
    state.reviewFilter = { critic: 'all', audience: 'all' };

    const cVerdictText = item.criticVerdict === 'sahi' ? `${t('sahi')} (Fresh)` : `${t('nahi')} (Rotten)`;
    const aVerdictText = item.audienceVerdict === 'sahi' ? `${t('sahi')} (Fresh)` : `${t('nahi')} (Rotten)`;
    const showNativePrimary = state.uiLang !== 'en' && item.nativeTitle;

    const castProfiles = (item.castProfiles && item.castProfiles.length)
      ? item.castProfiles
      : [
          { name: item.director, role: item.type === 'ott' ? 'Creator' : 'Director', photoUrl: null },
          ...(item.cast || []).map((name) => ({ name, role: 'Cast', photoUrl: null })),
        ];

    if (!state.titles.length) {
      try {
        const allResp = await apiRequest('/api/titles?sort=trending');
        state.titles = allResp.titles || [];
      } catch { /* ignore */ }
    }
    const relatedTitles = state.titles
      .filter((other) => other.slug !== item.slug)
      .map((other) => {
        let score = 0;
        if (other.language === item.language) score += 3;
        if (other.type === item.type) score += 1;
        const sharedGenres = (other.genres || []).filter((g) => (item.genres || []).includes(g)).length;
        score += sharedGenres * 2;
        const sharedCast = (other.cast || []).filter((c) => (item.cast || []).includes(c)).length;
        score += sharedCast * 4;
        if (other.certifiedSahi) score += 0.5;
        return { other, score };
      })
      .sort((a, b) => b.score - a.score || (b.other.criticScore || 0) - (a.other.criticScore || 0))
      .slice(0, 4)
      .map((x) => x.other);

    const redditPulse = Array.isArray(item.redditPulse) ? item.redditPulse : [];

    function renderCriticList(filter) {
      const list = filter === 'all' ? criticReviews : criticReviews.filter((r) => r.verdict === filter);
      if (!list.length) return '<div class="empty-state">No critic reviews in this filter.</div>';
      return list
        .map(
          (r) => `
          <div class="review-item ${r.verified ? 'verified-press' : ''}">
            <div class="review-head">
              <div>
                <div class="review-author">${esc(r.author)}</div>
                <div class="review-outlet">${esc(r.outlet)} &middot; ${esc(formatDate(r.createdAt))}</div>
              </div>
              <span class="pill ${r.verdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${r.verdict === 'sahi' ? `${iconSahi(14)} ${esc(t('sahi'))}` : `${iconNahi(14)} ${esc(t('nahi'))}`}</span>
            </div>
            <p class="review-text">&ldquo;${esc(r.text)}&rdquo;</p>
            <div class="review-foot">
              <div class="chip-row">
                ${r.rating ? `<span class="review-rating-tag">Score: ${esc(r.rating)}</span>` : ''}
                ${r.verified ? `<span class="pill pill-verified">${esc(t('verifiedPress'))}</span>` : ''}
              </div>
              ${
                r.sourceUrl
                  ? `<a href="${esc(r.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="external-source-link">${esc(t('readFullReview'))} ${iconExternal(12)}</a>`
                  : ''
              }
            </div>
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
              <span class="pill ${r.verdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${r.verdict === 'sahi' ? `${iconAudience('sahi', 14)} ${esc(t('sahi'))}` : `${iconAudience('nahi', 14)} ${esc(t('nahi'))}`}</span>
            </div>
            <p class="review-text">${esc(r.text)}</p>
          </div>`
        )
        .join('');
    }

    root.innerHTML = `
      <div class="container">
        <a href="#/browse" class="back-link">&larr; ${esc(t('backToCatalog'))}</a>

        <article class="detail-banner">
          <div class="detail-banner-bg" style="background-image:url('${esc(item.posterUrl)}')"></div>
          <div class="detail-banner-scrim"></div>
          <div class="detail-hero">
            <div class="detail-poster">
              <img src="${esc(item.posterUrl)}" alt="${esc(item.title)} poster" />
              ${item.certifiedSahi ? `<span class="fan-cert-overlay">${iconCertified(38)}</span>` : ''}
            </div>

            <div>
              <div class="detail-badges">
                <span class="pill pill-dark">${esc(item.language)} (${esc(item.nativeScript)})</span>
                <span class="pill pill-dark">${item.type === 'ott' ? esc(t('ottSeries')) : esc(t('featureFilm'))}</span>
                ${item.certifiedSahi ? `<span class="pill pill-certified" data-testid="certified-badge">${iconCertified(16)} ${esc(t('certifiedSahi'))}</span>` : ''}
              </div>

              ${item.nativeTitle ? `<div class="detail-native">${esc(showNativePrimary ? item.title : item.nativeTitle)}</div>` : ''}
              <h1 class="detail-title">${esc(showNativePrimary ? item.nativeTitle : item.title)}</h1>
              <div class="detail-submeta">
                <span>${esc(formatDate(item.releaseDate))} &middot; ${esc(item.runtime)}</span>
                ${(item.genres || []).map((g) => `<a href="#/browse?genre=${encodeURIComponent(g)}" class="genre-pill">${esc(g)}</a>`).join('')}
              </div>

              <div class="detail-action-row">
                <button type="button" class="btn btn-brand btn-sm" id="jump-rate-btn">${esc(t('rateNowBtn'))}</button>
                <button type="button" class="btn btn-outline btn-sm" id="share-title-btn">${esc(t('shareBtn'))}</button>
              </div>

              ${
                item.consensus
                  ? `<div class="consensus-box">
                       <div class="consensus-label">${esc(t('criticsConsensus'))}</div>
                       <p class="consensus-text">${esc(item.consensus)}</p>
                     </div>`
                  : ''
              }

              <p class="detail-synopsis">${esc(item.synopsis)}</p>

              <div class="scoreboard">
                <div class="meter-box">
                  <div class="meter-header">
                    <span class="meter-label">${esc(t('sahiMeter'))}</span>
                    <span class="pill ${item.criticVerdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${esc(cVerdictText)}</span>
                  </div>
                  <div class="meter-value ${esc(item.criticVerdict)}" id="critic-score-value">
                    ${item.criticVerdict === 'sahi' ? iconSahi(30) : iconNahi(30)}
                    <span>${item.criticScore ?? '—'}%</span>
                  </div>
                  <div class="meter-bar"><div class="meter-fill ${esc(item.criticVerdict)}" style="width:${item.criticScore ?? 0}%"></div></div>
                  <div class="meter-sub">${item.criticSahiCount} ${esc(t('sahi'))} / ${item.criticReviewCount} ${esc(t('critics'))}${item.certifiedSahi ? ` &middot; ${esc(t('certifiedSahi'))}` : ''}</div>
                </div>

                <div class="meter-box">
                  <div class="meter-header">
                    <span class="meter-label">${esc(t('jantaMeter'))}</span>
                    <span class="pill ${item.audienceVerdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}" id="audience-verdict-pill">${esc(aVerdictText)}</span>
                  </div>
                  <div class="meter-value ${esc(item.audienceVerdict)}" id="audience-score-value">
                    ${iconAudience(item.audienceVerdict, 30)}
                    <span>${item.audienceScore ?? '—'}%</span>
                  </div>
                  <div class="meter-bar"><div class="meter-fill ${esc(item.audienceVerdict)}" id="audience-meter-fill" style="width:${item.audienceScore ?? 0}%"></div></div>
                  <div class="meter-sub" id="audience-score-sub">${item.audienceSahiCount} ${esc(t('sahi'))} / ${item.audienceReviewCount} ${esc(t('janta'))}</div>
                </div>
              </div>

              <div class="detail-facts">
                <div><span class="fact-label">${esc(t('directorCreator'))}</span>${esc(item.director)}</div>
                <div><span class="fact-label">${esc(t('language'))}</span>${esc(item.language)}</div>
                <div><span class="fact-label">${esc(t('releaseDate'))}</span>${esc(formatDate(item.releaseDate))}</div>
                <div><span class="fact-label">${esc(t('whereToWatch'))}</span>${esc(item.platform)}</div>
              </div>
            </div>
          </div>
        </article>

        <section class="cast-section" aria-label="Cast and Crew">
          <div class="section-header">
            <h2 class="section-title">${esc(t('castCrew'))}</h2>
          </div>
          <div class="cast-grid">
            ${castProfiles
              .map(
                (p) => `
              <a href="#/browse?q=${encodeURIComponent(p.name)}" class="cast-card" title="See titles with ${esc(p.name)}">
                ${
                  p.photoUrl
                    ? `<img class="cast-avatar" src="${esc(p.photoUrl)}" alt="${esc(p.name)}" loading="lazy" />`
                    : `<div class="cast-initials" aria-hidden="true">${esc(initialsOf(p.name))}</div>`
                }
                <div class="cast-name">${esc(p.name)}</div>
                <div class="cast-role">${esc(p.role)}</div>
              </a>`
              )
              .join('')}
          </div>
        </section>

        ${
          redditPulse.length
            ? `<section class="reddit-panel" aria-label="Reddit Community Pulse">
                <div class="panel-head" style="margin-bottom:4px;">
                  <h2>${iconReddit(20)} ${esc(t('redditPulseTitle'))}</h2>
                  <span class="pill pill-dark">${redditPulse.length} ${redditPulse.length === 1 ? 'Community Board' : 'Community Boards'}</span>
                </div>
                <p class="section-subtitle" style="margin:0;">${esc(t('redditPulseSub'))}</p>
                <div class="reddit-grid">
                  ${redditPulse
                    .map(
                      (rp) => `
                    <div class="reddit-card">
                      <div class="reddit-head">
                        <span class="subreddit-badge">${iconReddit(15)} ${esc(rp.subreddit)}</span>
                        <span class="pill ${rp.sentiment === 'sahi' ? 'pill-sahi' : rp.sentiment === 'nahi' ? 'pill-nahi' : 'pill-mixed'}">${esc(rp.tag)}</span>
                      </div>
                      <p class="reddit-summary">${esc(rp.summary)}</p>
                      <a href="${esc(rp.url)}" target="_blank" rel="noopener noreferrer" class="external-source-link">${esc(t('openThread'))} ${iconExternal(12)}</a>
                    </div>`
                    )
                    .join('')}
                </div>
              </section>`
            : ''
        }

        <section class="panel" id="rate-panel">
          <div class="panel-head">
            <h2>${myReview ? esc(t('updateRating')) : esc(t('rateThisTitle'))}</h2>
          </div>
          ${
            state.user
              ? `<form id="review-form">
                  <div class="verdict-picker">
                    <button type="button" class="verdict-option ${state.selectedVerdict === 'sahi' ? 'selected-sahi' : ''}" data-verdict="sahi">
                      ${iconSahi(24)}
                      <span>${esc(t('sahi').toUpperCase())}<small>${esc(t('sahiDesc'))}</small></span>
                    </button>
                    <button type="button" class="verdict-option ${state.selectedVerdict === 'nahi' ? 'selected-nahi' : ''}" data-verdict="nahi">
                      ${iconNahi(24)}
                      <span>${esc(t('nahi').toUpperCase())}<small>${esc(t('nahiDesc'))}</small></span>
                    </button>
                  </div>
                  <label class="sr-only" for="review-text-input">Short review</label>
                  <textarea id="review-text-input" class="review-textarea" maxlength="500" placeholder="Share your take on ${esc(item.title)} (optional, up to 500 characters)...">${esc(myReview ? myReview.text : '')}</textarea>
                  <div class="review-form-actions">
                    <div class="chip-row">
                      <button type="submit" class="btn btn-brand">${myReview ? esc(t('saveChanges')) : esc(t('submitRating'))}</button>
                      ${myReview ? `<button type="button" class="btn btn-outline" id="delete-review-btn" data-id="${esc(myReview.id)}">${esc(t('deleteReview'))}</button>` : ''}
                    </div>
                    <span class="review-outlet">Signed in as <strong>${esc(state.user.displayName)}</strong> (@${esc(state.user.username)})</span>
                  </div>
                </form>`
              : `<p style="margin:0 0 14px;color:var(--muted);font-size:0.9rem;">Sign in or try the instant demo account to mark <strong>${esc(item.title)}</strong> as Sahi or Nahi and recalculate the live Janta-Meter.</p>
                 <div class="chip-row">
                   <button type="button" class="btn btn-brand" id="inline-demo-signin-btn">${esc(t('tryDemo'))}</button>
                   <button type="button" class="btn btn-outline" id="inline-signin-btn">${esc(t('signIn'))}</button>
                   <button type="button" class="btn btn-outline" id="inline-register-btn">${esc(t('join'))}</button>
                 </div>`
          }
        </section>

        <div class="detail-grid">
          <section class="panel">
            <div class="panel-head">
              <h2>${esc(t('criticReviews'))} (${criticReviews.length})</h2>
              <div class="chip-row" id="critic-filter-tabs">
                <button type="button" class="chip active" data-cf="all">${esc(t('all'))}</button>
                <button type="button" class="chip" data-cf="sahi">${esc(t('sahi'))}</button>
                <button type="button" class="chip" data-cf="nahi">${esc(t('nahi'))}</button>
              </div>
            </div>
            <div class="review-list" id="critic-reviews-list">${renderCriticList('all')}</div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2>${esc(t('audienceReviews'))} (<span id="audience-count-heading">${currentAudienceReviews.length}</span>)</h2>
              <div class="chip-row" id="audience-filter-tabs">
                <button type="button" class="chip active" data-af="all">${esc(t('all'))}</button>
                <button type="button" class="chip" data-af="sahi">${esc(t('sahi'))}</button>
                <button type="button" class="chip" data-af="nahi">${esc(t('nahi'))}</button>
              </div>
            </div>
            <div class="review-list" id="audience-reviews-list">${renderAudienceList(currentAudienceReviews, 'all')}</div>
          </section>
        </div>

        ${
          relatedTitles.length
            ? `<section class="section" style="margin-top:26px;">
                <div class="section-header">
                  <div>
                    <h2 class="section-title">${esc(t('moreLikeThis'))}</h2>
                    <p class="section-subtitle">${esc(t('moreLikeThisSub'))}</p>
                  </div>
                  <a href="#/browse?language=${encodeURIComponent(item.language)}" class="section-link">${esc(item.language)} &rarr;</a>
                </div>
                <div class="card-grid">${relatedTitles.map(renderCard).join('')}</div>
              </section>`
            : ''
        }
      </div>
    `;

    const jumpRateBtn = document.getElementById('jump-rate-btn');
    if (jumpRateBtn) {
      jumpRateBtn.addEventListener('click', () => {
        const panel = document.getElementById('rate-panel');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    const shareTitleBtn = document.getElementById('share-title-btn');
    if (shareTitleBtn) {
      shareTitleBtn.addEventListener('click', async () => {
        const shareUrl = `${window.location.origin}/#/title/${encodeURIComponent(item.slug)}`;
        try {
          await navigator.clipboard.writeText(shareUrl);
          showToast(`Copied link for ${item.title}`);
        } catch {
          showToast(shareUrl);
        }
      });
    }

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
      valEl.innerHTML = `${iconAudience(updatedTitle.audienceVerdict, 30)}<span>${updatedTitle.audienceScore ?? '—'}%</span>`;
      pillEl.className = `pill ${updatedTitle.audienceVerdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}`;
      pillEl.textContent = updatedTitle.audienceVerdict === 'sahi' ? `${t('sahi')} (Fresh)` : `${t('nahi')} (Rotten)`;
      fillEl.className = `meter-fill ${updatedTitle.audienceVerdict}`;
      fillEl.style.width = `${updatedTitle.audienceScore ?? 0}%`;
      subEl.textContent = `${updatedTitle.audienceSahiCount} ${t('sahi')} / ${updatedTitle.audienceReviewCount} ${t('janta')}`;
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
          const resp = await apiRequest(`/api/titles/${encodeURIComponent(item.slug)}/reviews`, {
            method: 'POST',
            body: JSON.stringify({ verdict: state.selectedVerdict, text }),
          });
          applyUpdatedAudience(resp.title, resp.audienceReviews);
          showToast(`Saved ${state.selectedVerdict === 'sahi' ? 'Sahi' : 'Nahi'} rating — Janta-Meter is now ${resp.title.audienceScore}%`);
          await refreshAuth();
          await renderTitleDetail(item.slug);
        } catch (err) {
          showToast(err.message || 'Could not save review');
        }
      });

      const delBtn = document.getElementById('delete-review-btn');
      if (delBtn) {
        delBtn.addEventListener('click', async () => {
          try {
            const resp = await apiRequest(`/api/titles/${encodeURIComponent(item.slug)}/reviews/${encodeURIComponent(delBtn.dataset.id)}`, { method: 'DELETE' });
            applyUpdatedAudience(resp.title, resp.audienceReviews);
            showToast('Your review was deleted.');
            await refreshAuth();
            await renderTitleDetail(item.slug);
          } catch (err) {
            showToast(err.message || 'Could not delete review');
          }
        });
      }
    }
  }

  // ---- Modals ----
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
      hint.textContent = 'Rate Indian movies and OTT shows as Sahi or Nahi and update live Janta-Meter scores.';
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
                      <span class="pill ${r.verdict === 'sahi' ? 'pill-sahi' : 'pill-nahi'}">${r.verdict === 'sahi' ? `${iconSahi(14)} ${esc(t('sahi'))}` : `${iconNahi(14)} ${esc(t('nahi'))}`}</span>
                    </div>
                    <p class="review-text">${esc(r.text)}</p>
                  </a>`
                )
                .join('')
            : '<div class="empty-state">You have not rated any titles yet. Open any movie or OTT show to cast your Sahi or Nahi verdict.</div>'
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
                (item) => `
              <a href="#/title/${encodeURIComponent(item.slug)}" class="search-item">
                <img src="${esc(item.posterUrl)}" alt="" />
                <div class="search-item-info">
                  <div class="search-item-title">${esc(item.title)} ${item.nativeTitle ? `<span class="search-item-meta">&middot; ${esc(item.nativeTitle)}</span>` : ''}</div>
                  <div class="search-item-meta">${esc(item.language)} &middot; ${item.type === 'ott' ? 'OTT' : 'Film'} &middot; ${esc(String(item.releaseDate).slice(0, 4))}</div>
                </div>
                <span class="search-item-score">${item.criticVerdict === 'sahi' ? iconSahi(15) : iconNahi(15)} ${item.criticScore}%</span>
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

    const langSelect = document.getElementById('ui-lang-select');
    if (langSelect) {
      langSelect.value = state.uiLang;
      langSelect.addEventListener('change', async () => {
        state.uiLang = langSelect.value || 'en';
        localStorage.setItem(UI_LANG_KEY, state.uiLang);
        applyStaticTranslations();
        renderAuthControls();
        await route();
        const chosen = (I18N.UI_LANGS || []).find((x) => x.code === state.uiLang);
        showToast(`Language switched to ${chosen ? chosen.native : state.uiLang}`);
      });
    }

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

    const howModal = document.getElementById('how-modal');
    const openHowBtn = document.getElementById('open-how-btn');
    const closeHowBtn = document.getElementById('how-modal-close');
    if (openHowBtn && howModal) {
      openHowBtn.addEventListener('click', () => howModal.classList.remove('hidden'));
      closeHowBtn.addEventListener('click', () => howModal.classList.add('hidden'));
      howModal.addEventListener('click', (e) => {
        if (e.target.id === 'how-modal') howModal.classList.add('hidden');
      });
    }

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

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAuthModal();
        document.getElementById('profile-modal').classList.add('hidden');
        const hm = document.getElementById('how-modal');
        if (hm) hm.classList.add('hidden');
        document.getElementById('search-dropdown').classList.add('hidden');
        return;
      }
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === '/') {
        e.preventDefault();
        const input = document.getElementById('global-search-input');
        if (input) input.focus();
      } else if (e.key === 'ArrowRight' && document.getElementById('hero-marquee') && state._setHeroSpotlight) {
        state._setHeroSpotlight(state.spotlightIdx + 1);
      } else if (e.key === 'ArrowLeft' && document.getElementById('hero-marquee') && state._setHeroSpotlight) {
        state._setHeroSpotlight(state.spotlightIdx - 1);
      }
    });
  }

  async function boot() {
    applyStaticTranslations();
    initEvents();
    await refreshAuth();
    await route();
  }

  boot();
})();
