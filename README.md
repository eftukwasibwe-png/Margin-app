# The Margin

Small news from far away. Every story real, reported and linked.

An installable Android app (a progressive web app, or PWA) for The Margin. Every morning a Claude agent adds a new edition of obscure-but-real world news.

## How it fits together

```
index.html             the app (edition view, filters, search, saved stories, share)
manifest.webmanifest   app name, icons and colours, so Android can install it
sw.js                  offline support: caches the app and every edition you've opened
icons/                 app icons (standard + maskable for Android)
editions/index.json    list of editions, newest first
editions/YYYY-MM-DD.json  one file per day's edition
```

The daily agent writes `editions/<date>.json` and adds an entry to `editions/index.json`. The app picks up new editions whenever you open it or tap **Refresh**.

## Install on Android

1. Open the GitHub Pages address in Chrome on your phone.
2. Tap **Install app** on the banner, or use Chrome's ⋮ menu → **Install app** / **Add to Home screen**.
3. The Margin then opens full-screen from its own icon, like any other app, and works offline for editions you've already read.

## Publish on GitHub Pages

1. Create a public repository, e.g. `the-margin`, and upload all these files to it.
2. Go to **Settings → Pages**, set **Source: Deploy from a branch**, then choose **Branch: main** and **/ (root)**, and save.
3. After a minute the app is live at `https://<your-username>.github.io/the-margin/`.

## Put it in the Google Play Store (optional)

1. Go to https://www.pwabuilder.com and enter the GitHub Pages address.
2. Choose **Package for stores → Android**. It builds a signed Android package (`.aab`) and a test `.apk`.
3. Upload the `.aab` to the Google Play Console. Google charges a one-off developer registration fee.
4. PWABuilder also gives you an `assetlinks.json` file. Put it in a `.well-known/` folder in the repo so the app opens without a browser bar.

## Edition format

```json
{
  "date": "2026-11-30",
  "generatedAt": "2026-11-30T23:00:00Z",
  "note": "One line from the editor",
  "stories": [{
    "id": "short-id", "lead": true,
    "headline": "...", "place": "...", "country": "...",
    "region": "Africa | Americas | Asia | Europe | Middle East | Oceania",
    "category": "Animals | Science | Places | People | Mishaps | Culture | History",
    "date": "YYYY-MM-DD", "summary": "...", "why": "...",
    "source": "Outlet", "url": "https://...", "obscurity": 1
  }]
}
```
