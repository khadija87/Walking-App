// Splits a trip's places into walking days and orders each day.
//
// 1. Sweep: sort places by compass direction from the hotel and fill days in
//    that order, so each day covers one slice of the city. Every starting
//    direction is tried, and the best split wins.
// 2. Fit leftovers: places that didn't fit (closed that day, day too long) are
//    tried in every day.
// 3. Make room: for a place still left out, move one planned place to another
//    day if that frees enough room.
// 4. Rebalance: move single places between days while that lowers the total,
//    preferring days of similar length.

import { orderStops } from './route.js';
import { bearing, getPace } from './walking.js';
import { toMinutes, formatTime, weekdayOf, addDays, openingWindow, visitMinutes } from './time.js';

const MAX_START_DIRECTIONS = 24;

// Squared walking distance makes one 12 km day + one 4 km day cost more than two 8 km days.
const BALANCE_WEIGHT = 1.5;
const dayScore = (route) => route.sim.cost + BALANCE_WEIGHT * route.sim.walkKm ** 2;

/**
 * @param {object} input
 * @param {Array<{id:string,name:string,lat:number,lng:number,category?:string,hours?:object,visitMinutes?:number}>} input.places
 * @param {{name?:string, lat:number, lng:number}} input.hotel
 * @param {string} input.startDate  ISO date, e.g. "2027-04-12"
 * @param {number} input.numDays
 * @param {'easy'|'moderate'|'lots'} [input.pace]
 * @param {string} [input.dayStart]  "09:30"
 * @param {string} [input.dayEnd]    "18:30"
 */
export function planTrip(input) {
  const settings = validate(input);
  const days = Array.from({ length: settings.numDays }, (_, i) => {
    const date = addDays(settings.startDate, i);
    return { date, ctx: { ...settings.base, weekday: weekdayOf(date) } };
  });

  const neverOpen = settings.places.filter((p) => days.every((d) => !openingWindow(p, d.ctx.weekday)));
  const plannable = settings.places.filter((p) => !neverOpen.includes(p));

  const byDirection = [...plannable].sort((a, b) => bearing(settings.hotel, a) - bearing(settings.hotel, b));
  const step = Math.max(1, Math.ceil(byDirection.length / MAX_START_DIRECTIONS));

  let best = null;
  for (let r = 0; r < Math.max(1, byDirection.length); r += step) {
    const rotated = [...byDirection.slice(r), ...byDirection.slice(0, r)];
    const candidate = rebalance(makeRoom(fitLeftovers(sweep(rotated, days), days), days), days);
    if (!best || isBetter(candidate, best)) best = candidate;
  }

  const unscheduled = [
    ...neverOpen.map((p) => ({ place: p, reason: 'Closed on every day of your trip.' })),
    ...best.left.map((p) => ({ place: p, reason: whyLeftOut(p, days) })),
  ];

  return formatPlan(days, best.routes, unscheduled, settings);
}

function sweep(places, days) {
  const assigned = days.map(() => []);
  const left = [];
  let d = 0;

  for (const p of places) {
    let placed = false;
    while (d < days.length) {
      if (orderStops([...assigned[d], p], days[d].ctx).sim.feasible) {
        assigned[d].push(p);
        placed = true;
        break;
      }
      if (assigned[d].length === 0) break; // doesn't work on this day even alone; try it again later
      d += 1;
    }
    if (!placed) left.push(p);
  }

  return { assigned, left };
}

function fitLeftovers({ assigned, left }, days) {
  const stillLeft = [];
  for (const p of left) {
    let bestDay = -1;
    let bestDelta = Infinity;
    days.forEach((day, d) => {
      const before = orderStops(assigned[d], day.ctx).sim;
      const after = orderStops([...assigned[d], p], day.ctx).sim;
      if (after.feasible && after.cost - before.cost < bestDelta) {
        bestDelta = after.cost - before.cost;
        bestDay = d;
      }
    });
    if (bestDay >= 0) assigned[bestDay].push(p);
    else stillLeft.push(p);
  }
  return { assigned, left: stillLeft };
}

function makeRoom({ assigned, left }, days) {
  const stillLeft = [];
  for (const p of left) {
    if (!tryMakeRoom(p, assigned, days)) stillLeft.push(p);
  }
  return { assigned, left: stillLeft };
}

function tryMakeRoom(p, assigned, days) {
  for (let d = 0; d < days.length; d++) {
    for (const q of assigned[d]) {
      const withP = [...assigned[d].filter((x) => x !== q), p];
      if (!orderStops(withP, days[d].ctx).sim.feasible) continue;
      for (let e = 0; e < days.length; e++) {
        if (e === d || !orderStops([...assigned[e], q], days[e].ctx).sim.feasible) continue;
        assigned[d] = withP;
        assigned[e] = [...assigned[e], q];
        return true;
      }
    }
  }
  return false;
}

