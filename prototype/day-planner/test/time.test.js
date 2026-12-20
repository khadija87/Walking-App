import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toMinutes, formatTime, weekdayOf, addDays, openingWindow, visitMinutes, isMealStop } from '../src/time.js';
import { estimateWalk, getPace, straightLineKm } from '../src/walking.js';

test('clock times round-trip', () => {
  assert.equal(toMinutes('09:30'), 570);
  assert.equal(toMinutes('24:00'), 1440);
  assert.equal(formatTime(570), '09:30');
  assert.equal(formatTime(1019.6), '17:00');
  assert.throws(() => toMinutes('9.30'), /Bad time/);
});

test('weekdays and date arithmetic, across a month end', () => {
  assert.equal(weekdayOf('2027-04-12'), 'mon');
  assert.equal(addDays('2027-04-30', 1), '2027-05-01');
  assert.equal(weekdayOf(addDays('2027-04-12', 2)), 'wed');
});

test('opening hours: default, per-day override, closed day, none given', () => {
  const met = { hours: { default: ['10:00', '17:00'], fri: ['10:00', '21:00'], wed: null } };
  assert.deepEqual(openingWindow(met, 'mon'), { open: 600, close: 1020 });
  assert.deepEqual(openingWindow(met, 'fri'), { open: 600, close: 1260 });
  assert.equal(openingWindow(met, 'wed'), null);
  assert.deepEqual(openingWindow({}, 'wed'), { open: 0, close: 1440 });
});

test('visit length comes from the place, then its category, then a default', () => {
  assert.equal(visitMinutes({ visitMinutes: 15, category: 'tourism/museum' }), 15);
  assert.equal(visitMinutes({ category: 'tourism/museum' }), 150);
  assert.equal(visitMinutes({ category: 'amenity/restaurant' }), 60);
  assert.equal(visitMinutes({}), 45);
  assert.ok(isMealStop({ category: 'amenity/fast_food' }));
  assert.ok(!isMealStop({ category: 'shop/bakery' }));
});

test('walk estimate uses the detour factor and pace', () => {
  const a = { lat: 40.7497, lng: -73.9877 };
  const b = { lat: 40.7527, lng: -73.9772 };
  const walk = estimateWalk(a, b, getPace('moderate'));
  assert.ok(Math.abs(walk.km - straightLineKm(a, b) * 1.3) < 1e-9);
  assert.ok(Math.abs(walk.minutes - (walk.km / 4.5) * 60) < 1e-9);
  assert.throws(() => getPace('sprint'), /Unknown pace/);
});
