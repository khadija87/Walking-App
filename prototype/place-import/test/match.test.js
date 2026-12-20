import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameSimilarity, rankCandidates, classify, distanceKm, THRESHOLDS } from '../src/match.js';
import { CITIES } from '../src/cities.js';

const nyc = CITIES.nyc;
const at = (name, lat, lng) => ({ id: name, name, lat, lng });

test('name similarity ignores case, accents, apostrophes and "the"', () => {
  assert.equal(nameSimilarity("joes pizza", "Joe's Pizza"), 1);
  assert.equal(nameSimilarity('cafe de flore', 'Café de Flore'), 1);
  assert.equal(nameSimilarity('High Line', 'The High Line'), 1);
});

test('short forms get partial credit, unrelated names get none', () => {
  const deli = nameSimilarity("Katz's Deli", "Katz's Delicatessen");
  assert.ok(deli >= THRESHOLDS.matched, `deli ${deli}`);

  const met = nameSimilarity('The Met', 'The Metropolitan Museum of Art');
  assert.ok(met >= THRESHOLDS.review && met < THRESHOLDS.matched, `met ${met}`);

  assert.equal(nameSimilarity('Little Island', 'Grand Central Terminal'), 0);
});

test('distance is roughly right', () => {
  // Times Square to the Brooklyn Bridge is about 5.6 km.
  const d = distanceKm({ lat: 40.758, lng: -73.9855 }, { lat: 40.7061, lng: -73.9969 });
  assert.ok(d > 5.3 && d < 6, `distance ${d}`);
});

test('a same-name place in another city ranks below the local one', () => {
  const ranked = rankCandidates(
    { query: "Joe's Pizza" },
    [at("Joe's Pizza", 41.9214, -87.6513), at("Joe's Pizza", 40.7305, -74.0021)],
    nyc,
  );
  assert.equal(ranked[0].lat, 40.7305);
  assert.ok(ranked[1].score < 0.05);
});

test('a clear winner is matched', () => {
  const ranked = rankCandidates({ query: 'Central Park' }, [at('Central Park', 40.7826, -73.9656), at('Central Park Zoo', 40.7678, -73.9718)], nyc);
  const result = classify(ranked);
  assert.equal(result.status, 'matched');
  assert.equal(result.match.name, 'Central Park');
});

test('two equally good places (a chain) go to review', () => {
  const ranked = rankCandidates({ query: 'Shake Shack' }, [at('Shake Shack', 40.7415, -73.9882), at('Shake Shack', 40.7586, -73.9893)], nyc);
  assert.equal(classify(ranked).status, 'review');
});

test('coordinates from a pasted URL pick the right branch of a chain', () => {
  const ranked = rankCandidates(
    { query: 'Shake Shack', hint: { lat: 40.7586, lng: -73.9893 } },
    [at('Shake Shack', 40.7415, -73.9882), at('Shake Shack', 40.7586, -73.9893)],
    nyc,
  );
  const result = classify(ranked);
  assert.equal(result.status, 'matched');
  assert.equal(result.match.lat, 40.7586);
});

test('nothing good enough is not_found', () => {
  assert.equal(classify([]).status, 'not_found');
  const ranked = rankCandidates({ query: 'Some Rooftop Bar' }, [at('Rooftop Garden', 40.75, -73.99)], nyc);
  assert.equal(classify(ranked).status, 'not_found');
});
