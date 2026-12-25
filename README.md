# Midnight Arcana

A multi-spread tarot ritual built with **Next.js, TypeScript, Tailwind CSS, Anime.js, and Three.js**. Static, installable, and available offline after its first complete download.

## Experience

A quiet tarot ritual inspired by the Japanese concept of ma: set an optional intention, start and stop the shuffle at your own pace, choose the cards for your spread from the complete deck, turn them one at a time, and explore their connections. A four-step progress indicator and a persistent chosen-card tray make the ritual easy to follow.

- All 78 original Rider–Waite–Smith illustrations, upright/reversed interpretations, advice, and shared thematic tags.
- The default five-card spread retains five positions: present situation, challenge, underlying influence, advice, and possible outcome.
- Searchable, filterable deck library with both orientations and per-card provenance.
- Complete English and Simplified Chinese interfaces and interpretations; switching languages preserves the reading.
- Offline topic-aware explanations connect every spread position, upright/reversed meanings, practical guidance, and reflection prompts. Questions remain on your device.
- A custom keyboard-accessible language dropdown, 14px minimum interface text, and aligned card-library tiles.
- Private browser-local progress, optional background music, reduced motion, keyboard controls, and offline installation.

## Additional spreads and interpretation

- Three-Card: past influences, present situation, possible future.
- Celtic Cross: ten positions with a cross and staff layout. A sideways crossing card retains its independently drawn orientation.
- Annual: twelve months starting with the current local month, plus an overall guide drawn last. The saved start month remains fixed across reloads and language changes. Reports include four quarterly chapters.
- Choose a spread and optional topic override before shuffling. Automatic topic detection supports English and Chinese; ambiguous questions use general guidance.
- Authored applications combine position roles, orientation-specific themes, and topic. Connections favor positional relevance, different themes, and wider coverage. Everything runs locally without an AI service.
- Decorative ritual focus fading is removed. Navigation remains available, with restrained keyboard focus indicators. Library tiles align at their tops; credits links underline independently on hover.

## History & Stories

`/history/` introduces tarot's history with a timeline and a bilingual searchable directory. Each of the 78 cards has a static article at `/history/<card-id>/`, with historical context, artwork evolution, visual details, modern interpretation, and linked sources. Stories distinguish documented evidence from later symbolism and credit Pamela Colman Smith. The library's card dialog links to its article, and articles link back to the corresponding meaning through `/cards/?card=<card-id>`.

The history content lives separately from reading interpretations in the `history-*.ts` data files. Full articles are passed only to their own pages; the directory receives teasers. Both languages and all article routes join the existing offline download. Reference websites themselves require a connection. Query and suit filters stay in the URL when opening an article and returning to the collection.

`npm run check` now includes history content validation: complete bilingual coverage, unique teasers, usable source URLs, artwork, and article length. After building, run `node scripts/check-history.mjs --export` to check every history route in the static output and offline manifest. Actual browser layout and offline navigation require a connected browser for manual QA.

## Development

Use Node.js 22.13+ or 24 and npm.

```sh
npm ci
npm run dev
npm run check
npm run build
```

The production build exports static pages to `out/`, then generates a service worker and asset manifest from the complete output. Host that directory at the root of an HTTPS origin. There is no application server, database, API key, or server action. Development does not register a service worker.

`.openai/hosting.json` retains the existing Sites identity and output directory. The GitHub integration branch is `develop`.

## Visual system and animation

Version 2.0.0 pairs a three-color dark palette with local Cormorant Garamond and Manrope. The original card faces remain in full color. The opening screen leads into the ritual, and the top-right controls open the full-screen menu or pause and resume music.

Anime.js animates the shuffle, card fan, selection and reveals. A lazy-loaded Three.js shader burns through an ink layer to reveal the card faces and headings. The same reading is usable with reduced motion or without WebGL. Lenis smooths wheel scrolling while touch scrolling remains native.

Howler.js starts the local playlist when Start is pressed. Sound can be disabled before entry. The two MP3s under `public/audios` are supplied with the project and available after the offline download completes.

## Content, state, and offline access

`src/lib/reading.ts` owns typed state, the cryptographic shuffle, validation, and the authored interpretation engine. `src/lib/topics.ts` matches broad English/Chinese question topics locally: relationships, work/study, finances, and personal growth. Blank, unmatched, or ambiguous questions use a general lens. These are reflection prompts, not semantic AI analysis; no question is sent to a service. Each report explains all positions and their actual orientations, preserves both shared themes and tensions, and favors connections covering more of the spread. Saved version-1 readings, including older out-of-order reveals, resume without changing cards or orientations.

Shuffling uses decorative card backs until Stop is pressed. Stop commits one 78-card permutation and its orientations, after which they remain fixed. Reshuffling is available before the first selection. Shuffle animation state is transient: reloading while shuffling restores the last stable saved state, either the question or the preceding unselected deck.

The question, shuffled deck, selections, reveals, and reversal preference use `midnight-arcana.reading.v2` in localStorage (valid version-1 saves migrate automatically). Language uses `midnight-arcana.locale.v1`; gentle mode uses `midnight-arcana.gentle`. There is no history archive or cloud synchronization. Starting another reading asks before clearing the current one. Invalid saved data is ignored, and unavailable storage falls back to the current session.

The persistent OfflineProvider caches all exported pages, navigation payloads, JavaScript chunks (including the lazy scene), artwork, fonts, and icons. Artwork accounts for 8.39 MiB. “Ready offline” appears after a complete download; interrupted downloads can be retried. Downloaded updates wait for the user's choice before replacing the active version. Browsers can evict cached data; reopening online restores it.

Install with supported browser controls. On iOS, use Safari → Share → Add to Home Screen. HTTPS or localhost is required for service workers. Both languages are cached, and Chinese uses installed system fonts.

## Verification

`npm run check` runs authored-content/state/service-worker tests plus bilingual topic recognition, complete positional explanations, connection diversity, responsive fan bounds, and DOM interaction tests. Interaction coverage includes a complete five-card ritual, manual shuffle stop and rapid clicks, reshuffle locks, question clearing and persistent navigation, dropdown keyboard behavior, selection boundaries, resizing without changing the reading, restart confirmation, saved-reading restoration, library filters, and upright/reversed details. TypeScript and the production build check the static export.

DOM tests are not browser layout or GPU tests. This redesign still needs visual review on real desktop/mobile browsers, hardware frame-rate measurements, screen-reader checks, install prompts, and an actual offline reload. The managed environment used for this change did not expose its supported browser-control tool, so no browser screenshot or measured device-performance claim is made.

## Artwork and credits

The illustrations are faithful public-domain scans of the original 1909 Roses & Lilies Rider–Waite–Smith deck, illustrated by Pamela Colman Smith under the direction of Arthur Edward Waite. Fonts are local Cormorant Garamond and Manrope under the SIL Open Font License. See [ASSET_SOURCES.md](ASSET_SOURCES.md), included font licenses, and [per-card source records](public/cards/sources.json).

## Revision verification

Automated state, interaction, localization and offline-cache checks are included. Real desktop/mobile layout and actual browser offline reload need manual review: no browser is connected in the implementation environment.
