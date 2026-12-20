// Command-line version, handy for quick checks:
//   npm run import -- --city nyc < my-list.txt
//   PROVIDER=sample npm run import -- --city nyc < my-list.txt

import { importPlaces, createProvider } from './src/importer.js';

const args = process.argv.slice(2);
const cityIdx = args.indexOf('--city');
const cityId = cityIdx >= 0 ? args[cityIdx + 1] : 'nyc';

let text = '';
for await (const chunk of process.stdin) text += chunk;

const result = await importPlaces(text, { cityId, provider: createProvider() });
const ICONS = { matched: '✔', review: '?', not_found: '✘', needs_name: '!', error: '✘' };

for (const r of result.results) {
  const found = r.match ? `${r.match.name} — ${r.match.address} (score ${r.match.score})` : r.message ?? 'no match';
  console.log(`${ICONS[r.status]} ${r.status.padEnd(10)} ${r.query || r.raw}\n    ${found}`);
}
console.log('\n' + JSON.stringify(result.summary));
