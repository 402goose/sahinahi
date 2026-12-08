'use strict';

const CERTIFIED_SAHI_MIN_SCORE = 75;
const CERTIFIED_SAHI_MIN_CRITICS = 6;
const SAHI_THRESHOLD = 60;

function computePercentage(reviews) {
  if (!Array.isArray(reviews) || reviews.length === 0) return null;
  const sahiCount = reviews.filter((r) => r.verdict === 'sahi').length;
  return Math.round((sahiCount / reviews.length) * 100);
}

function getVerdict(score) {
  if (score === null || score === undefined) return 'unrated';
  return score >= SAHI_THRESHOLD ? 'sahi' : 'nahi';
}

function isCertifiedSahi(criticScore, criticReviewCount) {
  return (
    typeof criticScore === 'number' &&
    criticScore >= CERTIFIED_SAHI_MIN_SCORE &&
    criticReviewCount >= CERTIFIED_SAHI_MIN_CRITICS
  );
}

function computeTitleMetrics(title, criticReviews, audienceReviews) {
  const cReviews = Array.isArray(criticReviews) ? criticReviews : [];
  const aReviews = Array.isArray(audienceReviews) ? audienceReviews : [];

  const criticScore = computePercentage(cReviews);
  const audienceScore = computePercentage(aReviews);
  const criticSahiCount = cReviews.filter((r) => r.verdict === 'sahi').length;
  const audienceSahiCount = aReviews.filter((r) => r.verdict === 'sahi').length;
  const certifiedSahi = isCertifiedSahi(criticScore, cReviews.length);

  return {
    ...title,
    criticScore,
    criticReviewCount: cReviews.length,
    criticSahiCount,
    criticVerdict: getVerdict(criticScore),
    audienceScore,
    audienceReviewCount: aReviews.length,
    audienceSahiCount,
    audienceVerdict: getVerdict(audienceScore),
    certifiedSahi,
  };
}

function filterAndSortTitles(titles, filters = {}) {
  const q = (filters.q || '').trim().toLowerCase();
  const language = (filters.language || '').trim().toLowerCase();
  const genre = (filters.genre || '').trim().toLowerCase();
  const type = (filters.type || '').trim().toLowerCase();
  const certifiedOnly = filters.certified === true || filters.certified === 'true' || filters.certified === '1';
  const sort = (filters.sort || 'trending').trim().toLowerCase();

  let list = titles.filter((t) => {
    if (language && language !== 'all' && t.language.toLowerCase() !== language) {
      return false;
    }
    if (type && type !== 'all' && t.type.toLowerCase() !== type) {
      return false;
    }
    if (genre && genre !== 'all') {
      const hasGenre = (t.genres || []).some((g) => g.toLowerCase() === genre);
      if (!hasGenre) return false;
    }
    if (certifiedOnly && !t.certifiedSahi) {
      return false;
    }
    if (q) {
      const haystack = [
        t.title,
        t.nativeTitle || '',
        t.language,
        t.director,
        t.platform || '',
        t.synopsis || '',
        ...(t.cast || []),
        ...(t.genres || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const copy = [...list];
  if (sort === 'critic') {
    copy.sort((a, b) => (b.criticScore ?? -1) - (a.criticScore ?? -1) || b.criticReviewCount - a.criticReviewCount);
  } else if (sort === 'audience') {
    copy.sort((a, b) => (b.audienceScore ?? -1) - (a.audienceScore ?? -1) || b.audienceReviewCount - a.audienceReviewCount);
  } else if (sort === 'newest') {
    copy.sort((a, b) => String(b.releaseDate).localeCompare(String(a.releaseDate)));
  } else if (sort === 'title') {
    copy.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    // trending default
    copy.sort((a, b) => (b.trendingRank ? 1 : 0) - (a.trendingRank ? 1 : 0) || (a.trendingRank || 999) - (b.trendingRank || 999) || String(b.releaseDate).localeCompare(String(a.releaseDate)));
  }
  return copy;
}

module.exports = {
  CERTIFIED_SAHI_MIN_SCORE,
  CERTIFIED_SAHI_MIN_CRITICS,
  SAHI_THRESHOLD,
  computePercentage,
  getVerdict,
  isCertifiedSahi,
  computeTitleMetrics,
  filterAndSortTitles,
};
