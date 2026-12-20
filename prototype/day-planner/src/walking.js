// Walking distances and times.
//
// Without a routing service we estimate: straight-line distance times a detour
// factor. City streets add roughly 25-40% over a straight line (Manhattan's grid
// is about 1.3). Swap `estimateWalk` for a routing API call when one is available.

export const DETOUR_FACTOR = 1.3;

export const PACES = {
  easy: { label: 'Easy', speedKmh: 4.0, maxWalkKm: 8 },
  moderate: { label: 'Moderate', speedKmh: 4.5, maxWalkKm: 13 },
  lots: { label: 'Lots of walking', speedKmh: 5.0, maxWalkKm: 18 },
};

export function getPace(id) {
  const pace = PACES[id];
  if (!pace) throw new Error(`Unknown pace "${id}". Use one of: ${Object.keys(PACES).join(', ')}`);
  return pace;
}

export function straightLineKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** @returns {{km:number, minutes:number}} */
export function estimateWalk(a, b, pace) {
  const km = straightLineKm(a, b) * DETOUR_FACTOR;
  return { km, minutes: (km / pace.speedKmh) * 60 };
}

/** Compass bearing from a to b in degrees, 0 = north, clockwise. */
export function bearing(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x = Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) - Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}
