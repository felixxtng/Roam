# Roam

Roam is a browser-based travel planner. Explore a map, collect places, organise one day at a time and preview the itinerary. The example trip covers 9–25 August 2027 in Melbourne, with a stay at Monash University in Clayton.

**Coverage today** — Search cities worldwide. Detailed street discovery, venue data and the bundled satellite overview focus on Melbourne and Victoria. You can add custom stops and stays elsewhere.

## Run locally

From the repository root, start a static server and open [localhost:8080](http://localhost:8080/).

```sh
python3 -m http.server 8080 --directory dist
```

Use a current browser with gzip DecompressionStream support. Serve the contents of `dist/` together, including `mel/`, `vendor/` and `photos/`. No build, account, API key or database is needed. Opening index.html directly from disk prevents the map from fetching its files.

## Editing the site

The checked-in `dist/index.html` is generated. Edit `scripts/index.template.html` and the JavaScript and CSS files in `dist/`, then run `cd dist && python3 ../scripts/bundle.py` before previewing changes. This embeds the map engine, UI, Melbourne overview, CBD and Clayton street data so the first map can render without extra authenticated requests. Other districts load on demand. The script requires only Python's standard library.

## Plan a day

1. **Set your trip.** Open the destination pill to change cities, travel dates or the starting point. Accommodation is optional. Use the trip settings below the board to manage stays, notes and exports.
2. **Explore.** Expand the search bar to browse nearby places as a list or gallery. Hover over a marker for a quick look or select it for details. Open Filters for categories, transport, distance and price. More options includes travel time and budgets. Try searching for Swanston in central Melbourne at street zoom.
3. **Collect ideas.** Save with the heart, drag from Saved onto a day, or add directly from a place panel. The looping For you strip uses photographed suggestions. Places without pictures remain available in discovery.
4. **Plan.** Swipe or scroll the date strip. Expand a numbered stop to edit its time, duration, address, travel mode and notes. Drag the dotted handles or focus one and use the up and down arrows. Moving stops recalculates estimated travel and unpinned times. Explicit start times stay fixed and conflicts are flagged.
5. **Preview.** Play one day at a time. The route uses the previous night's stay and that evening's accommodation when available. Under Departure & destination, choose a different finish such as the last activity or Melbourne Airport. Reordering in Preview also updates Plan.

### Your data

Drafts and saved places live in local storage for this browser and site. Undo and redo cover up to 50 recent changes in the current session. Export JSON before clearing browser data or switching hosts. There is no account sync or built-in JSON restore. Browsing does not create a persistent catalogue of visited places.

### Source guide

| File | Responsibility |
| --- | --- |
| [app.js](dist/app.js) | Trip state, discovery, time estimates and daily playback |
| [planner.js](dist/planner.js) | Day strip, itinerary editor, board map and photo carousel |
| [roam.js](dist/roam.js) and [roam.css](dist/roam.css) | Navigation, drawers, hover cards, reordering, undo and redo |
| [streets.js](dist/streets.js) and [pins.js](dist/pins.js) | Street rendering, on-demand data, marker density and labels |
| [bundle.py](scripts/bundle.py) | Static page and compressed overview data |

## Map coverage and limitations

- Melbourne uses locally served street geometry and place files derived from [Geofabrik's Victoria extract](https://download.geofabrik.de/australia-oceania/australia/victoria.html) dated 28 December 2026. The 110,262 mapped records include amenities and transit stops, 7,036 restaurant and takeaway entries and 3,124 café entries. Some records can describe the same business.
- Wide views mix curated landmarks with a geographically distributed sample of named venues across categories. Ranking uses venue type and available listing information as signals. Live popularity data is unavailable. Zoom in for smaller places. Colour-coded filters group food and drink, attractions, events and other venues. Overview and neighbourhood files draw fewer features at wide zooms. Street zoom uses full detail, with smaller cells in dense areas. The two map views share a bounded in-memory cache of geometry. Place requests bypass persistent caching. Search depends on the names and addresses recorded in the extract.
- Global city lookup uses a local GeoNames file. Wider views and areas outside local coverage use online OpenStreetMap tiles. Follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) when hosting. The globe and Victorian satellite overview use bundled imagery. Imagery dates vary.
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

Melbourne geometry and places © OpenStreetMap contributors, distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). GeoNames city data is adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [credits](dist/credits.html) for photography, globe and satellite sources, and [vendor](dist/vendor/) for Leaflet and Lucide assets.
