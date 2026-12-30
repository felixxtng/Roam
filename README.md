# Roam

Roam is a browser-based travel planner. Explore a map, collect places, organise one day at a time and preview the itinerary. The example trip covers 9–25 August 2027 in Melbourne, with a stay at Monash University in Clayton.

## Run locally

From the repository root, start a static server and open [localhost:8080](http://localhost:8080/).

```sh
python3 -m http.server 8080 --directory dist
```

Use a current browser with gzip DecompressionStream support. Serve the contents of `dist/` together, including `mel/`, `vendor/` and `photos/`. No build, account, API key or database is needed. Opening index.html directly from disk prevents the map from fetching its files.

## Editing the site

The checked-in `dist/index.html` is generated. Edit `scripts/index.template.html` and the JavaScript and CSS files in `dist/`, then run `cd dist && python3 ../scripts/bundle.py` before previewing changes. This embeds the map engine, UI, Melbourne overview, CBD and Clayton street data so the first map can render without extra authenticated requests. Other districts load on demand. The script requires only Python's standard library.

## Try the planner

1. **Explore** starts in street view. Zoom in to see venues and amenities. Select Restaurants in central Melbourne and enter “Swanston” to filter visible places by name or recorded address. Other filters include category, season, transport, time, distance and price.
2. **Save places** with the heart, or add them directly to a day. The planning board has a straight date strip. Swipe, scroll or use the arrows to change days. Drag a suggestion to a date or use the plus button. Expand the day map to explore around the previous night's accommodation.
3. **Trip preview** shows the order of mapped stops. Edit stays, travel, activities and notes on the board. Export a JSON copy before clearing browser data or changing hosts.

Drafts and selected places stay in local storage for the current browser and site. There is no account sync. Browsing does not create a persistent catalogue of visited places.

## Map coverage and limitations

- Melbourne uses locally served street geometry and place files derived from [Geofabrik's Victoria extract](https://download.geofabrik.de/australia-oceania/australia/victoria.html) dated 28 December 2026. The 110,262 mapped records include amenities and transit stops, 7,036 restaurant and takeaway entries and 3,124 café entries. Some records can describe the same business.
- Discovery prioritises selected visitor attractions at wider zooms and draws smaller places at street level. Colour-coded filters group food and drink, attractions, events and other venues. Overview and neighbourhood files draw fewer features at wide zooms. Street zoom uses full detail, with smaller cells in dense areas. The two map views share a bounded in-memory cache of geometry. Place requests bypass persistent caching. Search depends on the names and addresses recorded in the extract.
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
