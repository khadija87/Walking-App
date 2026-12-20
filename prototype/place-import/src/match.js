// Scores search candidates against what the user typed and decides whether
// a match is confident, needs the user to confirm, or wasn't found.

const STOPWORDS = new Set(['the', 'a', 'an', 'of', 'and', '&', 'nyc', 'new', 'york']);

export const THRESHOLDS = {
  matched: 0.8, // at or above: accept automatically
  review: 0.45, // at or above: show as "did you mean...?"
  ambiguityGap: 0.1, // top two closer than this: ask the user
};

export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function tokens(text) {
  return normalize(text)
    .split(' ')
    .filter((t) => t && !STOPWORDS.has(t));
}

const PREFIX_CREDIT = 0.75;

/** How well one typed word matches one name word: 1 exact, 0.75 for a short form ("deli" → "delicatessen"). */
export function wordMatch(typed, word) {
  if (typed === word) return 1;
  if (typed.length >= 3 && word.startsWith(typed)) return PREFIX_CREDIT;
  return 0;
}

/** Similarity between the user's text and a candidate name, 0..1. */
export function nameSimilarity(query, name) {
  const q = tokens(query);
  const n = tokens(name);
  if (!q.length || !n.length) return 0;
  if (q.join(' ') === n.join(' ')) return 1;

  const perWord = q.map((t) => Math.max(...n.map((w) => wordMatch(t, w))));
  const shared = perWord.reduce((sum, m) => sum + m, 0);
  const dice = (2 * shared) / (q.length + n.length);

  // Everything the user typed appears in the name: "Joe's Pizza" vs "Joe's Pizza Carmine Street".
  // Short forms count for less, so "The Met" lands in review rather than auto-matching.
  const containment = perWord.every((m) => m > 0) ? 0.85 * (shared / q.length) : 0;

  return Math.max(dice, containment);
}

export function distanceKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * 1 inside the area, then falls off: half at 2x the radius, near zero far away.
 * With a URL hint the area is tight, because the user told us exactly where it is.
 */
export function proximityFactor(candidate, { center, radiusKm }) {
  const d = distanceKm(center, candidate);
  if (d <= radiusKm) return 1;
  return radiusKm / d;
}

/**
 * @param {{query:string, hint?:{lat:number,lng:number}}} entry
 * @param {Array<{name:string, lat:number, lng:number}>} candidates
 * @param {{center:{lat:number,lng:number}, radiusKm:number}} area
 */
export function rankCandidates(entry, candidates, area) {
  const focus = entry.hint ? { center: entry.hint, radiusKm: 0.3 } : area;

  return candidates
    .map((c) => {
      const score = nameSimilarity(entry.query, c.name) * proximityFactor(c, focus);
      return { ...c, score: Math.round(score * 100) / 100 };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * @returns {{status:'matched'|'review'|'not_found', match:object|null, alternatives:object[]}}
 */
export function classify(ranked) {
  const [best, second] = ranked;
  const alternatives = ranked.filter((c) => c.score >= THRESHOLDS.review / 2).slice(0, 5);

  if (!best || best.score < THRESHOLDS.review) {
    return { status: 'not_found', match: null, alternatives };
  }

  // Chains and common names ("Shake Shack", "Central Park Zoo" vs "Central Park").
  const ambiguous = second && best.score - second.score < THRESHOLDS.ambiguityGap;

  if (best.score >= THRESHOLDS.matched && !ambiguous) {
    return { status: 'matched', match: best, alternatives };
  }
  return { status: 'review', match: best, alternatives };
}
