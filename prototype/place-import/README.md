# Place import prototype

The first build step from the [product brief](../../docs/product-brief.md): paste a list of places, get back real, mappable places.

It handles what people actually paste:

- bullet and numbered lists, checkboxes, emoji
- notes after a dash or in brackets (`Katz's Deli (pastrami!)`), kept as notes
- full Google Maps place URLs (name and coordinates are read from the URL)
- duplicates (`Joe's Pizza` / `joe’s pizza`)

Each line gets a status:

| Status | Meaning | What the user does |
|---|---|---|
| **Matched** | One clear, nearby match | Nothing |
| **Check this** | A likely match, but a short form ("The Met") or several branches of a chain ("Shake Shack") | Pick from the list or confirm |
| **Not found** | Nothing good enough in this city | Rewrite the name or remove it |
| **Needs a name** | A short `maps.app.goo.gl` link, which can't be read without visiting Google | Paste the place name instead |

Confirmed places can be exported as `places.json`, the input for the day-planning step.

## Running it

Needs Node 20 or newer. There are no dependencies to install.

```bash
cd prototype/place-import
npm start                # live search on OpenStreetMap (Photon), http://localhost:3000
npm run start:offline    # built-in sample of NYC places, no network needed
npm test                 # 22 tests, all offline
```

Command-line version:

```bash
printf "The Met\nHigh Line\nKatz's Deli\n" | npm run import -- --city nyc
```

Cities: `nyc`, `paris`, `london`, `lisbon`, `rome` (see `src/cities.js`).

## How matching works

1. **Search:** the provider returns candidates near the city center (`src/providers/`).
2. **Score** each candidate (`src/match.js`):
   - **name similarity** ignores case, accents, apostrophes and "the"; a typed word that starts a name word counts for less ("deli" → "delicatessen")
   - **distance:** full score inside the city radius, falling off outside it (a Joe's Pizza in Chicago loses to the one in Manhattan)
   - **URL coordinates**, when present, pin the search to within ~300 m, which picks the right branch of a chain
3. **Decide:** ≥ 80% with a clear lead is *Matched*; ≥ 45% is *Check this*; two candidates within 10 points of each other always go to *Check this*.

## Providers

| Provider | Use | Notes |
|---|---|---|
| `photon` (default) | Live search | Free OpenStreetMap search at photon.komoot.io, no key. Fair use only: low request rates (the importer waits 350 ms between lookups) and an identifying User-Agent. Run your own instance or switch providers before real users. |
| `sample` | Tests and offline demos | 18 real NYC places with approximate coordinates |

Adding Foursquare or Overture means writing one more file in `src/providers/` with a `search(query, { center })` function that returns `{ id, name, address, category, lat, lng, source }`.

## Known limits

- **Live search wasn't tested in the build environment** (its network blocks Photon). The Photon request and response handling is covered by tests with a mocked response. Try `npm start` locally and adjust the thresholds in `src/match.js` if real results look off.
- OpenStreetMap's coverage of restaurants and shops is weaker than Google's; famous sights are well covered.
- Nicknames with no shared words (`MoMA`, `the Cloisters` vs `Met Cloisters`) need an alias list or an LLM step that suggests the full name before searching.
- Lines are split on new lines and semicolons only, not commas, because many names and addresses contain commas.
