# Nikki's Toolbox for Windows

One Windows app holding 35 of the toolbox apps, opened as tabs. App files and saved data stay on the computer. Sign-ins, AI and live data go online to each app's usual address.

## Make a new installer

Built and tested on Linux with Node 22. Run these from this folder:

    npm ci
    npm run apps      # download and build every app (needs access to the private repos)
    npm run gather    # collect app files, libraries, fonts and icons
    npm run dist      # dist/Nikkis-Toolbox-Setup.exe

Before `npm run apps`, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for Body Compass. Raise `version` in `package.json` for each release. Delete `.src` to pick up newer app code.

## Add an app

Add its card to the toolbox `index.html`, then one line in `scripts/apps.mjs`. If it needs a build step, add that to `scripts/build-apps.mjs`.

## How it works

- `app/main.js`: window, tabs, menus and permissions
- `app/server.js`: serves each app from disk at its normal web address and passes `/api` calls online
- `app/ui/`: home screen and tab bar
- `test/tour.js`: opens every app and takes pictures; `test/online.js`: checks live calls and saved data; `test/network.js`: checks open, blocked, down and offline networks

The installer and gathered app files are ignored by git because some come from private repos.

## 1.1.0

Bloom at Dusk ships from the adjacent bloom/ folder. Its desktop tab uses a dedicated local origin. To move entries between installations, use Export backup and Restore in Bloom settings. Restoring replaces the destination data.

## Bloom 2.0

Bloom stores its data in IndexedDB under the same desktop origin. The first launch imports the legacy localStorage copy. Automatic updates only affect Bloom’s sandboxed web assets. At startup, the shell checks both production /bloom/release.json manifests and stages matching newer builds for the next launch. It verifies SHA-256 for every allowed file. A failed update leaves the installed copy available. Increase build on both sites and regenerate file hashes for each release. Never include private files in the manifest.

## 2.1.0

Every app keeps its full online features and says plainly when a network blocks them. `app/connection.js` checks each address and tells apart blocked, offline and not answering. A block page is recognized because it lacks the header that Vercel, Cloudflare and Supabase add to every reply. The shell shows a notice under the tabs, a line on the home screen and a Connection page with a list to copy for IT. It checks again every minute while something is unavailable.

When you add an app that goes online, add it to `LIVE` in `scripts/apps.mjs`.

## 2.2.0

Adds Pipkin, which runs fully offline. Its lessons, puzzles and Python are all on disk.

## 2.3.0

Adds Daybook, the planner. It runs fully offline: entries, handwriting and photos are kept in IndexedDB on the computer. To move a planner in from another device, use Settings, then Download backup there and Restore here.

## 2.4.0

Daybook can sign in and sync with other devices. It still works fully offline and without an account.
