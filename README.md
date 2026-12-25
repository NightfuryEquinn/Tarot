# Midnight Arcana

A tarot reading app in English and Simplified Chinese. It is a static site that can be installed and used offline. Built with Next.js, TypeScript, Tailwind CSS, Anime.js, Three.js, and Lenis.

## Features

- **Four spreads:** three cards (default), five cards, Celtic Cross, and twelve months plus a guide card.
- **Readings:** ask an optional question, shuffle, choose cards, and reveal them. The report explains each card in its position, how the cards connect, and a next step.
- **Past rituals:** every finished reading is kept on the device and can be reopened or deleted.
- **Card library:** all 78 Rider–Waite–Smith cards with upright and reversed meanings, search, and filters.
- **History & Stories:** a tarot timeline and an article for each card.
- **Accessibility:** keyboard controls and reduced motion. Readings also work without WebGL.
- **Private:** no account, server, or AI service. Questions and readings stay in the browser.

## Development

Requires Node.js 22.13+ or 24.

```sh
npm ci
npm run dev
npm run check   # types, history content, and readings
npm run build   # static site and service worker in out/
```

After a build, `node scripts/check-history.mjs --export` checks the exported history pages and the offline file list.

There are no automated browser tests. Check layout, animation, and offline use by hand.

Host `out/` at the root of an HTTPS domain. The service worker runs only in production builds.

## How it works

- `src/lib/reading.ts`: shuffle, saved state, card connections, and report text.
- `src/lib/guidance.ts`: what each card means in each position, and topic tips.
- `src/lib/pastRituals.ts`: saves finished readings.
- `src/lib/topics.ts`: matches the question to a topic by keyword. Unclear questions get a general reading.
- `src/lib/ritualWebGL.ts` and `burnRenderer.ts`: card and reveal effects, using one shared WebGL renderer.
- `src/data/`: card meanings, history articles, and Chinese interface text.
- `scripts/build-offline.mjs`: generates the service worker and offline file list.

The card order and orientations are set and saved when the shuffle starts. You can shuffle again until you choose a card. An annual spread keeps its starting month.

## Storage and offline use

The current reading, past rituals, language, and motion setting are saved in `localStorage`. There is no sync. Clearing browser data removes them.

A past ritual stores only its date, spread, topic, cards, and question: under 100 bytes plus the question. The report is rebuilt from the cards, so it always matches the original, in either language. Changing the wording in `reading.ts`, `guidance.ts`, or the card data also changes how old rituals read.

The first visit downloads the whole site, including artwork and music (about 25 MB). It works offline once the menu shows “Ready offline”. Updates wait until the user accepts them. Browsers may clear this data; opening the site online downloads it again.

To install on iOS, use Safari → Share → Add to Home Screen.

## License

The code is under the [MIT License](LICENSE). The background music is not: it was made with Suno's free plan and is for **personal, non-commercial use only**. This website is a personal, non-commercial project. Remove or replace the files in `public/audios/` before any commercial use.

## Credits

Illustrated by Pamela Colman Smith under the direction of Arthur Edward Waite, 1909. Artwork, font, and music sources are in [ASSET_SOURCES.md](ASSET_SOURCES.md).
