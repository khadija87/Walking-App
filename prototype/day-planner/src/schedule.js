// Walks through one day's stops in a given order and works out the timing:
// when you arrive, wait for opening, visit, eat, and get back to the hotel.
// The resulting cost is what the route optimizer minimizes.

import { estimateWalk } from './walking.js';
import { openingWindow, visitMinutes, isMealStop } from './time.js';

export const LUNCH = {
  earliest: 11 * 60 + 30, // a restaurant stop from 11:30...
  latest: 14 * 60 + 30, // ...to 14:30 counts as lunch
  breakBy: 13 * 60 + 15, // otherwise, take a lunch break once it's past 13:15...
  breakMinutes: 45, // ...or earlier, before a visit that would run past 14:30
};

// Cost weights, in "minutes of walking" equivalents.
const WEIGHTS = { wait: 0.5, offHoursMeal: 30, overTimePerMinute: 10, overKmPerKm: 60, blocked: 1000 };

/**
 * @param {Array<object>} order  Places in visiting order.
 * @param {{hotel:object, weekday:string, pace:object, dayStart:number, dayEnd:number}} ctx
 */
export function simulateDay(order, ctx) {
  const { hotel, weekday, pace, dayStart, dayEnd } = ctx;
  const items = [];
  const problems = [];
  let t = dayStart;
  let pos = hotel;
  let walkKm = 0;
  let walkMinutes = 0;
  let waitMinutes = 0;
  let penalty = 0;
  let hadLunch = false;

  const lunchBreak = () => {
    items.push({ type: 'lunch', start: t, end: t + LUNCH.breakMinutes, near: pos === hotel ? null : pos.name });
    t += LUNCH.breakMinutes;
    hadLunch = true;
  };

  for (const place of order) {
    const walk = estimateWalk(pos, place, pace);

    // Eat now if it's past lunchtime, or if the next visit would run past the end of lunchtime.
    if (!hadLunch && !isMealStop(place) && t >= LUNCH.earliest) {
      const nextEnds = t + walk.minutes + visitMinutes(place);
      if (t >= LUNCH.breakBy || nextEnds > LUNCH.latest) lunchBreak();
    }

    t += walk.minutes;
    walkKm += walk.km;
    walkMinutes += walk.minutes;
    const arrive = t;

    const window = openingWindow(place, weekday);
    let wait = 0;
    if (!window) {
      problems.push({ place: place.name, issue: 'closed' });
      penalty += WEIGHTS.blocked;
    } else if (t < window.open) {
      wait = window.open - t;
      t = window.open;
    }
    waitMinutes += wait;

    let isLunch = false;
    if (isMealStop(place)) {
      if (!hadLunch && t >= LUNCH.earliest && t <= LUNCH.latest) isLunch = hadLunch = true;
      else penalty += WEIGHTS.offHoursMeal;
    }

    const start = t;
    t += visitMinutes(place);
    if (window && t > window.close) {
      problems.push({ place: place.name, issue: 'closes_before_visit_ends' });
      penalty += WEIGHTS.blocked;
    }

    items.push({ type: 'visit', place, walkKm: walk.km, walkMinutes: walk.minutes, arrive, start, end: t, wait, lunch: isLunch });
    pos = place;
  }

  if (order.length && !hadLunch && t >= LUNCH.breakBy) lunchBreak();

  const back = order.length ? estimateWalk(pos, hotel, pace) : { km: 0, minutes: 0 };
  t += back.minutes;
  walkKm += back.km;
  walkMinutes += back.minutes;

  const overMinutes = Math.max(0, t - dayEnd);
  const overKm = Math.max(0, walkKm - pace.maxWalkKm);

  return {
    items,
    returnWalk: { km: back.km, minutes: back.minutes, from: order.length ? pos.name : null },
    start: dayStart,
    end: t,
    walkKm,
    walkMinutes,
    waitMinutes,
    problems,
    overMinutes,
    overKm,
    feasible: problems.length === 0 && overMinutes === 0 && overKm === 0,
    cost:
      walkMinutes +
      WEIGHTS.wait * waitMinutes +
      penalty +
      WEIGHTS.overTimePerMinute * overMinutes +
      WEIGHTS.overKmPerKm * overKm,
  };
}
