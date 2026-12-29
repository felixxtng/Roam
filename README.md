# Roam

A browser-based travel planner with a day carousel, a map for discovering places, a saved collection and a route preview. Melbourne has a curated catalogue. Other destinations use Open-Meteo geocoding and Wikipedia geosearch.

## Run locally

From the repository root run `python3 -m http.server 8080 --directory dist` and open http://localhost:8080/. No build, account or API key is needed. Deploy the contents of `dist/` to any static host. Map imagery, geocoding and remote discovery require an internet connection.

## Plan a day

Swipe the day wheel, scroll over it, use the previous/next controls or press the left/right keys. Drag an idea onto the itinerary or a date, or tap +. Expand the map to add more stops, then return to the selected day. Each day starts at the previous night's mapped stay if available. Trip settings, accommodation, notes and JSON export are available under the trip menu.

## Data

The public example is a sample trip. Personal drafts stay in local storage on the current browser and origin. Transport, prices, coordinates and travel times are estimates. Route lines illustrate the order of stops. Dated listings, recurring markets and venues with rotating programmes are distinguished in the catalogue. Verify operating hours, availability and prices directly with each venue.

## Credits

See dist/credits.html for photography and imagery. Maps use Leaflet, MapLibre GL JS, CARTO, OpenStreetMap and Esri imagery. Icons are from Lucide. See dist/vendor for third-party licenses.
