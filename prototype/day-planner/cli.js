// Command-line version:
//   npm run plan                                   -> sample NYC trip
//   npm run plan -- places.json --hotel 40.7497,-73.9877 --start 2027-04-12 --days 3 --pace easy

import { readFile } from 'node:fs/promises';
import { planTrip } from './src/plan.js';
import { SAMPLE_PLACES, SAMPLE_HOTEL } from './src/sample-trip.js';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};

const file = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const places = file ? JSON.parse(await readFile(file, 'utf8')).places : SAMPLE_PLACES;
const [lat, lng] = flag('hotel', `${SAMPLE_HOTEL.lat},${SAMPLE_HOTEL.lng}`).split(',').map(Number);

const plan = planTrip({
  places,
  hotel: { name: file ? 'Hotel' : SAMPLE_HOTEL.name, lat, lng },
  startDate: flag('start', '2027-04-12'),
  numDays: Number(flag('days', 3)),
  pace: flag('pace', 'moderate'),
  dayStart: flag('from', '09:30'),
  dayEnd: flag('to', '18:30'),
});

for (const [i, day] of plan.days.entries()) {
  console.log(`\nDay ${i + 1} · ${day.weekday} ${day.date} · ${day.walkKm} km walking · back at ${day.backAtHotel}`);
  console.log(`  ${day.start}  leave ${plan.hotel.name}`);
  for (const s of day.stops) {
    if (s.type === 'lunch') console.log(`  ${s.start}  lunch break${s.near ? ` near ${s.near}` : ''} (until ${s.end})`);
    else console.log(`  ${s.start}  ${s.name}${s.lunch ? ' (lunch)' : ''}  · ${s.walkMinutes} min walk${s.waitMinutes ? `, ${s.waitMinutes} min wait` : ''} · until ${s.end}`);
  }
  console.log(`  ${day.backAtHotel}  back at hotel (${day.returnWalk.minutes} min walk)`);
}

if (plan.unscheduled.length) {
  console.log('\nNot planned:');
  for (const u of plan.unscheduled) console.log(`  - ${u.name}: ${u.reason}`);
}
