import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importPlaces } from '../src/importer.js';
import { createSampleProvider } from '../src/providers/sample.js';
import { createPhotonProvider, toPlace } from '../src/providers/photon.js';

const SAMPLE_LIST = `1. Joe's Pizza - best slice in town
2. The Met
3. Museum of Modern Art
- High Line 🌿
- Katz's Deli (pastrami!)
https://www.google.com/maps/place/Strand+Book+Store/@40.7333,-73.9906,17z
https://maps.app.goo.gl/abc123
Some Rooftop Bar I Heard About`;

test('imports a realistic pasted list with the sample provider', async () => {
  const result = await importPlaces(SAMPLE_LIST, { cityId: 'nyc', provider: createSampleProvider() });
  const byQuery = Object.fromEntries(result.results.map((r) => [r.query || r.raw, r]));

  assert.equal(byQuery["Joe's Pizza"].status, 'review'); // two NYC branches
  assert.equal(byQuery["Joe's Pizza"].note, 'best slice in town');
  assert.equal(byQuery['The Met'].status, 'review');
  assert.equal(byQuery['The Met'].match.name, 'The Metropolitan Museum of Art');
  assert.equal(byQuery['Museum of Modern Art'].status, 'matched');
  assert.equal(byQuery['High Line'].status, 'matched');
  assert.equal(byQuery["Katz's Deli"].match.name, "Katz's Delicatessen");
  assert.equal(byQuery['Strand Book Store'].status, 'matched');
  assert.equal(byQuery['https://maps.app.goo.gl/abc123'].status, 'needs_name');
  assert.equal(byQuery['Some Rooftop Bar I Heard About'].status, 'not_found');

  assert.deepEqual(result.summary, { total: 8, matched: 4, review: 2, not_found: 1, needs_name: 1, error: 0 });
});

test('a failing search marks that entry as an error and carries on', async () => {
  const flaky = {
    name: 'flaky',
    async search(q) {
      if (q === 'Broken') throw new Error('timeout');
      return [{ id: 'x', name: q, lat: 40.73, lng: -73.99 }];
    },
  };
  const result = await importPlaces('Broken\nHigh Line', { cityId: 'nyc', provider: flaky });
  assert.deepEqual(result.results.map((r) => r.status), ['error', 'matched']);
});

test('unknown city is rejected', async () => {
  await assert.rejects(importPlaces('x', { cityId: 'atlantis', provider: createSampleProvider() }), /Unknown city/);
});

test('Photon provider builds the request and maps the response', async () => {
  let requested;
  const fetchImpl = async (url, init) => {
    requested = { url: String(url), userAgent: init.headers['User-Agent'] };
    return {
      ok: true,
      json: async () => ({
        features: [
          {
            geometry: { type: 'Point', coordinates: [-73.9874, 40.7223] },
            properties: {
              osm_type: 'N', osm_id: 123, osm_key: 'amenity', osm_value: 'restaurant',
              name: "Katz's Delicatessen", housenumber: '205', street: 'East Houston Street',
              district: 'Manhattan', city: 'New York', country: 'United States',
            },
          },
          { geometry: { coordinates: [0, 0] }, properties: { osm_type: 'W', osm_id: 9 } }, // no name: dropped
        ],
      }),
    };
  };

  const places = await createPhotonProvider({ fetchImpl }).search("Katz's", { center: { lat: 40.73, lng: -73.99 } });

  assert.match(requested.url, /q=Katz%27s/);
  assert.match(requested.url, /lat=40\.73&lon=-73\.99/);
  assert.ok(requested.userAgent);
  assert.deepEqual(places, [{
    id: 'osm:node:123',
    name: "Katz's Delicatessen",
    address: '205 East Houston Street, Manhattan, New York, United States',
    category: 'amenity/restaurant',
    lat: 40.7223,
    lng: -73.9874,
    source: 'photon',
  }]);
});

test('Photon HTTP errors surface as errors', async () => {
  const provider = createPhotonProvider({ fetchImpl: async () => ({ ok: false, status: 429 }) });
  await assert.rejects(provider.search('x', { center: { lat: 0, lng: 0 } }), /HTTP 429/);
});

test('toPlace tolerates missing address parts', () => {
  const place = toPlace({ geometry: { coordinates: [2.35, 48.85] }, properties: { osm_type: 'R', osm_id: 1, name: 'Paris' } });
  assert.equal(place.id, 'osm:relation:1');
  assert.equal(place.address, '');
});
