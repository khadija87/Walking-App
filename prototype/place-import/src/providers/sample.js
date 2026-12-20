// Offline provider backed by a small set of real NYC places (approximate
// coordinates). Used by the tests and by `npm run start:offline`, so the
// prototype can be demoed without network access.

import { tokens, wordMatch } from '../match.js';

export const SAMPLE_PLACES = [
  place('n1', "Joe's Pizza", '7 Carmine Street, Manhattan, New York', 'amenity/restaurant', 40.7305, -74.0021),
  place('n2', "Joe's Pizza", '1435 Broadway, Manhattan, New York', 'amenity/restaurant', 40.7547, -73.987),
  place('n3', "Joe's Pizza", 'Lincoln Park, Chicago', 'amenity/restaurant', 41.9214, -87.6513),
  place('n4', 'Shake Shack', 'Madison Square Park, Manhattan, New York', 'amenity/fast_food', 40.7415, -73.9882),
  place('n5', 'Shake Shack', '691 8th Avenue, Manhattan, New York', 'amenity/fast_food', 40.7586, -73.9893),
  place('w1', 'Central Park', 'Manhattan, New York', 'leisure/park', 40.7826, -73.9656),
  place('w2', 'Central Park Zoo', 'Central Park, Manhattan, New York', 'tourism/zoo', 40.7678, -73.9718),
  place('w3', 'The Metropolitan Museum of Art', '1000 5th Avenue, Manhattan, New York', 'tourism/museum', 40.7794, -73.9632),
  place('w4', 'Museum of Modern Art', '11 West 53rd Street, Manhattan, New York', 'tourism/museum', 40.7614, -73.9776),
  place('w5', 'High Line', 'Chelsea, Manhattan, New York', 'leisure/park', 40.748, -74.0048),
  place('n6', "Katz's Delicatessen", '205 East Houston Street, Manhattan, New York', 'amenity/restaurant', 40.7223, -73.9874),
  place('w6', 'Brooklyn Bridge', 'New York', 'man_made/bridge', 40.7061, -73.9969),
  place('w7', 'Chelsea Market', '75 9th Avenue, Manhattan, New York', 'shop/mall', 40.7424, -74.0061),
  place('w8', 'Washington Square Park', 'Greenwich Village, Manhattan, New York', 'leisure/park', 40.7308, -73.9973),
  place('n7', 'Strand Book Store', '828 Broadway, Manhattan, New York', 'shop/books', 40.7333, -73.9906),
  place('w9', 'Grand Central Terminal', '89 East 42nd Street, Manhattan, New York', 'building/train_station', 40.7527, -73.9772),
  place('w10', 'Little Island', 'Pier 55, Manhattan, New York', 'leisure/park', 40.742, -74.0103),
  place('n8', 'Levain Bakery', '167 West 74th Street, Manhattan, New York', 'shop/bakery', 40.7799, -73.9802),
];

export function createSampleProvider({ places = SAMPLE_PLACES } = {}) {
  return {
    name: 'sample',
    minIntervalMs: 0,

    // Like a real search service: return anything sharing a word with the query.
    async search(query) {
      const q = tokens(query);
      return places.filter((p) => tokens(p.name).some((w) => q.some((t) => wordMatch(t, w) > 0)));
    },
  };
}

function place(id, name, address, category, lat, lng) {
  return { id: `sample:${id}`, name, address, category, lat, lng, source: 'sample' };
}
