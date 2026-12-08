# SahiNahi

**Live App:** https://sahinahi-app.fly.dev  
**Source Repository:** https://github.com/402goose/sahinahi

**SahiNahi** is an Indian movie and OTT review aggregator inspired by Rotten Tomatoes, where **Sahi** means fresh (positive) and **Nahi** means rotten (negative). Every title’s Critic and Audience score is the percentage of **Sahi** reviews.

## Features

- **22 Seeded Real Indian Titles** (17 movies + 5 OTT shows) spanning 7 Indian languages: **Hindi (7), Tamil (4), Malayalam (3), Telugu (2), Kannada (2), Bengali (2), and Marathi (2)**, with 159 critic reviews and 103 initial audience ratings.
- **Homepage**: Hero spotlight, **Trending Now**, **New Releases**, and **Certified Sahi** showcases.
- **Title Detail Pages**: Bespoke lightweight theatrical SVG poster, cast, director/creator, language (with native script), release date, runtime/seasons, streaming/theatrical availability, **Critic Sahi%**, **Audience Sahi%**, and full critic + audience review lists.
- **Search & Multi-Facet Filters**: Search by title, cast, director, language, or genre; filter by language pills, genre, format (Movies / OTT Shows), Certified Sahi status, and sort order.
- **User Accounts & Live Ratings**: Register or sign in (salted `scrypt` password hashing + HttpOnly session cookies) to rate any title **Sahi** or **Nahi** with a short review (up to 500 characters), edit or delete your review, and immediately update the live **Audience Sahi%**.
- **Certified Sahi Badge**: Automatically awarded **only** when a title achieves **≥ 75% Critic Sahi** across **at least 6 critic reviews** (explicitly excluding titles below 75% such as *Kalki 2898 AD* [71%] and *Heeramandi* [67%], titles with fewer than 6 critic reviews such as *Kerala Crime Files* [80% across 5 critics], and Nahi titles such as *Indian 2* [33%] and *Adipurush* [17%]).
- **Responsive Mobile & Desktop UI**: Mobile-first breakpoints (`900px`, `680px`, `420px`) with zero external build/CDN dependencies.
- **Dual Deployment Support**: Runs as a zero-dependency Node.js full-stack server (`server.js`) with JSON persistence, and also includes a prebuilt static fallback (`public/`) for instant static hosting (Vercel, Netlify, Cloudflare Pages, GitHub Pages) backed by `localStorage`.

## Quick Start

Requires **Node.js ≥ 20** (no `npm install` needed — zero third-party runtime dependencies).

```bash
# Start full-stack server on http://localhost:3000
npm start

# Run automated API, scoring, auth, badge, and asset tests
npm test

# Rebuild static fallback assets in public/ (posters + static-data.js)
npm run build:static
```

### Demo Account

- **Username**: `cinephile`
- **Password**: `sahi123`

You can also register any new account directly from the **Join** / **Create Account** modal.

## Scoring & Badge Rules

| Metric | Rule |
| --- | --- |
| **Sahi (Fresh)** | Score ≥ 60% Sahi reviews |
| **Nahi (Rotten)** | Score < 60% Sahi reviews |
| **Certified Sahi (`★`)** | Critic Sahi% ≥ 75% **and** Critic review count ≥ 6 |

## Project Structure

- `server.js` — Zero-dependency Node.js HTTP server, REST API, session auth, JSON persistence, and static file server.
- `lib/scoring.js` — Shared Critic/Audience Sahi% calculation, Certified Sahi badge eligibility, and filter/sort logic.
- `lib/posters.js` — Lightweight (<3 KB) SVG poster generator with Indian cinema motifs and native language scripts.
- `data/seed.js` — 22 seeded real Indian movies and OTT shows with critic and audience reviews.
- `public/` — Responsive frontend (`index.html`, `styles.css`, `app.js`, prebuilt `static-data.js`, and `posters/*.svg`).
- `scripts/build-static-seed.js` — Generates `public/posters/*.svg` and `public/static-data.js`.
- `tests/sahinahi.test.js` — Automated end-to-end verification suite using `node:test`.

## Deploying

- **Node.js host (Render / Railway / Fly.io)**: Start command `npm start` (honors `process.env.PORT`).
- **Static host (Vercel / Netlify / Cloudflare Pages / GitHub Pages)**: Deploy the `public/` directory directly; `app.js` automatically detects static hosting and uses `public/static-data.js` + `localStorage`.
