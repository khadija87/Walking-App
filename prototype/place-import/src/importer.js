// Pasted text in, list of matched places out.

import { parseInput } from './parse.js';
import { rankCandidates, classify } from './match.js';
import { getCity } from './cities.js';
import { createPhotonProvider } from './providers/photon.js';
import { createSampleProvider } from './providers/sample.js';

export function createProvider(name = process.env.PROVIDER ?? 'photon') {
  if (name === 'sample') return createSampleProvider();
  if (name === 'photon') return createPhotonProvider();
  throw new Error(`Unknown provider "${name}". Use "photon" or "sample".`);
}

/**
 * @param {string} text  What the user pasted.
 * @param {{cityId:string, provider:{search:Function, minIntervalMs?:number}}} options
 */
export async function importPlaces(text, { cityId, provider }) {
  const city = getCity(cityId);
  const entries = parseInput(text);
  const results = [];

  for (const [i, entry] of entries.entries()) {
    if (i > 0 && provider.minIntervalMs) await delay(provider.minIntervalMs);
    results.push(await resolveEntry(entry, city, provider));
  }

  return {
    city: { id: city.id, name: city.name },
    provider: provider.name,
    summary: summarize(results),
    results,
  };
}

async function resolveEntry(entry, city, provider) {
  if (entry.kind === 'short_link') {
    return {
      ...entry,
      status: 'needs_name',
      match: null,
      alternatives: [],
      message: 'Short Google Maps links can’t be read. Open the link and paste the place name instead.',
    };
  }

  try {
    const candidates = await provider.search(entry.query, { center: entry.hint ?? city.center });
    const ranked = rankCandidates(entry, candidates, city);
    return { ...entry, ...classify(ranked) };
  } catch (err) {
    return { ...entry, status: 'error', match: null, alternatives: [], message: err.message };
  }
}

function summarize(results) {
  const summary = { total: results.length, matched: 0, review: 0, not_found: 0, needs_name: 0, error: 0 };
  for (const r of results) summary[r.status] += 1;
  return summary;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
