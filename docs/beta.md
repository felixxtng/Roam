# Roam beta releases

The website runs from static files. The Cloudflare account owner connects GitHub once. No laptop, database or runtime secrets are required.

## Cloudflare Pages

1. In Workers & Pages, create a Pages project with Git integration. Grant access only to `felixxtng/Roam`.
2. Select `main` for production. Leave the framework and root directory at their defaults. Set the build command to `bash scripts/pages-build.sh` and the output directory to `dist`.
3. Restrict preview builds to `dev` and enable Cloudflare Access for previews before putting sensitive work there. Preview links are otherwise public. This repository is public too. Never commit secrets.
4. After a successful deployment, open the assigned production URL in a signed-out browser. Search for Melbourne, save a stop, play a day and reload. Check a second city, a narrow viewport and the map at street zoom. Share only the verified production URL.

## Release a change

Push to `dev`, inspect its branch preview and review the diff against `main`. After approval, merge the pull request into `main`. Check that Cloudflare deployed the expected commit and repeat the smoke test. Update the release label in `dist/roam.js` when cutting a new version.

For a broken release, use the Pages deployment history to roll back to a known good production deployment. Revert the faulty change on GitHub before the next production push. A rollback does not restore browser storage.

## Testers and data

Ask testers to include the version from the trip menu, browser, city, steps and expected result. Omit private notes, exact accommodation and travel dates from screenshots. There is no automatic collection of feedback or itineraries.

Each browser and hostname has separate local drafts. Keep using the same beta URL. Legacy drafts load with schema version 1 and are upgraded on save. Unsupported drafts are protected on read. JSON export is available, but there is no import or cloud sync.
