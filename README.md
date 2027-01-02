# Roam

**v0.1.0 Beta** · [Preview, release and rollback guide](docs/beta.md)

**Turn a map full of saved places into a day that fits.**

[![Welcome to Roam with a sunlit globe, city search and labels over Asia and Australia](docs/roam-welcome.jpg)](docs/roam-discover.mp4)

[See Roam in action](#roam-in-action) · [Try the demo](#a-60-second-demo) · [Run locally](#run-locally) · [How it works](#how-it-works) · [Data and coverage](#map-coverage-and-limitations)

You’ve saved a café, found a theatre and spotted an exhibition near campus. Can you visit all three and get back by lunch?

Roam is a browser-based travel planner that lets you answer that question while you're still exploring. Save ideas without picking dates. When you're ready, drag them into a day and watch the map and schedule change together.

## Why Roam?

| The planning headache | What you can do in Roam |
| --- | --- |
| “My ideas are scattered across tabs and screenshots.” | Collect places in one drawer. Give them a date later. |
| “I know where I'm staying, but what’s nearby?” | Explore around your accommodation and filter by distance, travel time, transport or price. |
| “The itinerary looks fine until I count the travel.” | See estimated travel between stops, then drag a stop to try another order. |
| “I’m planning a two-week trip and can’t see today clearly.” | Swipe to one day. Expand only the stop you want to edit. |
| “What if I change my mind?” | Try another sequence, play it on the map and undo the change. |

**The map doubles as a working itinerary.** Reorder a stop in Preview and the change carries back to Plan. Give yourself an extra half hour at lunch and the later flexible stops shift with it. A fixed booking stays put, with a warning if the new schedule runs late.

## Roam in action

### Pick a destination

Select a city on the globe or type its name. Move the pointer through **Welcome to Roam** to ripple the letters, then swipe the globe to watch daylight give way to city lights.

[![A ripple passes through the title before a swipe carries the globe into night](docs/globe.webp)](docs/roam-discover.mp4)

[Watch the globe turn from day to night · 10 seconds, MP4](docs/roam-discover.mp4)

<details>
<summary>See the welcome page at night</summary>

![City lights across the Pacific coast and a few faint stars](docs/roam-globe-night.jpg)

</details>

### Explore Singapore

Open the nearby list to compare the National Gallery, Merlion Park and Gardens by the Bay. Tap a heart to keep an idea for later, or zoom in to see cafés and shops along a street.

![Singapore map with category pins and a list of nearby places](docs/roam-explore.jpg)

### Plan a morning in Melbourne

Can you visit two beaches and get back to campus by noon? Add Brighton Beach and St Kilda Beach to a 09:00 departure from Monash. **Play day** follows the trip out and back. With an hour at each beach, the estimated return is 12:11.

[![Adding two beach stops from For you and opening the day preview](docs/planning.webp)](docs/roam-day.mp4)

[Watch the full planning and route playback · 37 seconds, MP4](docs/roam-day.mp4)

<details>
<summary>Compare a shorter morning near campus</summary>

A 09:00 start at Monash leaves time for breakfast at Wholefoods and an hour at Jells Park. Drag a stop to change the order and Roam updates the route and return time.

![Melbourne day planner with a return to campus at 11:16 and photo suggestions below](docs/roam-plan.jpg)

</details>

### Preview the day after dark

Press **Play day** to follow each leg, or drag the clock to see the map change after sunset. The Singapore example includes two hours of visits and an estimated 19 minutes of travel. The dotted line shows stop order.

![Singapore preview with two stops, the itinerary timeline and the map at night](docs/roam-night.jpg)

## A 60-second demo

[Launch Roam locally](#run-locally) and use the example Melbourne trip, **9–25 August 2027**, with a stay at Monash University in Clayton from 9 to 20 August.

1. **Find a place.** Search for **Melbourne** on the welcome screen, select the Australian result and open **Plan**. On Day 1, open the map near campus. Zoom in and select a café. Add it to the day, then pick a second stop.
2. **Test an idea.** Return to Plan. Expand the first stop and type an end time 30 minutes later. Check the new arrival time at the next stop.
3. **Try the reverse.** Open Preview and drag the second stop above the first. Compare the route and return time, then press **Play day**.
4. **Keep the better plan.** Use **Undo** to restore the original order or keep your change. Swipe to Day 2 when you're ready.

## What works today

**Spin the globe.** Drag or scroll over Earth to spin it. Pinch or hold Ctrl or Cmd while scrolling to zoom. With the globe focused, use the arrow keys to rotate, + and − to zoom and 0 to reset zoom. Select the Roam logo or **Change trip** to return to the globe.

**Watch the light change.** At idle, a full turn takes 81 seconds. Each turn triggers a ten-second sunset or sunrise. A faster flick speeds up the transition. The lighting is illustrative. Reduced motion disables automatic rotation, momentum and the title ripple.

**Explore a city.** Try Singapore, Hong Kong, Tokyo or London. Pan the street map to see nearby venues. Zoom in for cafés, shops and smaller sights. Select a pin to check the place, save it or add it to a day. The globe appears only on the welcome screen.

## Plan a day

Drag the selected date in Plan or Preview. Hold near either end to scroll quickly through offscreen dates. Release on the day you want.

1. **Set your trip.** Open the destination pill to change cities, travel dates or the starting point. Accommodation is optional. The trip menu also holds stays, notes, custom places and JSON export.
2. **Explore.** Expand the search bar to browse nearby places as a list or gallery. Large discovery pins include a place name. Hover over a coloured dot to reveal its category icon and name. The glass search bar keeps the map visible underneath. Select a dot to zoom in, then open the place for details. Open Filters for categories, transport, distance and price. More options includes travel time and budgets. Try searching for Swanston in central Melbourne at street zoom.
3. **Collect ideas.** Save with the heart, drag from Saved onto a day, or add directly from a place panel. The looping For you strip uses photographed suggestions. Places without pictures remain available in discovery.
4. **Plan.** Swipe or scroll the date strip. Select **Start** to change your departure time or stay. Use **+** before **End** to add a stop. Open a numbered row to see its address and estimated travel, type start and end times or add notes. On the expanded map, select a name in the floating list to jump to that stop. Drag the dotted handles or focus one and use the up and down arrows. Moving stops recalculates estimated travel and unpinned times. Explicit start times stay fixed and conflicts are flagged.
5. **Preview.** Play one day at a time. The route uses the previous night's stay and that evening's accommodation when available. Select the **End** row in Plan to choose a different finish such as the last activity or Melbourne Airport. Click a visit time to edit it. Reordering in Preview also updates Plan.

**How playback works**

The clock follows the itinerary. Visits and waiting share ten seconds of screen time. Each walk adds three seconds, a drive adds 4.5 seconds and a train, bus or tram adds five seconds. The map darkens around local sunset. Snow dots follow the selected day and a city-specific month list. Singapore and Hong Kong stay clear year-round. Melbourne retains its June–August winter theme for trips to the Victorian snowfields. These effects are decorative. They do not predict weather.

For covered Melbourne routes, Roam renders the overview, travel legs and arrival views in day and night colours before playback. It blends the views during each camera move and releases the temporary images when playback ends. If a street route needs online tiles or a full set of views cannot be prepared, the route stays in frame while the traveller moves. Reduced motion also keeps the camera still.

### Your data

When you switch cities from the welcome screen, Roam keeps a separate local draft for each destination. Search for the same city to reopen its plan on this browser and site. Undo and redo cover up to 50 recent changes in the current session. Export JSON before clearing browser data or switching hosts. There is no account sync or built-in JSON restore. Browsing does not create a persistent catalogue of visited places.

## Run locally

From the repository root, start a static server and open [localhost:8080](http://localhost:8080/).

```sh
python3 -m http.server 8080 --directory dist
```

Use a current browser with gzip DecompressionStream support. Serve the contents of `dist/` together, including `mel/`, `vendor/` and `photos/`. No build, account, API key or database is needed. Opening index.html directly from disk prevents the map from fetching its files.

## Editing the site

The checked-in `dist/index.html` is generated. Edit `scripts/index.template.html` and the JavaScript and CSS files in `dist/`, then run `cd dist && python3 ../scripts/bundle.py` before previewing changes. This embeds the map engine, UI, Melbourne overview, CBD and Clayton street data so the first map can render without extra authenticated requests. Other districts load on demand. The script requires only Python's standard library.

## How it works

Roam uses plain JavaScript, HTML and CSS with Leaflet for interactive maps. Python prepares the map files ahead of time. The browser loads the local overview first, requests finer street data as you zoom and keeps your itinerary on your device.

### Source guide

| File | Responsibility |
| --- | --- |
| [welcome.js](dist/welcome.js) | Globe rotation, lighting, city search and local trip switching |
| [ripple.js](dist/ripple.js) | Interactive pixel ripples on the welcome heading |
| [app.js](dist/app.js) | Trip state, discovery, time estimates and map controls |
| [dates.js](dist/dates.js) | Draggable date strips shared by Plan and Preview |
| [preview.js](dist/preview.js) and [sky.js](dist/sky.js) | Playback clock, synchronised route and rider, camera and seasonal lighting |
| [planner.js](dist/planner.js) | Day strip, itinerary editor, board map and photo carousel |
| [roam.js](dist/roam.js) and [roam.css](dist/roam.css) | Navigation, drawers, hover cards, reordering, undo and redo |
| [world.js](dist/world.js) | Global vector tiles and zoom-dependent styling for the street map |
| [streets.js](dist/streets.js) and [pins.js](dist/pins.js) | Street rendering, preview preparation, marker density and label spacing |
| [bundle.py](scripts/bundle.py) | Static page and compressed overview data |

## Map coverage and limitations

- Melbourne uses locally served street geometry and place files derived from [Geofabrik's Victoria extract](https://download.geofabrik.de/australia-oceania/australia/victoria.html) dated 28 December 2026. The 110,262 mapped records include amenities and transit stops, 7,036 restaurant and takeaway entries and 3,124 café entries. Some records can describe the same business.
- Wide views mix curated landmarks with a geographically distributed sample of named venues across categories. Ranking uses venue type and available listing information as signals. Live popularity data is unavailable. Zoom in for smaller places. Colour-coded filters group food and drink, attractions, events and other venues. Overview and neighbourhood files draw fewer features at wide zooms. Street zoom uses full detail, with smaller cells in dense areas. The two map views share a bounded in-memory cache of geometry. Melbourne place requests bypass persistent caching. Search depends on the names and addresses recorded in the extract.
- Global city lookup uses a local GeoNames file. Global street views use [OpenFreeMap](https://openfreemap.org/) vector data and the [OpenMapTiles schema](https://openmaptiles.org/schema/). Roam reads the current tile template at runtime and draws a simplified street map. Zoom in for paths, buildings and street names. The free service has no guaranteed uptime. Standard OpenStreetMap tiles serve as a fallback when vector requests fail. Follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) when hosting. The welcome globe uses bundled day and night Earth textures.
- Both Explore and Plan decode named points of interest from the global vector tiles. Wide views sample visible areas. Zoom in to see more local records. The app shares recent tiles in memory between the two maps and respects browser HTTP caching. No venue database or paid key is required. If only the fallback street layer is available, new venue pins may be unavailable.
- Global listings can show a nearby road, category, local name, directions and travel estimates. A nearby road is approximate. Event venues do not imply a confirmed event. The optional photo shelf queries English Wikipedia by city centre and includes only images that load. Open a photo card’s details for its source and licence. Coverage, admission prices and photos vary by city.
- Listings are snapshots. Check venue hours, event dates and prices before visiting. Travel times, costs and locations are estimates. Route lines show stop order and do not provide turn-by-turn directions.

## Refresh Melbourne data

The processed files are included. To regenerate them, download [victoria-latest.osm.pbf](https://download.geofabrik.de/australia-oceania/australia/victoria-latest.osm.pbf) and [cities15000.zip](https://download.geonames.org/export/dump/cities15000.zip) to the repository root. Run the following in a Python virtual environment in a clean working copy.

```sh
python3 -m pip install osmium==4.4.0 shapely==2.2.0
cd dist
mv mel ../mel-backup
python3 ../scripts/melbourne.py ../victoria-latest.osm.pbf
python3 ../scripts/compact.py ../cities15000.zip
python3 ../scripts/verify.py
python3 ../scripts/levels.py
python3 ../scripts/bundle.py
```

The verifier checks gzip decoding, place IDs, category counts and cell boundaries. Compare the new manifest with the backup, update the snapshot date and counts here and in the credits, and test the CBD and Clayton before deploying. Keep raw extracts and the backup out of commits.

## Credits

Melbourne geometry and places © OpenStreetMap contributors, distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). GeoNames city data is adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [credits](dist/credits.html) for photography and globe sources, and [vendor](dist/vendor/) for Leaflet and Lucide assets.
