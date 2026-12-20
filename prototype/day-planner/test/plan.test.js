import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planTrip } from '../src/plan.js';
import { simulateDay } from '../src/schedule.js';
import { orderStops } from '../src/route.js';
import { getPace } from '../src/walking.js';
import { toMinutes } from '../src/time.js';
import { SAMPLE_PLACES, SAMPLE_HOTEL } from '../src/sample-trip.js';

const ctx = (weekday = 'mon', overrides = {}) => ({
  hotel: SAMPLE_HOTEL, weekday, pace: getPace('moderate'), dayStart: toMinutes('09:30'), dayEnd: toMinutes('18:30'), ...overrides,
});
const byName = (name) => SAMPLE_PLACES.find((p) => p.name.startsWith(name));
const visits = (day) => day.stops.filter((s) => s.type === 'visit');
const samplePlan = (overrides = {}) =>
  planTrip({ places: SAMPLE_PLACES, hotel: SAMPLE_HOTEL, startDate: '2027-04-12', numDays: 3, pace: 'moderate', ...overrides });

test('waits for opening time and flags a closed place', () => {
  const early = simulateDay([byName('Museum of Modern Art')], ctx('mon', { dayStart: toMinutes('09:00') }));
  assert.ok(early.items[0].wait > 0);
  assert.equal(early.items[0].start, toMinutes('10:30'));
  assert.ok(early.feasible);

  const closed = simulateDay([byName('The Metropolitan')], ctx('wed'));
  assert.deepEqual(closed.problems, [{ place: 'The Metropolitan Museum of Art', issue: 'closed' }]);
  assert.ok(!closed.feasible);
});

test('a restaurant at lunchtime counts as lunch; otherwise a lunch break is added', () => {
  const withPizza = simulateDay([byName('Little Island'), byName("Joe's"), byName('Washington')], ctx('mon', { dayStart: toMinutes('11:00') }));
  const pizza = withPizza.items.find((i) => i.place?.name === "Joe's Pizza");
  assert.ok(pizza.lunch);
  assert.ok(!withPizza.items.some((i) => i.type === 'lunch'));

  const noFood = simulateDay([byName('Central Park'), byName('The Metropolitan')], ctx('mon'));
  const lunch = noFood.items.find((i) => i.type === 'lunch');
  assert.ok(lunch, 'expected a lunch break');
  assert.ok(lunch.start >= toMinutes('11:30') && lunch.start <= toMinutes('13:30'), `lunch at ${lunch.start}`);
});

test('ordering a day removes back-and-forth', () => {
  // Downtown stops given in a zig-zag order.
  const zigzag = ['Strand', 'Little Island', 'Washington', 'Chelsea Market', "Joe's"].map(byName);
  const { sim } = orderStops(zigzag, ctx());
  const naive = simulateDay(zigzag, ctx());
  assert.ok(sim.walkKm < naive.walkKm - 1, `${sim.walkKm} vs ${naive.walkKm}`);
  assert.ok(sim.feasible);
});

test('the sample trip: every day is a feasible loop from the hotel', () => {
  const plan = samplePlan();
  assert.equal(plan.days.length, 3);
  for (const day of plan.days) {
    assert.ok(day.walkKm <= getPace('moderate').maxWalkKm, `${day.date}: ${day.walkKm} km`);
    assert.ok(day.backAtHotel <= '18:30', `${day.date}: back at ${day.backAtHotel}`);
  }
  const planned = plan.days.flatMap(visits).map((s) => s.name);
  assert.equal(new Set(planned).size, planned.length, 'no place twice');
  assert.equal(planned.length + plan.unscheduled.length, SAMPLE_PLACES.length, 'every place accounted for');
});

test('the Met is never planned on a Wednesday, when it is closed', () => {
  const plan = samplePlan();
  const wednesday = plan.days.find((d) => d.weekday === 'wed');
  assert.ok(!visits(wednesday).some((s) => s.name === 'The Metropolitan Museum of Art'));
  assert.ok(plan.days.some((d) => visits(d).some((s) => s.name === 'The Metropolitan Museum of Art')));
});

test('places too far for the pace are left out with a reason', () => {
  const plan = samplePlan();
  const cloisters = plan.unscheduled.find((u) => u.name === 'The Met Cloisters');
  assert.match(cloisters.reason, /Too far/);
});

test('more walking fits more places', () => {
  const easy = samplePlan({ pace: 'easy' });
  const lots = samplePlan({ pace: 'lots' });
  assert.ok(lots.unscheduled.length < easy.unscheduled.length);
});

test('a place closed on every trip day is reported as such', () => {
  const plan = samplePlan({ startDate: '2027-04-14', numDays: 1 }); // a Wednesday
  const met = plan.unscheduled.find((u) => u.name === 'The Metropolitan Museum of Art');
  assert.equal(met.reason, 'Closed on every day of your trip.');
});

test('handles no places and more days than needed', () => {
  assert.deepEqual(samplePlan({ places: [] }).days.map((d) => d.stops.length), [0, 0, 0]);
  const plan = samplePlan({ places: [byName('High Line')], numDays: 2 });
  assert.equal(plan.days.flatMap(visits).length, 1);
});

test('accepts the import step’s export format', () => {
  const exported = { name: 'High Line', id: 'osm:way:1', address: 'Chelsea', category: 'leisure/park', lat: 40.748, lng: -74.0048, source: 'photon', note: null, input: '- High Line' };
  const plan = samplePlan({ places: [exported], numDays: 1 });
  assert.equal(visits(plan.days[0])[0].name, 'High Line');
});

test('rejects bad input', () => {
  assert.throws(() => samplePlan({ places: [{ name: 'X' }] }), /lat and lng/);
  assert.throws(() => samplePlan({ hotel: {} }), /hotel/);
  assert.throws(() => samplePlan({ startDate: '12/04/2027' }), /startDate/);
  assert.throws(() => samplePlan({ numDays: 0 }), /numDays/);
  assert.throws(() => samplePlan({ dayStart: '17:00', dayEnd: '18:00' }), /2 hours/);
});
