# Walking App — Product Brief

_Draft · December 2026_

## 1. The idea

A mobile app that turns a traveler's list of places into realistic, walkable day plans. It groups places by neighborhood, orders them around opening hours, starts and ends each day at the hotel, and adds lunch stops and scenic streets along the way. The app also adjusts plans during the day.

A second mode for locals ("explore new streets near home") is planned for later, to keep people using the app between trips.

## 2. Why start with tourists (not locals)

| | Tourist version | Local "new streets" version |
|---|---|---|
| Founder has the problem | Yes | Partly |
| Routing difficulty | Easier: order a fixed set of places | Harder: generate new loops under time and novelty limits |
| Location-history needs | None | Background tracking (battery, privacy, App Store review) |
| Ways to make money | Trip pass, tour and ticket commissions | Subscription (harder to sell) |
| How often people use it | Low (a few trips a year) | High |

**Decision:** build the tourist version first. Add the local "new streets" mode later.

## 3. Target users

1. **Travelers with a saved list** (for example, pins in Google Maps). They need help turning 40 pins into sensible days. **This is the first audience.**
2. **Travelers without a list.** They need recommendations. This is a bigger group but harder to serve, because it's a content and quality problem.

## 4. Competitors

| Type | Examples | What they miss |
|---|---|---|
| Saved lists | Google Maps | Stores places but doesn't turn them into a walking day |
| Trip planners | Wanderlog, TripIt, Visit A City | Lists and schedules; walking routes are basic or missing |
| Pre-made city walks | GPSmyCity, VoiceMap, Rick Steves | Fixed routes, not built around the user's list or hotel |
| AI trip planners | ChatGPT, Gemini, Mindtrip, Layla | Routes and timing often unrealistic; no guidance on the ground |
| Street-coverage trackers (later, locals) | Wandrer, CityStrides | Track new streets but don't plan routes |

**How we stand out:** walking plans that work on the ground (accurate walking times, opening hours, grouping by neighborhood) and adjust during the day ("I'm tired, route me back to the hotel past a café"). A list of recommendations alone won't beat free AI chat.

## 5. Feature decisions

### Importing places

| Method | Decision | Notes |
|---|---|---|
| Share a place from Google Maps to the app (share button) | MVP | One place at a time; allowed |
| Paste place names, match them to real places | MVP | Show a "did you mean…?" check |
| Google Takeout CSV upload | Later | Official but clunky |
| Google Data Portability API | Later, check access | Last known: limited to EU/EEA users and requires Google's review |
| Scraping shared Google Maps list links | Testing only | Breaks Google's terms and can stop working at any time; never in production |

### Lists and Google apps

- **Create and share lists in the app** (with editing together): MVP or soon after. Shared links open a web page, which brings in new users.
- **Google Calendar export** of day plans: soon after MVP.
- **Open in Google Maps** for step-by-step navigation: soon after MVP (split long days into legs because of the stop limit).
- **Two-way sync with Google Maps saved lists:** not possible; there's no way for apps to write to them.
- **Reading booking emails:** later, using a forward-to address like TripIt's, to avoid Gmail's paid security review.

### Recommendations (users without a list)

- Short onboarding questions: interests, pace, landmarks or off the beaten path, budget, companions.
- Like or skip place cards, which teaches the app more than a form.
- Past trips: a bonus signal later, since most people take few trips a year.
- **Rule:** an LLM may rank and explain places, but never invent them. Every place comes from a real places database with verified location and opening hours.

### Making money

- **Trip pass:** free for one day of planning; pay (around $5–10) for the full trip.
- **Affiliate commissions:** GetYourGuide, Viator, Tiqets, Klook, Booking.com/Expedia. Usually single digits to about 10% of the booking; check current terms.
  - Illustrative math (all numbers are assumptions): $50 average booking × 8% ≈ $4. 10,000 trips a month × 10% who book ≈ $4,000 a month.
  - Must disclose affiliate links (FTC and EU rules).
- **Nightlife:** pub crawls through booking partners are fine. **No marketplace for street promoters** (scam and safety risk, liability, alcohol and age rules, and it's a separate business).

## 6. MVP scope

1. **Input:** hotel, trip dates, walking pace, a list of places (paste or share button), or top sights picked from a short list.
2. **Output:** one walking plan per day, grouped by neighborhood, ordered around opening hours, starting and ending at the hotel, with a lunch stop and a scenic stretch.
3. **During the walk:** route on a map, plus "skip / I'm tired / reroute home."
4. **Money:** trip pass, plus tour and ticket links.
5. **Launch cities:** 3–5 well-tested cities, starting with NYC.

**Not in the MVP:** safety scoring, promoter marketplace, audio tours, the local "new streets" mode, scraping Google lists.

## 7. Technical direction

- **Routing:** a hosted routing API (OpenRouteService or GraphHopper) rather than running our own server at first. Our own logic stays a thin layer that orders places and scores routes.
- **Place data:** Foursquare or Overture Maps, which have looser storage rules than Google Places. With Google, only place IDs can be stored long term.
- **Maps:** Mapbox or MapLibre.
- **Offline:** cache maps and plans, since travelers often have poor data abroad.
- **Vibe coding:** good for the screens, maps and lists. Ordering and scoring logic should be understood, tested and tuned by hand.

## 8. Risks

- **AI chat planners and Google** add trip planning for free, so realistic walking plans have to be our edge.
- **Low usage frequency**, so we need to earn money on each trip and keep acquisition costs low (content marketing, short-form video, city guide pages that rank in search).
- **Importing from Google** will never be seamless.
- **Data quality** (opening hours, closed places) varies by city.
- **Time estimates:** traffic lights and crowds can push walks 15–20% over. Learn each user's pace.

## 9. Testing demand before building much

Make walking plans by hand for about 10 friends' upcoming trips, using their saved lists. Measure:
- Did they follow the plans?
- Where did the plans break (timing, closures, fatigue)?
- Would they pay for a trip pass?

If the answers are positive, build the paste-names import and the day-planning logic first.
