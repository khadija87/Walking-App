// Launch cities. The radius is the area a trip's places are expected to fall in;
// places outside it are scored down, not dropped.

export const CITIES = {
  nyc: { name: 'New York City', center: { lat: 40.7359, lng: -73.9911 }, radiusKm: 20 },
  paris: { name: 'Paris', center: { lat: 48.8566, lng: 2.3522 }, radiusKm: 12 },
  london: { name: 'London', center: { lat: 51.5072, lng: -0.1276 }, radiusKm: 18 },
  lisbon: { name: 'Lisbon', center: { lat: 38.7223, lng: -9.1393 }, radiusKm: 12 },
  rome: { name: 'Rome', center: { lat: 41.9028, lng: 12.4964 }, radiusKm: 12 },
};

export function getCity(id) {
  const city = CITIES[id];
  if (!city) throw new Error(`Unknown city "${id}". Known: ${Object.keys(CITIES).join(', ')}`);
  return { id, ...city };
}