function rebalance({ assigned, left }, days) {
  let routes = assigned.map((places, d) => orderStops(places, days[d].ctx));

  let improved = true;
  while (improved) {
    improved = false;
    for (let from = 0; from < days.length && !improved; from++) {
      for (const p of routes[from].order) {
        for (let to = 0; to < days.length && !improved; to++) {
          if (to === from) continue;
          const newFrom = orderStops(routes[from].order.filter((q) => q !== p), days[from].ctx);
          const newTo = orderStops([...routes[to].order, p], days[to].ctx);
          const gain = dayScore(routes[from]) + dayScore(routes[to]) - dayScore(newFrom) - dayScore(newTo);
          if (newTo.sim.feasible && gain > 1) {
            routes = routes.map((r, i) => (i === from ? newFrom : i === to ? newTo : r));
            improved = true;
          }
        }
        if (improved) break;
      }
    }
  }

  return { routes, left, scheduled: routes.reduce((n, r) => n + r.order.length, 0), cost: routes.reduce((c, r) => c + dayScore(r), 0) };
}

function isBetter(a, b) {
  if (a.scheduled !== b.scheduled) return a.scheduled > b.scheduled;
  return a.cost < b.cost;
}

function whyLeftOut(place, days) {
  const alone = days.map((d) => orderStops([place], d.ctx).sim);
  if (alone.every((s) => !s.feasible && s.overKm > 0)) return 'Too far to walk there and back in a day at this pace.';
  if (alone.every((s) => !s.feasible)) return 'Opening hours don’t fit your day on any trip date.';
  return 'Didn’t fit with your other places within the walking limit. Add a day, choose more walking, or drop another place.';
}

function validate(input) {
  const { places, hotel, startDate, numDays, pace = 'moderate', dayStart = '09:30', dayEnd = '18:30' } = input ?? {};

  if (!Array.isArray(places)) throw new Error('places must be a list');
  for (const p of places) {
    if (!p?.name || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) throw new Error(`Each place needs name, lat and lng (got ${JSON.stringify(p)})`);
  }
  if (!Number.isFinite(hotel?.lat) || !Number.isFinite(hotel?.lng)) throw new Error('hotel needs lat and lng');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate ?? '')) throw new Error('startDate must look like 2027-04-12');
  if (!Number.isInteger(numDays) || numDays < 1 || numDays > 14) throw new Error('numDays must be between 1 and 14');

  const start = toMinutes(dayStart);
  const end = toMinutes(dayEnd);
  if (end - start < 120) throw new Error('The day must be at least 2 hours long');

  const hotelPlace = { name: hotel.name || 'Hotel', lat: hotel.lat, lng: hotel.lng };
  return {
    places,
    hotel: hotelPlace,
    startDate,
    numDays,
    pace,
    base: { hotel: hotelPlace, pace: getPace(pace), dayStart: start, dayEnd: end },
  };
}

function formatPlan(days, routes, unscheduled, settings) {
  const round1 = (x) => Math.round(x * 10) / 10;

  return {
    hotel: settings.hotel,
    pace: settings.pace,
    days: days.map((day, d) => {
      const { sim } = routes[d];
      return {
        date: day.date,
        weekday: day.ctx.weekday,
        start: formatTime(sim.start),
        backAtHotel: formatTime(sim.end),
        walkKm: round1(sim.walkKm),
        walkMinutes: Math.round(sim.walkMinutes),
        stops: sim.items.map((item) =>
          item.type === 'lunch'
            ? { type: 'lunch', start: formatTime(item.start), end: formatTime(item.end), near: item.near }
            : {
                type: 'visit',
                id: item.place.id,
                name: item.place.name,
                lat: item.place.lat,
                lng: item.place.lng,
                note: item.place.note ?? null,
                walkMinutes: Math.round(item.walkMinutes),
                walkKm: round1(item.walkKm),
                arrive: formatTime(item.arrive),
                start: formatTime(item.start),
                end: formatTime(item.end),
                visitMinutes: visitMinutes(item.place),
                waitMinutes: Math.round(item.wait),
                lunch: item.lunch,
              },
        ),
        returnWalk: { minutes: Math.round(sim.returnWalk.minutes), km: round1(sim.returnWalk.km) },
      };
    }),
    unscheduled: unscheduled.map(({ place, reason }) => ({ id: place.id, name: place.name, reason })),
  };
}
