# Day planner prototype

The second build step from the [product brief](../../docs/product-brief.md). It takes the places exported by the [import prototype](../place-import/) and turns them into one walking loop per day, starting and ending at the hotel.

For each day you get:

- the order to visit places in, with walking time and distance for each leg
- arrival times, waits for opening, and how long to spend at each place
- lunch: a restaurant on the list is used if you reach it between 11:30 and 14:30; otherwise a 45-minute lunch break is added, before a long visit that would run past lunchtime
- when you're back at the hotel, and the day's total walking

Places that can't be planned are listed with a reason: closed on every trip day, too far to walk there and back at this pace, or no room left within the walking limit.

## Running it

Needs Node 20 or newer. There are no dependencies to install.

```bash
cd prototype/day-planner
npm start        # http://localhost:3001: load a places.json or use the sample NYC trip
npm test         # 16 tests
npm run plan     # sample trip in the terminal
npm run plan -- places.json --hotel 40.7497,-73.9877 --start 2027-04-12 --days 3 --pace easy --from 09:30 --to 18:30
```

## How it works

1. **Split into days by direction.** Places are sorted by compass direction from the hotel and days are filled in that order, so each day covers one part of the city. Every starting direction is tried and the best split is kept (most places planned, then least walking).
2. **Fit leftovers.** A place that didn't fit (closed that day, day too long) is tried on every other day. If it still doesn't fit, another place can move to a different day to make room.
3. **Rebalance.** Single places move between days while that reduces walking, with a preference for days of similar length.
4. **Order each day** (`src/route.js`): start by always walking to the nearest place, then improve by reversing stretches of the route and moving single stops. Every candidate order is scored by simulating the whole day (`src/schedule.js`), so opening hours and lunch timing count, not just distance.

### Paces

| Pace | Walking speed | Max walking per day |
|---|---|---|
| Easy | 4.0 km/h | 8 km |
| Moderate | 4.5 km/h | 13 km |
| Lots of walking | 5.0 km/h | 18 km |

### Opening hours and visit length

Places can carry simple opening hours, and a place without hours is treated as always open:

```json
"hours": { "default": ["10:00", "17:00"], "fri": ["10:00", "21:00"], "wed": null }
```

Visit length comes from `visitMinutes` on the place if set, otherwise from its category (a museum is 150 min, a park 50, a restaurant 60, a bakery 20; see `src/time.js`).

The import step doesn't fetch opening hours yet, so imported places are treated as always open. The sample trip's hours are **examples for testing, not verified current hours**.

## Known limits

- **Walking estimates are straight-line distance × 1.3**, not real street routes. That's a decent average for Manhattan's grid but wrong near rivers, parks and bridges. Next step: use a walking-route service (OpenRouteService or GraphHopper) for the legs of the final plan.
- **Walking only.** Faraway places (the Met Cloisters, or the Brooklyn Bridge from a Midtown hotel) get left out instead of suggesting the subway one way. Adding transit legs is the obvious next feature.
- **Long places are a single point.** The High Line is 2.3 km long, but the planner treats it as one spot.
- **No scenic routing yet.** Legs are the shortest walk; tree-lined or waterfront detours come later.
- **No priorities.** Every place counts the same; a "must see" flag would protect places from being the ones left out.
- Fine for trips up to about 40 places; the search isn't tuned beyond that.
