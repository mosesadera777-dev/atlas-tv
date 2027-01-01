# One address: Atlas Radio and Atlas TV

Since 1 January 2027 both live on `atlas-radio.com`: radio at `/`, television at `/tv`. They are still two projects and two Cloudflare Workers, so neither can break the other, and the move can be undone.

## How it works

- The Cloudflare route `atlas-radio.com/tv*` (`wrangler.jsonc`) goes before Atlas Radio and brings everything under `/tv` to the Worker "atlas-tv".
- `src/config/place.ts` says where this site lives. `npm run move:radio` and `npm run move:own` change it, together with the route, the manifest and the headers.
- Next.js puts `/tv` in front of `<Link>` and `router.push` by itself. A plain `<a href>`, `src` or `fetch` needs `withBase()`, or it leads to Atlas Radio. `tests/move.test.ts` looks for such links.
- The old address `atlas-tv.mosesadera777.workers.dev` sends every page on to the same page under `/tv`. Its `/api/` keeps answering.
- Both sites share the storage of the browser. They use different names in it, except for the choice of light or dark (`atlas-theme`), which counts for both.
- The switch at the top (`src/components/site/BandSwitch.tsx` in each project) uses normal links, because the two sites are built separately. Changing over stops what is playing, except in a new tab.
- Atlas Radio does its part in `src/config/site.ts` (`TV_URL`), `src/app/robots.ts` (both sitemaps, and `/tv/api/` closed; the robots.txt of this project does not count under `/tv`) and `public/sw.js` (keeps no television pages, and only says so when there is no connection).

## What follows from it

- The Telegram workflow gives Telegram the new address of the bot the next time it runs. It runs twice a day.
- Some broadcasters allow only certain sites, so a few channels may differ on the new address. The workflows "Channels" and "Watch channels" find them on Thursdays. Take their result over as README.md says.
- Favorites of Atlas TV are kept per address in the browser, so visitors have to choose them again. Whoever had it on the Home Screen has to add it again.
- Slips, record and bot stayed as they were. They are kept by the Worker, not by the address.

## Back again

`npm run move:own`, test, commit and push. Then run the Telegram workflow once, delete the route in Cloudflare if it is still listed under atlas-tv, Settings, Domains & Routes, and set `TV_URL` in Atlas Radio back. Browsers follow the old forwarding for an hour at most.

## Before there are ads next to Atlas TV

Dailymotion's terms of use want its written approval before its player is used commercially. Ask for it before the TV pages carry ads, or take the series from Dailymotion off (README, "Series").

TMDB's free key does not allow advertisements either. Delete `TMDB_API_KEY` in Cloudflare before they appear, unless TMDB has agreed in writing. Then Trakt (`TRAKT_CLIENT_ID`), which allows advertisements, takes its place by itself. Trakt often refuses our server for some minutes. Pages of the titles we show are then saved ahead of time, about ten minutes after the key is gone (longer if Trakt refuses). While it refuses, a search finds series (TVmaze) and the films of our lists, and a title that nobody has opened yet asks to try again. Posters come from Trakt through our own server: look at `/api/titles/source` and at the pages in the preview first. Tested on 27 December 2026 with a copy of Trakt that refuses everything: only episode lists that are not saved and titles that nobody has opened ask to try again. Without either key, Discover uses TVmaze, which allows them too.

The page Streaming can stay as it is: Wikidata, TVmaze and the free plan of the Streaming Availability API all allow commercial use. Keep the credits below the page. When the Worker moves, its class `StreamingMemory` moves with `TelegramMemory` (wrangler.jsonc).

## A further step: one app

Planned on 26 December 2026, not decided: one program instead of two, so that the radio can play on while somebody looks through television pages.

- **One header, one player,** one app to install, and one Favorites page with a part for each. Starting a channel or video stops the radio, and the other way round.
- **Two looks:** radio warm, television cool. Both projects use the same names for their color variables, so the pages under `/tv` only need their own set of values.
- **How:** on a branch of atlas-radio, which gets a preview address of its own. The pages keep their addresses. Keep them out of route groups: Next.js puts a "!" in the file names, and Cloudflare answers those with endless redirects. Then join header, footer, player, theme, favorites, countries, sitemap and service worker. The Worker "atlas-tv" can go on running behind `/tv/api`, so memory, secrets and workflows stay where they are.
