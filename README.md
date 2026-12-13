# The Margin

Small news from far away. Every story real, reported and linked.

An installable app for Android and iPhone (a progressive web app, or PWA) for The Margin. Every three hours a Claude agent updates the day's edition: Headlines, Bubbling under and The Margin.

## How it fits together

```
index.html             the app (postcard deck, three sections, saved stories, follow, share)
manifest.webmanifest   app name, icons and colours, so Android can install it
sw.js                  offline support: caches the app and every edition you've opened
icons/                 app icons (standard + maskable for Android)
editions/index.json    list of editions, newest first
editions/YYYY-MM-DD.json  one file per day's edition
editions/uk/index.json  list of UK editions, newest first
editions/uk/YYYY-MM-DD.json  one file per day's UK edition (same format, plus "nation" on every item)
editions/ug/            Uganda editions (same format; "nation" holds the region), updated once a day
editions/ke/, editions/za/  old Kenya and South Africa editions (no longer shown or updated)
vault/anchors.json     your Degrees anchors, encrypted (written by the app, read by the Degrees editor)
tools/vault.mjs        encrypts and decrypts the anchors vault
```

The second tab in the bottom bar is the reader's own country (UK or Uganda), chosen in the app and stored on the device, with an optional second country. Degrees shows Uganda routes only when it is opened from the Uganda page. Degrees anchors are kept privately in the claude.ai version; the public edition files hold anchor names and general impacts only.

### Editing anchors in the Android app

Anchors can also be edited in the installed app (Degrees → Your anchors → Manage). The app encrypts them on the phone and saves the result to `vault/anchors.json` in this repo, so the public repo only ever holds scrambled text:

- **Encryption:** AES-256-GCM with a key derived from the anchors passphrase (PBKDF2-SHA256, 310,000 rounds). The file shows only its format and `updatedAt` in clear text.
- **Connecting a phone:** one-off, with a GitHub fine-grained personal access token (repository: `margin-app` only; permission: Contents, read and write) and the anchors passphrase. Both stay in that phone's storage; **Disconnect this phone** removes them.
- **The Degrees editor:** decrypts the vault with `tools/vault.mjs` (passphrase from the `MARGIN_VAULT_KEY` environment variable) and uses whichever copy, the vault or the claude.ai one, was edited most recently, then brings the other copy up to date.

The daily agent writes `editions/<date>.json` and adds an entry to `editions/index.json`. The app picks up new editions whenever you open it or tap **Refresh**.

## Install on Android

1. Open the GitHub Pages address in Chrome on your phone.
2. Tap **Install app** on the banner, or use Chrome's ⋮ menu → **Install app** / **Add to Home screen**.
3. The Margin then opens full-screen from its own icon, like any other app, and works offline for editions you've already read.

## Install on iPhone or iPad

You don't need GitHub on the phone. The app's address is:

**https://eftukwasibwe-png.github.io/Margin-app/**

1. Open that address in **Safari** (on iOS 16.4 or later, Chrome and Edge work too).
2. Tap the **Share** button (the square with an arrow pointing up), scroll down and tap **Add to Home Screen**, then **Add**.
3. The Margin then opens full-screen from its own icon on your Home Screen. The app also shows these steps the first time you open it in Safari.

Notifications on iPhone work only from the Home Screen app (iOS 16.4 or later). iPhones don't let web apps check for news in the background, so the bell sends the latest stories when you tap it, but the automatic background alerts are Android-only for now.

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

Each edition has three sections: `headlines` (the big stories everyone is covering), `bubbling` (the Bubbling under watchlist) and `stories` (The Margin). Older editions without `headlines` still open; the Headlines section simply doesn't show.

