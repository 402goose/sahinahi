'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { buildSeedState } = require('../data/seed');
const { renderPosterSvg } = require('../lib/posters');

const seed = buildSeedState();
const postersDir = path.join(__dirname, '..', 'public', 'posters');
fs.mkdirSync(postersDir, { recursive: true });

for (const title of seed.titles) {
  const svg = renderPosterSvg(title);
  fs.writeFileSync(path.join(postersDir, `${title.slug}.svg`), svg, 'utf8');
}

const outPath = path.join(__dirname, '..', 'public', 'static-data.js');
const content = `// Auto-generated static fallback seed for SahiNahi (zero-backend static hosting support)
window.SAHINAHI_SEED = ${JSON.stringify(seed)};
`;
fs.writeFileSync(outPath, content, 'utf8');
console.log(`Generated ${seed.titles.length} static SVG posters and public/static-data.js (${Buffer.byteLength(content)} bytes).`);
