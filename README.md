# Midnight Arcana

A tarot reading app in English and Simplified Chinese. It is a static site that can be installed and used offline, with one optional server function for AI chat. Built with Next.js, TypeScript, Tailwind CSS, Anime.js, Three.js, and Lenis.

## Features

- **Four spreads:** three cards (default), five cards, Celtic Cross, and twelve months plus a guide card.
- **Readings:** ask an optional question, shuffle, choose cards, and reveal them. The report explains each card in its position, how the cards connect, and a next step.
- **AI chat:** ask about a finished reading. A small reasoning model answers up to 5 questions per reading, using your cards and all past rituals, and shows its reasoning. When it is unavailable, the built-in offline reading engine answers instead.
- **Past rituals:** every finished reading is kept on the device and can be reopened or deleted.
- **Card library:** all 78 Rider–Waite–Smith cards with upright and reversed meanings, search, and filters.
- **History & Stories:** a tarot timeline and an article for each card.
- **Accessibility:** keyboard controls and reduced motion. Readings also work without WebGL.
- **Private:** no account or tracking. Questions and readings stay in the browser unless you agree to use AI chat, which sends them, with all past rituals, to Groq.
- **Terms & Privacy:** `/terms/` holds the terms of use, disclaimers, and data handling, in both languages.

## Development

Requires Node.js 22.13+ or 24.

```sh
npm ci
npm run dev
npm run check   # types, history content, readings, and chat
npm run build   # static site and service worker in out/
```

After a build, `node scripts/check-history.mjs --export` checks the exported history pages and the offline file list.

There are no automated browser tests. Check layout, animation, and offline use by hand.

Host `out/` at the root of an HTTPS domain. The service worker runs only in production builds.

## AI chat setup

AI chat needs Vercel; the free Hobby plan is enough. On other hosts and in `npm run dev`, the offline engine answers every message.

1. Create a [Groq](https://console.groq.com) API key. Review the data settings there and turn on Zero Data Retention.
2. Add it to the Vercel project as `GROQ_API_KEY` for Preview and Production, then redeploy. Never commit it.
3. In the Vercel firewall, add a rate limit for `/api/chat`, such as 10 requests per 10 minutes per IP.

The limit of 5 AI questions per reading is `QUESTION_LIMIT` in `src/lib/chat.ts`. It is counted in the browser, so it paces visitors but does not protect the quota; the firewall rule does. Built-in replies do not count, and clearing a chat does not reset it.

All visitors share the key's free quota. In December 2026 that was 100 requests a day and 8,000 tokens a minute; check the current limits in the Groq console. When the quota runs out, the offline engine answers until Groq accepts requests again.

The model and address are constants in `api/chat.ts`. Any service with an OpenAI-compatible API can replace them; update the consent text in `ReadingChat.tsx` and the terms in `Terms.tsx` too.

## How it works

- `src/lib/reading.ts`: shuffle, saved state, card connections, and report text.
- `src/lib/guidance.ts`: what each card means in each position, and topic tips.
- `src/lib/pastRituals.ts`: saves finished readings.
- `src/lib/topics.ts`: matches the question to a topic by keyword. Unclear questions get a general reading.
- `src/lib/chat.ts`: what the AI is told, the offline replies, and saved chats.
- `src/components/Terms.tsx`: terms, disclaimers, and privacy text.
- `api/chat.ts`: the Vercel function. It holds the key and the AI's rules, checks each request, and stores nothing.
- `src/lib/ritualWebGL.ts` and `burnRenderer.ts`: card and reveal effects, using one shared WebGL renderer.
- `src/data/`: card meanings, history articles, and Chinese interface text.
- `scripts/build-offline.mjs`: generates the service worker and offline file list.

The card order and orientations are set and saved when the shuffle starts. You can shuffle again until you choose a card. An annual spread keeps its starting month.

The offline chat engine matches card names, positions, and topics by keyword. It does not reason or remember earlier messages.

## Storage and offline use

The current reading, past rituals, chats, language, and motion setting are saved in `localStorage`. There is no sync. Clearing browser data removes them.

A past ritual stores only its date, spread, topic, cards, and question: under 100 bytes plus the question. The report is rebuilt from the cards, so it always matches the original, in either language. Changing the wording in `reading.ts`, `guidance.ts`, or the card data also changes how old rituals read.

Chats keep the last 30 messages for each of the 20 most recent. Deleting a past ritual deletes its chat. Each AI message sends the reading, the chat so far, and all past rituals. Every ritual is counted in the totals (cards, focus, dates). The newest are also listed in full, up to about 1,800 tokens, to stay within Groq's per-minute limit; that is dozens of three-card readings.

If AI chat ever sends more than this, raise the `CONSENT` version in `ReadingChat.tsx` so visitors are asked again.

The first visit downloads the whole site, including artwork and music (about 25 MB). It works offline once the menu shows “Ready offline”. Updates wait until the user accepts them. Browsers may clear this data; opening the site online downloads it again.

To install on iOS, use Safari → Share → Add to Home Screen.

## License

The code is under the [MIT License](LICENSE). The background music is not: it was made with Suno's free plan and is for **personal, non-commercial use only**. This website is a personal, non-commercial project. Remove or replace the files in `public/audios/` before any commercial use.

## Disclaimers

Readings are for reflection and entertainment. They are not predictions, and not medical, legal, or financial advice. AI replies can be wrong. The full text is on the site's Terms & Privacy page; it has not been reviewed by a lawyer.

## Credits

Illustrated by Pamela Colman Smith under the direction of Arthur Edward Waite, 1909. Artwork, font, and music sources are in [ASSET_SOURCES.md](ASSET_SOURCES.md).