```json
{
  "date": "2026-12-06",
  "generatedAt": "2026-12-06T00:40:00Z",
  "note": "One or two sentences from the editor",
  "headlines": [{
    "id": "short-id", "headline": "...", "place": "...", "country": "...", "region": "...",
    "category": "Politics | Conflict | Economy | Climate | Disaster | Science | Health | Technology | Society | Sport",
    "date": "YYYY-MM-DD", "summary": "...", "missed": "the angle most outlets missed (optional)",
    "source": "Reuters", "url": "https://...", "coveredBy": ["Reuters", "BBC"],
    "calledIt": {"id": "bubbling-id", "flagged": "YYYY-MM-DD", "headline": "..."},
    "lat": 46.2, "lon": 6.15
  }],
  "bubbling": [{
    "id": "stable-id", "headline": "...", "place": "...", "country": "...", "region": "...", "category": "...",
    "date": "YYYY-MM-DD", "summary": "...", "why": "how it could get big",
    "source": "Outlet", "url": "https://...", "obscurity": 4,
    "signal": "low | medium | high", "firstFlagged": "YYYY-MM-DD", "watchFor": "the trigger to watch",
    "momentum": [{"date": "YYYY-MM-DD", "text": "what happened"}],
    "lat": -17.75, "lon": 178.05
  }],
  "stories": [{
    "id": "short-id", "lead": true,
    "headline": "...", "place": "...", "country": "...",
    "region": "Africa | Americas | Asia | Europe | Middle East | Oceania",
    "category": "Animals | Science | Places | People | Mishaps | Culture | History",
    "date": "YYYY-MM-DD", "summary": "...", "why": "...",
    "source": "Outlet", "url": "https://...", "obscurity": 1, "lat": 0, "lon": 0
  }],
  "track": {"since": "YYYY-MM-DD", "flagged": 5, "mainstream": 1, "avgLeadDays": 3.0,
            "promoted": [{"id": "bubbling-id", "flagged": "YYYY-MM-DD", "date": "YYYY-MM-DD"}]}
}
```

Every item carries `lat`/`lon`, which the app uses to draw the country outline with a red dot on postcards, watchlist cards and Margin tiles.

## UK page

The **UK** tab in the bottom bar shows a British edition with the same three sections and rules, applied to UK stories. A separate UK editor writes `editions/uk/<date>.json` and `editions/uk/index.json` (and `uk-editions/<date>` in the claude.ai database). Every UK item also carries `"nation"`: `England`, `Scotland`, `Wales`, `Northern Ireland` or `UK-wide`, which drives the nation filter. Map dots use `lat`/`lon` as usual.

## Degrees page

The **Degrees** tab in the bottom bar shows how far each story is from you, like six degrees of Kevin Bacon for the news. **To you** traces stories link by link to your anchors (London, weekly shop, energy bills, Tube commute, pension, phone & tech); **To the headlines** traces small stories to today's front page. A network at the top shows the whole edition on rings of 1° to 5°; tap a dot (or a chip) to see its route as a vertical thread. The panels from "Today at a glance" down only appear when the selected route is 2 links or fewer.

A separate Degrees editor writes a `degrees` block into the world edition (`editions/<date>.json` and the claude.ai `editions/<date>` document) a little after each edition update, and adds `"degrees": "<its generatedAt>"` to that date's entry in `editions/index.json`. Every story in it carries its own headline, so it never depends on the other lists staying unchanged.

```json
"degrees": {
  "v": 1, "generatedAt": "...", "basedOn": {"world": "<edition generatedAt>", "uk": "<UK edition generatedAt>"},
  "anchors": [{"id": "shop", "label": "Weekly shop", "end": "Your weekly shop"}],
  "you": [{"id", "ed": "world|uk", "sec": "head|bub|margin", "headline", "place", "category", "source", "url", "short",
           "anchor": "<anchor id>", "route": [{"node", "type": "SUPPLY|MONEY|TECH|PEOPLE|LAW|CLIMATE|YOU", "str": "s|l|a", "why", "source", "url"}]}],
  "front": {"hubs": [{"id", "ed", "headline", "short"}], "stories": [{..., "hub": "<hub id>", "route": [...]}], "far": [{...story fields}]},
  "week": {"days", "counts": {"MONEY": 9}, "prevTop", "topAnchor"},
  "moved": [{"headline", "flagged", "date", "bigScore", "ed"}], "callRate": {"rated", "made"}
}
```

`route[0]` is the story itself; the route's length is its number of degrees (at most 5). `str` is `s` for a sourced fact (solid line, needs `url`), `l` for likely but not certain (dashed), and `a` for the last hop to one of your anchors.
