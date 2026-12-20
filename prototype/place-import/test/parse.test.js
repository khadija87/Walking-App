import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseInput, parseLine } from '../src/parse.js';

test('strips bullets, numbers, checkboxes and emoji', () => {
  for (const line of ['- High Line', '* High Line', '• High Line', '1. High Line', '12) High Line', '[ ] High Line', '🌿 High Line 🌿']) {
    assert.equal(parseLine(line).query, 'High Line', line);
  }
});

test('keeps notes after a dash and in brackets', () => {
  assert.deepEqual(parseLine("Joe's Pizza - best slice in town"), {
    raw: "Joe's Pizza - best slice in town",
    query: "Joe's Pizza",
    note: 'best slice in town',
    kind: 'text',
  });
  const katz = parseLine("Katz's Deli (pastrami!)");
  assert.equal(katz.query, "Katz's Deli");
  assert.equal(katz.note, 'pastrami!');
});

test('does not split names that contain a hyphen without spaces', () => {
  assert.equal(parseLine('Saint-Germain-des-Prés').query, 'Saint-Germain-des-Prés');
});

test('reads the name and coordinates from a full Google Maps place URL', () => {
  const entry = parseLine('https://www.google.com/maps/place/Strand+Book+Store/@40.7333,-73.9906,17z/data=!3m1');
  assert.equal(entry.kind, 'google_url');
  assert.equal(entry.query, 'Strand Book Store');
  assert.deepEqual(entry.hint, { lat: 40.7333, lng: -73.9906 });
});

test('decodes accented names in URLs', () => {
  assert.equal(parseLine('https://www.google.com/maps/place/Caf%C3%A9+de+Flore').query, 'Café de Flore');
});

test('flags short Google Maps links, which cannot be read offline', () => {
  assert.equal(parseLine('https://maps.app.goo.gl/abc123').kind, 'short_link');
});

test('splits on new lines and semicolons, skips blanks and removes duplicates', () => {
  const entries = parseInput("Central Park\n\n  \njoe's pizza; Joe’s Pizza\nCENTRAL PARK\nHigh Line");
  assert.deepEqual(entries.map((e) => e.query), ['Central Park', "joe's pizza", 'High Line']);
});

test('empty or junk input gives no entries', () => {
  assert.deepEqual(parseInput(''), []);
  assert.deepEqual(parseInput('-\n•\n🌿'), []);
  assert.deepEqual(parseInput(undefined), []);
});
