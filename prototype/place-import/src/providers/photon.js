// Live place search using Photon (https://photon.komoot.io), a free
// OpenStreetMap-based search service. No API key needed.
//
// Fair-use rules: send an identifying User-Agent, keep request rates low,
// and run your own instance for anything beyond a prototype.

const DEFAULT_BASE_URL = 'https://photon.komoot.io/api/';
const USER_AGENT = 'walking-app-place-import/0.1 (prototype)';

export function createPhotonProvider({ baseUrl = DEFAULT_BASE_URL, fetchImpl = fetch, limit = 6 } = {}) {
  return {
    name: 'photon',
    minIntervalMs: 350,

    /** @returns {Promise<Array<Place>>} */
    async search(query, { center }) {
      const url = new URL(baseUrl);
      url.searchParams.set('q', query);
      url.searchParams.set('lat', String(center.lat));
      url.searchParams.set('lon', String(center.lng));
      url.searchParams.set('limit', String(limit));
      url.searchParams.set('lang', 'en');

      const res = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Photon search failed: HTTP ${res.status}`);

      const body = await res.json();
      return (body.features ?? []).map(toPlace).filter((p) => p.name);
    },
  };
}

/**
 * @typedef {object} Place
 * @property {string} id
 * @property {string} name
 * @property {string} address
 * @property {string} category
 * @property {number} lat
 * @property {number} lng
 * @property {string} source
 */

export function toPlace(feature) {
  const p = feature.properties ?? {};
  const [lng, lat] = feature.geometry?.coordinates ?? [];
  const street = [p.housenumber, p.street].filter(Boolean).join(' ');

  return {
    id: `osm:${osmTypeName(p.osm_type)}:${p.osm_id}`,
    name: p.name ?? '',
    address: [street, p.district ?? p.locality, p.city, p.country].filter(Boolean).join(', '),
    category: [p.osm_key, p.osm_value].filter(Boolean).join('/'),
    lat,
    lng,
    source: 'photon',
  };
}

function osmTypeName(type) {
  return { N: 'node', W: 'way', R: 'relation' }[type] ?? 'unknown';
}
