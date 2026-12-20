// Orders one day's stops into a loop from the hotel and back.
//
// Start with "always walk to the nearest unvisited place", then improve with
// two classic local moves until nothing helps:
//   - 2-opt: reverse a stretch of the route (removes crossings)
//   - relocate: move one stop elsewhere (fixes opening-hours and lunch timing)
// Each candidate order is scored by simulating the whole day, so timing counts, not just distance.

import { simulateDay } from './schedule.js';
import { straightLineKm } from './walking.js';

export function orderStops(places, ctx) {
  let best = nearestNeighbour(places, ctx.hotel);
  let bestSim = simulateDay(best, ctx);

  let improved = true;
  while (improved) {
    improved = false;
    for (const candidate of neighbours(best)) {
      const sim = simulateDay(candidate, ctx);
      if (sim.cost < bestSim.cost - 1e-6) {
        best = candidate;
        bestSim = sim;
        improved = true;
        break;
      }
    }
  }

  return { order: best, sim: bestSim };
}

function nearestNeighbour(places, start) {
  const left = [...places];
  const order = [];
  let pos = start;
  while (left.length) {
    let i = 0;
    for (let j = 1; j < left.length; j++) {
      if (straightLineKm(pos, left[j]) < straightLineKm(pos, left[i])) i = j;
    }
    pos = left.splice(i, 1)[0];
    order.push(pos);
  }
  return order;
}

function* neighbours(order) {
  const n = order.length;
  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      yield [...order.slice(0, i), ...order.slice(i, j + 1).reverse(), ...order.slice(j + 1)];
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const rest = order.filter((_, k) => k !== i);
      yield [...rest.slice(0, j), order[i], ...rest.slice(j)];
    }
  }
}
