# SahiNahi — Indian Cinema & OTT Review Aggregator

**Live App:** https://sahinahi-app.fly.dev  
**Source Repository:** https://github.com/402goose/sahinahi

**SahiNahi** (*सही · नहीं*) is an Indian movie and OTT review aggregator inspired by Rotten Tomatoes, where **Sahi** means fresh (positive) and **Nahi** means rotten (negative). Every title tracks both its **Sahi-Meter** (published Indian film critics) and **Janta-Meter** (live user ratings), alongside aggregated Indian Reddit community discussions and native-script localization across 8 languages.

## Highlights

- **22 Real Indian Titles (17 Feature Films + 5 OTT Series)** spanning all **7 major languages**: Hindi (7), Tamil (4), Malayalam (3), Telugu (2), Kannada (2), Bengali (2), and Marathi (2), complete with **22 real official posters** and **85 bundled actor & director headshots**.
- **Real Indian Press Attribution & Reddit Community Pulse**: **159 critic reviews** referencing real Indian outlets (*The Indian Express*, *The Hindu*, *Hindustan Times*, *Galatta Plus / Baradwaj Rangan*, *The New Indian Express*, *Scroll.in*, *NDTV*, *The Times of India*, *Film Companion*, *The News Minute*, *RogerEbert.com*) with `Verified Press` badges and clickable `Read full review` links on every title, plus aggregated discussions from `r/IndianCinema`, `r/bollywood`, `r/MalayalamMovies`, `r/kollywood`, `r/tollywood`, `r/ChitraLoka`, `r/kolkata`, `r/marathi`, and `r/IndianOTTbestof`.
- **Live 8-Language UI Toggle (`EN` / `हिन्दी` / `தமிழ்` / `తెలుగు` / `മലയാളം` / `ಕನ್ನಡ` / `বাংলা` / `मराठी`)**: Switch interface labels, meters, and native-script titles (`12वीं फेल`, `लापता लेडीज़`, `மகாராஜா`, `മഞ്ഞുമ്മൽ ബോയ്സ്`, `కల్కి 2898 AD`, etc.) in real time, and search in English or regional scripts.
- **Homepage Experience**: 3D stacked poster-fan **Now Showing** hero marquee, **Top 10 in India** giant outlined rank rail, **New Releases**, **Certified Sahi** showcase, and a **Sahi vs. Nahi — Critics & Janta Split** showcase demonstrating Nahi verdicts and strict Certified Sahi boundary thresholds.
- **Rich Title Pages & Seamless Discovery**: Full poster + blurred backdrop, Critics Consensus, dual **Sahi-Meter** & **Janta-Meter**, clickable **Cast & Crew** photo profiles, clickable genre pills, Reddit Community Pulse cards, filterable Critic & Janta reviews, **More Like This** recommendations, and 1-click **Share** & **Cast Your Verdict** flows.
- **User Accounts & Instant Demo Mode**: Full signup/login (`scrypt` salted password hashing + HttpOnly session cookies) plus 1-click `@cinephile` demo sign-in (`cinephile` / `sahi123`). Signed-in users can rate any title **Sahi** or **Nahi** with a short review (up to 500 characters), edit or delete their review, and watch the **Janta-Meter** update immediately.
- **Strict Certified Sahi (`स`) Wax Seal**: Awarded **only** when a title achieves **≥ 75% Critic Sahi** across **at least 6 critic reviews** (explicitly excluding titles under 75% like *Kalki 2898 AD* [71%] and *Heeramandi* [67%], titles with fewer than 6 critics like *Kerala Crime Files* [80% / 5 critics], and Nahi titles like *Indian 2* [33%] and *Adipurush* [17%]).
- **Responsive Mobile & Desktop + Dual Hosting**: Zero-overflow mobile (`390px`), tablet, and desktop layouts; zero third-party runtime dependencies; runs as a Node.js full-stack server (`server.js`) or static fallback (`public/` + `localStorage`).

## Quick Start

Requires **Node.js ≥ 20** (zero `npm install` dependencies required).

```bash
# Start full-stack server on http://localhost:3000
npm start

# Run automated API, scoring, Certified Sahi boundary, auth, and asset tests
npm test

# Rebuild static fallback seed in public/static-data.js
npm run build:static
```

### Demo Account

- **Username:** `cinephile`
- **Password:** `sahi123`
- Or click **Instant Demo (`@cinephile`)** on any title page or in the Sign In modal, or create a new account under **Join**.

## Scoring & Badge Rules

| Metric | Rule |
| --- | --- |
| **Sahi (Fresh)** | Score ≥ 60% Sahi reviews |
| **Nahi (Rotten)** | Score < 60% Sahi reviews |
| **Certified Sahi (`स`)** | Critic Sahi% ≥ 75% **and** Critic review count ≥ 6 |

## Project Structure

- `server.js` — Zero-dependency Node.js HTTP server, REST API, session auth, JSON persistence, and static file server.
- `lib/scoring.js` — Shared Sahi-Meter / Janta-Meter math, Certified Sahi gating, and multi-facet search/filter/sort engine.
- `data/seed.js`, `data/real-reviews.js`, `data/consensus.js`, `data/cast-photos.json` — 22 Indian titles, native-script titles, verified press reviews, Reddit pulse, and cast headshots.
- `public/` — Responsive frontend (`index.html`, `styles.css`, `app.js`, `i18n.js`, `static-data.js`, `posters/*.jpg`, `cast/*.jpg`).
- `tests/sahinahi.test.js` — End-to-end automated test suite (`node:test`).
