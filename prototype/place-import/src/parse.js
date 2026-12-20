// Turns free-form pasted text into a list of place queries.
//
// Handles what people actually paste: bullet and numbered lists, emoji,
// notes after a dash or in parentheses, and full Google Maps place URLs.

const BULLET = /^\s*(?:[-*•◦▪‣·>]+|\d+[.)]|\[[ xX]?\])\s*/u;
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu;
const NOTE_SEPARATOR = /\s+[-–—|:]\s+/u;
const PARENS = /\s*\(([^)]*)\)\s*/gu;
const SHORT_MAPS_LINK = /^https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps)\//i;
const GOOGLE_PLACE_URL = /^https?:\/\/(?:www\.)?google\.[a-z.]+\/maps\/place\/([^/?#]+)(?:\/@(-?\d+\.\d+),(-?\d+\.\d+))?/i;

/**
 * @typedef {object} ParsedEntry
 * @property {string} raw        The original line, trimmed.
 * @property {string} query      The text to search for ('' if none could be extracted).
 * @property {string} [note]     Anything the user wrote besides the place name.
 * @property {{lat:number, lng:number}} [hint]  Coordinates from a pasted URL.
 * @property {'text'|'google_url'|'short_link'} kind
 */

/** @returns {ParsedEntry[]} */
export function parseInput(text) {
  const seen = new Set();
  const entries = [];

  for (const line of String(text ?? '').split(/\r?\n|;/u)) {
    const entry = parseLine(line);
    if (!entry) continue;

    // Short links can't be deduplicated by name, so keep each one.
    const key = entry.kind === 'short_link' ? entry.raw : normalizeKey(entry.query);
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push(entry);
  }

  return entries;
}

/** @returns {ParsedEntry | null} */
export function parseLine(line) {
  const raw = line.trim();
  if (!raw) return null;

  const stripped = raw.replace(EMOJI, '').replace(BULLET, '').trim();
  if (!stripped) return null;

  if (SHORT_MAPS_LINK.test(stripped)) {
    return { raw, query: '', kind: 'short_link' };
  }

  const url = stripped.match(GOOGLE_PLACE_URL);
  if (url) {
    const entry = { raw, query: decodePlaceSegment(url[1]), kind: 'google_url' };
    if (url[2] && url[3]) entry.hint = { lat: Number(url[2]), lng: Number(url[3]) };
    return entry;
  }

  const notes = [];
  let query = stripped.replace(PARENS, (_, inner) => {
    if (inner.trim()) notes.push(inner.trim());
    return ' ';
  });

  const [name, ...rest] = query.split(NOTE_SEPARATOR);
  if (rest.length) notes.push(rest.join(' - '));
  query = name.replace(/\s+/gu, ' ').trim();

  if (!query) return null;

  const entry = { raw, query, kind: 'text' };
  if (notes.length) entry.note = notes.join('; ');
  return entry;
}

function decodePlaceSegment(segment) {
  try {
    return decodeURIComponent(segment.replace(/\+/g, ' ')).trim();
  } catch {
    return segment.replace(/\+/g, ' ').trim();
  }
}

function normalizeKey(text) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
