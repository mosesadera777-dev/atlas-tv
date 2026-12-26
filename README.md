# Atlas TV

Free football from the official channels of 70 leagues and federations and 12 broadcasters, and live television from around the world, on the dial of [Atlas Radio](https://atlas-radio.com).

- Live broadcasts and whole matches, newest first, found automatically in each league's official YouTube feed.
- A page for every league with its videos and planned fixtures.
- A tuning dial and a globe with the capitals of every country that has a channel.
- One player that keeps going while people browse.
- No accounts, no ads, no tracking.

No video passes through this site. Football plays in YouTube's own player, television comes straight from the broadcaster or, for a few channels, from its verified account on Dailymotion (`src/content/stations.ts`). That is why it costs nothing to run.

## Run it

Node 22.18 or newer is needed.

```bash
npm install
npm run dev
```

| Command | What it does |
| :-- | :-- |
| `npm test` | Tests |
| `npm run typecheck`, `npm run lint` | TypeScript and ESLint |
| `npm run preview` | The site with its Worker, after `npm run build` |
| `npm run deploy` | Builds and publishes to Cloudflare |
| `npm run data:videos` | New snapshot of videos and fixtures. The site also refreshes videos by itself |
| `npm run data:channels` | New snapshot of the TV channels, about once a month |
| `npm run data:check` | Tries every TV channel and hides those that do not play |

## What may be listed

- **Football:** only the official channel of a league, a federation, or a broadcaster that bought the rights. Broadcasters file their matches under the competition named in the title (`src/lib/competition.ts`). Read the channel ID from the channel's own page. Handles are no proof: some obvious ones belong to strangers.
- **Television:** only streams on the broadcaster's own domain (`src/lib/channel-rules.ts`). To take a channel off, add its ID to `src/content/left-out.json` and run `npm run data:channels`.

## Free keys, both optional

The Worker works without them. Never put them in a file; store them with `npx wrangler secret put NAME`.

| Name | From | What it adds |
| :-- | :-- | :-- |
| `YOUTUBE_API_KEY` | Google Cloud, YouTube Data API v3 | Shows what is live right now and leaves out matches that are blocked in the visitor's country |
| `FOOTBALL_DATA_KEY` | football-data.org | Results and tables for the big leagues |

## How it is built

Next.js writes every page as a static file. Cloudflare serves those files, and a small Worker in `worker/` answers `/api/`. It keeps answers at the edge for a few minutes, so many visitors cause one request.

Ads: YouTube's rules restrict advertising around its player. Read them before adding any.

## Author

Built by **Moses Adera**.
