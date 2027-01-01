# Atlas TV

Free football from the official channels of 70 leagues and federations and their broadcasters, and live television from around the world, on the dial of [Atlas Radio](https://atlas-radio.com).

- Live broadcasts and whole matches, newest first, found automatically in each league's official YouTube feed.
- A page for every league with its videos and planned fixtures.
- A guide to big matches that a broadcaster shows free, by country.
- A predictor for eight leagues with its own track record, a jackpot sheet, and any two teams against each other.
- A tuning dial and a globe with the capitals of every country that has a channel.
- One player that keeps going while people browse.
- No accounts, no ads, no tracking.

No video passes through this site. Football plays in YouTube's own player, television comes straight from the broadcaster. That is why it costs nothing to run.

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
| `npm run data:predictor` | New snapshot of results for the predictor, and a replay of past seasons to see how good it is |

## The list of TV channels

Workflows on GitHub make it and watch it, because they have to reach thousands of websites and broadcasters. None of them changes the list: each leaves its result on a branch, to be looked through first.

- **Official** (by hand, about once a month) reads the broadcasters' own websites and notes which streams they play and which YouTube channel they link to. Take it over with `git fetch origin official`, then `node scripts/take-official.mts`.
- **Channels** (every Thursday) tries every stream that is proven to come from its broadcaster. Channels without one are looked up on YouTube, and listed when their own channel is on the air around the clock. In countries with fewer than 40 channels, those that are on for some hours on most days are listed too (“some hours”). Started by hand, `first` names a continent to ask about first. Take it over with:

```bash
git fetch origin checked && git show FETCH_HEAD:channels.json | npm run -s data:channels
```

A channel that fails one check stays, and leaves if it fails again on another day. If a YouTube channel is the right one under another name (“OTHER NAME” in the output), add its ID to `src/content/same-channel.json`.

That prints every new channel. Look through them by eye before they go on: an address of its own does not prove that somebody may show what they show.

- **Newest programs** (by hand, about once a month, only on `main`) is for countries where little plays. It looks at the YouTube channels of stations that are not on the site, or not open to everybody, and notes which ones bring new programs. Take it over with:

```bash
git fetch origin programs && git show FETCH_HEAD:programs.json | npm run -s data:programs
```

It prints what it adds, until each country has 8 channels that play. The best-known stations (`src/content/main-stations.json`) come in even where enough plays. Look at each name, its followers and its titles: a channel that belongs to somebody else goes on `src/content/not-theirs.json`, then run it again. “is it theirs?” marks names that only a search found, and “it has another name” those where the channel is called differently, often in another script, but sometimes because the website links to somebody else. If they are right, name the stations with `-- --ok=ID,ID`. “clips” have videos of less than three minutes. “nothing new since” comes in only where a country has nothing else. On the site these channels say “newest programs”.

`/api/live-now` finds out what a station has on at YouTube when somebody opens it: what is live, else its newest broadcasts of the last two weeks, else its newest programs, one after the other. It answers only for the channels in `src/data/tubes.json`, which the two commands above write.

Stations that the directory lacks, mostly of small islands, are in `src/content/more-stations.json`.

More ways to find channels, each about once a month:

- **Official in a browser** opens the broadcasters' websites in a real Chrome and notes which stream their player asks for, also from Twitch. Take it over with `git fetch origin playing`, then `node scripts/take-official.mts playing`. With `only` set to `pages` it opens just the pages in `data/live-pages.json`: those where a station says it is live, for stations whose website the lists lack or that hide the page. Countries after it narrow the search down: `pages ls mu` for the pages of Lesotho and Mauritius, `all ke` for every website in Kenya.
- `scripts/more-lists.mts` reads five open lists besides iptv-org (their licences are named there). Their streams count only if the address belongs to the broadcaster. The workflow Channels uses it by itself.
- `node scripts/find-youtube.mts` adds the YouTube channels that Wikidata (CC0) names.
- **YouTube names** looks up the likely names in `data/youtube-guesses.json`. Take it over with `git fetch origin names`, then `git show FETCH_HEAD:names.json | node scripts/take-youtube.mts`, and read through what it prints. A name alone proves nothing: put strangers on `src/content/not-theirs.json`.

A website that plays another channel or a sample goes on `src/content/wrong-streams.json`: a part of the address, or the ID of the channel. **Watch channels** also keeps a small picture of every new channel (`frames.json` on the branch `watched`), to see by eye that the right one plays. A picture that stays black counts as none. Started by hand with `only` set to `new`, it tests just those that are not on the site yet.

Two kinds of streams never go on the list. Addresses made for one visit, with an hour at which they end or the visitor's own number in them, are dead by the next day; `isForOneVisit` in `src/lib/proof.ts` knows them. And stations that ask money for their live stream at YouTube are on `src/content/members-only.json`. If their own website still shows it to everybody, that stream may stay.

`src/content/main-stations.json` names the stations that people look for first, in that order. They come first in their country. What plays at home only comes last, except for a visitor who is there.

**Watch channels** (every day, or by hand) opens every stream in a real Chrome with the player of the site, and waits until the picture moves. Channels that showed none for two days are in `dark.json` on the branch `watched`. The Worker reads that list, and the site puts them at the end of their country and passes over them, until they are back. So dead channels get out of the way without anybody’s help. The commands above add the newest result to the list; `node scripts/take-channels.mts --watched` adds only that. One without a picture is marked “often off the air” the first time and leaves the second, or at once after three days. A new channel only comes on the site once it was seen playing here. One on the site keeps its address through one bad day, because another address on the same website can be a sister station’s. The test runs in the United States, so what is closed there counts as open at home only.

## Films and trailers

`src/content/film-makers.ts` lists the studios, producers and distributors. The workflow **Films** reads their YouTube channels: trailers every day (branch `trailers`, which the Worker shows by itself) and whole films every Thursday (branch `films`). Take the films over with:

```bash
git fetch origin films && git show FETCH_HEAD:films.json > src/data/films.json
```

```bash
git fetch origin trailers && git show FETCH_HEAD:trailers.json > src/data/trailers.json
```

To take a film off, add its ID to `src/content/left-out-films.json`.

**After taking over new films or series**, find out which title in the big film lists each of them is. That gives them a poster, a page with story and cast, and the button “Watch the whole film”:

```bash
node scripts/match-titles.mts
```

It asks our own live server, so no key is needed, and writes `src/data/watch.json`. The name has to be the same, and besides it an actor, the year or the length. Read through what it prints: series with a `?`, and films with `0 actors`. Put corrections into `src/content/title-matches.json` (video ID or series slug, with the right number or `null`). Films without a match, which are most from Nollywood, keep the picture of their video.

A cinema room needs no server: the clock alone says which film runs and how far it is (`programme` in `src/lib/cinema.ts`).

### Discover: details of films and series

`/discover` and `/title` ask our own server (`worker/titles.ts`), and that asks the first of three sources that has a working key: TMDB, Trakt (`worker/trakt.ts`), TVmaze. TMDB answers at once, so with it nobody waits for Trakt, which then only gives its lists, ahead of time. Trakt's [policy](https://developer.trakt.tv/docs/api-use-policy) allows sites with advertisements without a further agreement. It asks for the sentence on the page About, and that its pictures are kept and not linked, so they come through our own server. It deletes a key that is not used for 30 days. Trakt counts requests by internet address, and Workers share theirs, so it often answers "too many requests". One Durable Object (`TraktMemory`) therefore fetches the four lists for everybody, waits as long as Trakt says, and keeps them for up to a week. Without `TMDB_API_KEY` it also collects the pages of the titles that the site shows (about 90, ten at a time) and keeps those that visitors open, for a month at most, so that they open while Trakt refuses. How it stands: `/api/titles/source`. Films and series have the same numbers with Trakt and TMDB, so addresses do not change. Without Trakt:

| | Without a key | With `TMDB_API_KEY` |
| --- | --- | --- |
| Source | TVmaze (CC BY-SA, commercial use allowed) | TMDB |
| Films | only the box office list with trailers | trending, in theaters, upcoming, search, genres |
| Series | search, seasons, episodes, cast, ratings | the same, and trailers, recommendations, where to watch |

The key is a secret of the Worker (Cloudflare, Settings, Variables and Secrets). It never reaches a browser; `tests/titles.test.ts` checks that.

**TMDB is free only for a site that earns nothing.** Its [terms](https://www.themoviedb.org/api-terms-of-use) count money from advertising as commercial use, which needs a written agreement. So before advertisements appear: get that agreement, or delete the key. The page then goes back to TVmaze by itself.

### Years and box office

`src/lib/film-year.ts` tells the year of a film: from its title, for Nollywood from the day it was put up, and otherwise from `src/data/film-years.json`. Renew that file after taking over new films:

```bash
node scripts/film-years.mts src/data/film-years.json
```

The workflow **Box office** (daily, branch `box-office`) lists the films in cinemas that most people look up on Wikipedia. The data of Wikidata and the reading figures are CC0, so they may also be used on a site with advertisements. Anyone can edit Wikidata, so its links to websites are not used, and its trailers only from the channels in `OFFICIAL` (`scripts/box-office.mts`); the log of the workflow names those that are missing there.

The same workflow collects two more lists, neither of which needs a key or an agreement: the ten films of the year that earned most, from the article "2026 in film" on Wikipedia, and the trailers that most people watch now, from the [KinoCheck API](https://api.kinocheck.com) ([terms](https://kinocheck.com/api-terms-of-use), 1,000 requests a day; we need about 20). Because they are collected ahead of time, no visitor waits for either.

### Old classics

`src/content/classics.ts` holds films from before 1931 at the Internet Archive, with the rules for choosing them. After a change, and once a week with the refresh, check them with:

```bash
node scripts/classics.mts src/data/classics.json
```

The Archive's own player shows them. A room with `trial` in `ROOMS` (`src/content/film-makers.ts`) has a page that nothing links to.


## Streaming

`/streaming` shows what is on Netflix, HBO Max, Prime Video, Disney+, Apple TV, Hulu, Paramount+ and Peacock. Everything here may be used commercially without a separate contract. It never plays films of these services, only their trailers.

- **Without a key:** films and series of the last twelve months from Wikidata (CC0), collected every day with the box office (`scripts/box-office.mts`), and new episodes from TVmaze (CC BY-SA). Trailers are from the services' own YouTube channels.
- **With `STREAMING_KEY`:** each service's own top list, what came and what comes, and links to the title at the service, from the Streaming Availability API by Movie of the Night ([terms](https://developers.movieofthenight.com/terms-and-conditions)). `worker/streaming.ts` keeps three rules: at most 31 requests a day (the free plan has 1,000 a month), pictures come from Trakt or TMDB where they have one (1 GB a month, and their picture server refuses other servers, so only the browser goes there), and the data never goes to a branch on GitHub, because it must not be published as a data set.
- **Free elsewhere (`/free`, and a row on the first page and on Movies):** what Tubi, Pluto TV, Plex and national broadcasters show free in the visitor's country, from the same API (`src/content/free-services.ts` lists the services by country). They play at the service, never here, and only services with the rights are on the list. It takes three requests for a country, at most nine of the day's 31, and is renewed after six days. Until a country has its list, and where the API has none, TMDB's list from JustWatch is shown, which does not say in the list which service it is.

The countries are in `src/content/streaming.ts`. Visitors from elsewhere get the list of the United States, and the page says so.

## Series

`src/content/series-makers.ts` lists broadcasters and producers. The workflow **Series** (every Wednesday, branch `series`) goes through their playlists and keeps those with whole episodes (`src/lib/series.ts`). Take them over with:

```bash
git fetch origin series && git show FETCH_HEAD:series.json > src/data/series.json
```

**Switched off since 27 December 2026.** Some of these owners also have whole series on Dailymotion, which has an open API without a key, but its player refuses every site without a Player ID ("Forbidden"). With an ID in `src/lib/dailymotion.ts` they come back. Its [help page](https://faq.dailymotion.com/hc/en-us/articles/115008959787-Embed-your-content) says that players and embedding belong to its paid Edge plan. The workflow **Dailymotion** (started by hand, branch `dailymotion`) collects them; `node scripts/dailymotion.mts src/data/dailymotion.json` does the same. The owners are in `ON_DAILYMOTION`. **Dailymotion asks for written approval before its player is used commercially, so there must be no ads next to it without that.** While it is off, the weekly refresh leaves it alone. Take over the list with (`git fetch origin dailymotion && git show FETCH_HEAD:dailymotion.json > src/data/dailymotion.json`), after a look at the new names: cookery, quiz and talk shows go on `src/content/left-out-series.json`. Emptying `src/data/dailymotion.json` to `{"syncedAt":"","series":[]}` takes it off.

The workflow **In demand** (twice a day, branch `demand`) finds the newest films, episodes and trailers that many people watch, for the page `/new` and its rooms. Rules: `src/lib/demand.ts`.

To take a series off, add its slug to `src/content/left-out-series.json`. A playlist with an odd name gets a better one in `src/content/series-names.json`. The workflow **New episodes** asks [TVmaze](https://www.tvmaze.com/api) every day what is new (CC BY-SA: the credit on the page has to stay), and the Worker shows the result from the branch `guide`.

## What may be listed

- **Football:** only the official channel of a league, a federation, or a broadcaster that bought the rights. Broadcasters file their matches under the competition named in the title (`src/lib/competition.ts`). Read the channel ID from the channel's own page. Handles are no proof: some obvious ones belong to strangers.
- **Television:** only streams that provably come from the broadcaster: on its own domain, on a second domain of the same owner, in its named account at a delivery company (`src/lib/channel-rules.ts`), or played by its own website (`src/lib/proof.ts`). To take a channel off, add its ID to `src/content/left-out.json` and take the list over again.
- **Films and trailers:** only channels of whoever made the film or sells it, never of people who collect films, and only videos that are open in every country. Look up each channel with `scripts/find-film-makers.mts`: @DisneyStudios and @MovieSphere, for example, belong to strangers.
- **Clubs of the big leagues:** `src/content/clubs.ts`, with the channel ID read from the club's own page. At the start of a season take out the clubs that went down and add those that came up; `npx vitest run tests/football.test.ts` names the ones that are missing.
- **Club names in other scripts:** `src/content/club-names.ts`, for the Arabic, Japanese and Korean titles of beIN SPORTS, DAZN Japan, U-NEXT and Coupang Play. Add the clubs that came up with the names those channels use.
- **DAZN, Sky Sports, ESPN, beIN SPORTS:** none of them has a public API for matches. The site uses what they publish on their own YouTube channels, listed under `Broadcasters` in `src/content/leagues.ts`.
- **Commentary on the radio:** `src/content/match-radio.ts`. Start the workflow "Match radio" and look at the branch `radio`: every station has to play. Check before a new season who still has the rights.
- **Who shows the big leagues free:** `src/content/free-rights.ts`, looked up by hand, each with its source. Update `FREE_RIGHTS_AT` when you check it, and check it all before a new season.
- **Big matches:** `src/content/free-matches.ts`, looked up by hand. List one only when the broadcaster has announced it, and update `FREE_MATCHES_AT`.

## The big leagues

`/football`, the home page and the pages of the big leagues show scores, results with their official videos, and the next matches. The Durable Object `FootballMemory` (`worker/football.ts`) keeps them fresh by itself: every minute while a match is on, else every five minutes. Matches and scores come from football-data.org. The videos come from the public feeds of the leagues, the clubs and the broadcasters, which cost no YouTube quota; `readVideo` in `src/lib/football.ts` recognises the match in the title and rejects a video with another score. With `YOUTUBE_API_KEY` the memory also asks where each video may be shown and what is live. Visitors only ever read what is already there (`/api/football`).

Without `FOOTBALL_DATA_KEY` the pages show the season plan from `src/data/football.json` and no scores.

## The predictor

It started as PitchEdge, a separate app, and was rebuilt to run in the browser: no account, no database, no server time. `src/lib/predictor/model.ts` holds the model, `src/lib/predictor/teams.ts` the names of clubs.

Results come from [openfootball](https://github.com/openfootball/football.json) (public domain), which runs some months behind. With `FOOTBALL_DATA_KEY` the Worker adds the current season. Do not use football-data.co.uk: its files are for private use only.

Change the model only if `npm run data:predictor` shows a lower `logLoss` afterwards.

## Free keys, all optional

The Worker works without them. Never put them in a file; store them in the Cloudflare dashboard (Settings, Variables and Secrets, type Secret) or with `npx wrangler secret put NAME`.

| Name | From | What it adds |
| :-- | :-- | :-- |
| `YOUTUBE_API_KEY` | Google Cloud, YouTube Data API v3 | Shows what is live right now and leaves out matches that are blocked in the visitor's country |
| `TMDB_API_KEY` | themoviedb.org | Films in Discover. Only while the site earns nothing |
| `TRAKT_CLIENT_ID` | [Trakt](https://developer.trakt.tv/docs/create-an-app), free, needs a GitHub account | Box office, trending, search and details of films and series in Discover. Advertisements allowed. Only its lists while there is a TMDB key |
| `STREAMING_KEY` | [Streaming Availability API](https://developers.movieofthenight.com), free plan, no payment card | The services' own top lists and new titles on the page Streaming, with links to each title. Commercial use allowed |
| `FOOTBALL_DATA_KEY` | football-data.org | Scores, results, tables and match videos of the big leagues, and newer results for the predictor |
| `TELEGRAM_BOT_TOKEN` | @BotFather on Telegram | The bot. Make it an administrator of the channel |
| `TELEGRAM_CHAT_ID` | Your channel, such as `@name` | Where slips and results are posted |

## Telegram

Twice a day `.github/workflows/telegram.yml` runs `scripts/telegram.mts`. It makes the daily slip and, once a week, the weekly slip, checks the results of earlier ones, and reviews the past week on Monday. The Worker posts them, each once, and answers `/today`, `/weekly`, `/next`, `/record` and `/help`. It keeps its memory in a Durable Object.

GitHub proves who it is with a signed token, so there is no password to share. If the repository is renamed, change it in `worker/github.ts`. The job needs `FOOTBALL_DATA_KEY`: it posts nothing on old results. To run it at once, open Actions, Telegram, Run workflow.

The predictor began as a separate project, PitchEdge. Its slips are in `src/data/pitchedge.json`. Until its end it had checked 50 forecasts from 20 to 26 December 2026: the favourite won 52%, with a log-loss of 0.969.

## One domain with Atlas Radio

Since 1 January 2027 the site lives at [atlas-radio.com/tv](https://atlas-radio.com/tv/), next to Atlas Radio. Both are still projects of their own. How that works, and the way back, is in [MERGING.md](MERGING.md).

## How it is built

Next.js writes every page as a static file. Cloudflare serves those files, and a small Worker in `worker/` answers `/api/`. It keeps answers at the edge for a few minutes, so many visitors cause one request.

Ads: YouTube's rules restrict advertising around its player. Read them before adding any.

## Author

Built by **Moses Adera**.
