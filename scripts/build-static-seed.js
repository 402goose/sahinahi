'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { buildSeedState } = require('../data/seed');
const { renderPosterSvg } = require('../lib/posters');

const seed = buildSeedState();
const postersDir = path.join(__dirname, '..', 'public', 'posters');
const castPhotosFile = path.join(__dirname, '..', 'data', 'cast-photos.json');
const castPhotos = fs.existsSync(castPhotosFile) ? JSON.parse(fs.readFileSync(castPhotosFile, 'utf8')) : {};
fs.mkdirSync(postersDir, { recursive: true });

for (const title of seed.titles) {
  const svg = renderPosterSvg(title);
  fs.writeFileSync(path.join(postersDir, `${title.slug}.svg`), svg, 'utf8');
  const jpgExists = fs.existsSync(path.join(postersDir, `${title.slug}.jpg`));
  title.posterUrl = jpgExists ? `/posters/${title.slug}.jpg` : `/posters/${title.slug}.svg`;
  const directors = String(title.director || '').split(/[,&]/).map((s) => s.trim()).filter(Boolean);
  title.castProfiles = [
    ...directors.map((name) => ({ name, role: title.type === 'ott' ? 'Creator' : 'Director', photoUrl: castPhotos[name] || null })),
    ...(title.cast || []).map((name) => ({ name, role: 'Cast', photoUrl: castPhotos[name] || null })),
  ];
}

const outPath = path.join(__dirname, '..', 'public', 'static-data.js');
const content = `// Auto-generated static fallback seed for SahiNahi (zero-backend static hosting support)
window.SAHINAHI_SEED = ${JSON.stringify(seed)};
`;
fs.writeFileSync(outPath, content, 'utf8');
console.log(`Generated ${seed.titles.length} static SVG posters and public/static-data.js (${Buffer.byteLength(content)} bytes).`);
