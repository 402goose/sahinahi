'use strict';

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapTitle(title, maxChars = 15) {
  const words = String(title).split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + ' ' + word).length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function motifMarkup(motif, accent) {
  switch (motif) {
    case 'mandala':
      return `
        <circle cx="150" cy="175" r="88" fill="none" stroke="${accent}" stroke-opacity="0.24" stroke-width="1.5" stroke-dasharray="5 5"/>
        <circle cx="150" cy="175" r="64" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5"/>
        <polygon points="150,95 178,150 230,175 178,200 150,255 122,200 70,175 122,150" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.4"/>`;
    case 'arch':
      return `
        <path d="M55,330 L55,155 Q55,78 150,62 Q245,78 245,155 L245,330" fill="none" stroke="${accent}" stroke-opacity="0.36" stroke-width="2"/>
        <path d="M72,330 L72,162 Q72,96 150,82 Q228,96 228,162 L228,330" fill="${accent}" fill-opacity="0.08" stroke="${accent}" stroke-opacity="0.22" stroke-width="1"/>`;
    case 'waves':
      return `
        <path d="M0,210 Q75,165 150,210 T300,210 L300,320 L0,320 Z" fill="${accent}" fill-opacity="0.12"/>
        <path d="M0,245 Q75,205 150,245 T300,245" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
        <circle cx="220" cy="122" r="36" fill="${accent}" fill-opacity="0.18"/>`;
    case 'noir':
      return `
        <line x1="0" y1="80" x2="300" y2="230" stroke="${accent}" stroke-opacity="0.16" stroke-width="24"/>
        <line x1="0" y1="140" x2="300" y2="290" stroke="${accent}" stroke-opacity="0.1" stroke-width="12"/>
        <rect x="28" y="60" width="244" height="330" fill="none" stroke="${accent}" stroke-opacity="0.25" stroke-width="1.2"/>`;
    case 'neon':
      return `
        <rect x="36" y="74" width="228" height="190" rx="14" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>
        <circle cx="150" cy="168" r="56" fill="${accent}" fill-opacity="0.16"/>
        <path d="M90,215 L150,112 L210,215 Z" fill="none" stroke="${accent}" stroke-opacity="0.5" stroke-width="2"/>`;
    default: // sunburst
      return `
        <circle cx="150" cy="165" r="78" fill="${accent}" fill-opacity="0.14"/>
        <circle cx="150" cy="165" r="46" fill="${accent}" fill-opacity="0.22"/>
        <g stroke="${accent}" stroke-opacity="0.28" stroke-width="1.5">
          <line x1="150" y1="62" x2="150" y2="96"/>
          <line x1="150" y1="234" x2="150" y2="268"/>
          <line x1="48" y1="165" x2="82" y2="165"/>
          <line x1="218" y1="165" x2="252" y2="165"/>
          <line x1="78" y1="93" x2="104" y2="119"/>
          <line x1="196" y1="211" x2="222" y2="237"/>
          <line x1="222" y1="93" x2="196" y2="119"/>
          <line x1="104" y1="211" x2="78" y2="237"/>
        </g>`;
  }
}

function renderPosterSvg(titleObj) {
  const { bg1 = '#1E293B', bg2 = '#0F172A', accent = '#F59E0B', motif = 'sunburst' } = titleObj.poster || {};
  const year = String(titleObj.releaseDate || '').slice(0, 4);
  const typeLabel = titleObj.type === 'ott' ? 'OTT ORIGINAL' : 'FEATURE FILM';
  const lines = wrapTitle(titleObj.title, 15);
  const baseFont = lines.some((l) => l.length > 13) ? 24 : 28;
  const startY = 308 - (lines.length - 1) * 16;

  const titleText = lines
    .map(
      (line, i) =>
        `<text x="150" y="${startY + i * (baseFont + 5)}" text-anchor="middle" fill="#FFFFFF" font-family="Georgia, 'Times New Roman', serif" font-size="${baseFont}" font-weight="700" letter-spacing="0.4">${escapeXml(line)}</text>`
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450" width="300" height="450" role="img" aria-label="${escapeXml(titleObj.title)} poster">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.05"/>
      <stop offset="55%" stop-color="#000000" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.88"/>
    </linearGradient>
  </defs>
  <rect width="300" height="450" fill="url(#bg)"/>
  ${motifMarkup(motif, accent)}
  <rect width="300" height="450" fill="url(#fade)"/>
  <rect x="14" y="14" width="272" height="422" rx="8" fill="none" stroke="${accent}" stroke-opacity="0.3" stroke-width="1"/>
  <rect x="24" y="26" width="106" height="22" rx="11" fill="#000000" fill-opacity="0.45" stroke="${accent}" stroke-opacity="0.5"/>
  <text x="77" y="41" text-anchor="middle" fill="${accent}" font-family="system-ui, -apple-system, sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.2">${typeLabel}</text>
  <text x="274" y="41" text-anchor="end" fill="#FFFFFF" fill-opacity="0.9" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700">${escapeXml(year)}</text>
  <text x="150" y="182" text-anchor="middle" fill="${accent}" fill-opacity="0.92" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700">${escapeXml(titleObj.nativeScript || titleObj.language)}</text>
  <text x="150" y="205" text-anchor="middle" fill="#FFFFFF" fill-opacity="0.72" font-family="system-ui, -apple-system, sans-serif" font-size="10.5" letter-spacing="2.2">${escapeXml(String(titleObj.language || '').toUpperCase())}</text>
  ${titleText}
  <line x1="76" y1="364" x2="224" y2="364" stroke="${accent}" stroke-opacity="0.45" stroke-width="1"/>
  <text x="150" y="384" text-anchor="middle" fill="#E2E8F0" font-family="system-ui, -apple-system, sans-serif" font-size="10.5" font-weight="600">${escapeXml((titleObj.genres || []).join(' • '))}</text>
  <text x="150" y="406" text-anchor="middle" fill="#CBD5E1" fill-opacity="0.85" font-family="system-ui, -apple-system, sans-serif" font-size="10">Dir. ${escapeXml(titleObj.director)}</text>
</svg>`;
}

module.exports = { renderPosterSvg };
