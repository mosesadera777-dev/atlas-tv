# One app: Atlas Radio and Atlas TV

Decided on 26 December 2026, planned for January 2027: both become one app on `atlas-radio.com`, with radio at `/` as today and television at `/tv`. Each keeps its own colors.

## What it will be

- **Name:** Atlas, with Atlas Radio and Atlas TV inside it (suggested, not decided).
- **One header** with a Radio | TV switch, **one player**, one app to install, one light or dark setting, and one Favorites page with a part for each.
- **Two looks:** radio warm (cream `#f3efe7`, red-orange `#e4482a`, dark `#12100e`), television cool (grey `#eef1f4`, blue `#1f66e5`, dark `#0d1014`). Both projects use the same names for their color variables, so the pages under `/tv` only need their own set of values.
- **Sound:** starting a channel or video stops the radio, and the other way round. Looking through television pages does not stop the radio.

## How

1. Wait until Google has decided about AdSense for atlas-radio.com, and until Atlas TV is finished and checked on a phone.
2. Work on a branch of atlas-radio. Cloudflare gives it a private preview address. The live site stays as it is.
3. Bring in the television pages under `/tv`, with the same addresses that they would have after the simple move below. Keep them out of route groups: Next.js puts a "!" in the file names, and Cloudflare answers those with endless redirects.
4. Join what both have: header, footer, player, theme, favorites, countries, sitemap, robots, service worker, privacy and terms. No ads on television pages unless that is decided separately.
5. Join the Workers. The memory of the Telegram bot belongs to the Worker "atlas-tv": carry the slips and the record over, or let that Worker go on running behind `/tv/api`. Move the secrets and the workflow only with the owner, who alone has the keys.
6. Run the tests of both, try it on a phone, and publish only after a yes.
7. Send the old address of Atlas TV on to `/tv`, page by page.

The simple move below is the fallback: two sites on one domain, ready today.

Since January 2027, both sites have the Radio | TV switch at the top (`src/components/site/BandSwitch.tsx` in each project). Until the move, it leads from one address to the other. Changing over stops what is playing, except in a new tab.

# Fallback: moving Atlas TV to atlas-radio.com/tv

Atlas Radio and Atlas TV can share one domain: radio at `atlas-radio.com`, television at `atlas-radio.com/tv`. The switch is built and tested, and it is off. Both stay separate projects and separate Workers, so neither can break the other, and the move can be undone.

## Before

- Atlas TV is finished and checked on a phone.
- Google has decided about AdSense for atlas-radio.com. A large new section with video from other companies could change what is being reviewed.
- Both projects are in the same Cloudflare account.

## The move

1. In this project: `npm run move:radio`. It changes the address, the Cloudflare route and the paths of icons and headers.
2. Run `npm run typecheck`, `npm test`, `npm run lint` and `npm run build`. All must pass.
3. Commit and push. Cloudflare publishes the site under `/tv`. The route `atlas-radio.com/tv*` goes before Atlas Radio, which needs no change to keep working. If the build is refused, its API token lacks the permission to edit Workers routes.
4. Open `https://atlas-radio.com/tv`, play a video and a channel, and open the predictor.
5. In GitHub, run the Telegram workflow once. It gives Telegram the new address of the bot.
6. Run the workflow "Channels" and take its result over (README.md). Some broadcasters allow only certain sites, so a few channels may differ on the new address.

## In Atlas Radio

Small changes, made after step 4 works:

- `TV_URL` in `src/config/site.ts`: `https://atlas-radio.com/tv`. The switch at the top and the footer use it. They must stay normal links, because the two sites are built separately.
- `src/app/robots.ts`: add `https://atlas-radio.com/tv/sitemap.xml` to the sitemaps and `/tv/api/` to the closed paths. Atlas TV's own robots.txt does not count under `/tv`.
- `public/sw.js`: let requests for `/tv` pass, so that television pages do not push radio pages out of the offline store. Raise VERSION.
- Privacy and terms: mention television, or link to `/tv/privacy` and `/tv/terms`.

## Good to know

- Links to the old address are sent on to the same page under `/tv`, for good.
- The radio stops when somebody goes to television, and the other way round: they are two sites.
- Favorites of Atlas TV are kept per address in the browser, so visitors have to choose them again.
- Slips, record and bot stay. They are kept by the Worker, not by the address.

## Back again

`npm run move:own`, test, commit and push. Then run the Telegram workflow once. If the route is still listed in Cloudflare under atlas-tv, Settings, Domains & Routes, delete it there.

## Before there are ads next to Atlas TV

Dailymotion's terms of use want its written approval before its player is used commercially. Ask for it before the TV pages carry ads, or take the series from Dailymotion off (README, "Series").

TMDB's free key does not allow advertisements either. Delete `TMDB_API_KEY` in Cloudflare before they appear, unless TMDB has agreed in writing. Then Trakt (`TRAKT_CLIENT_ID`), which allows advertisements, takes its place by itself. Trakt often refuses our server for some minutes. Pages of the titles we show are then saved ahead of time, about ten minutes after the key is gone (longer if Trakt refuses). While it refuses, a search finds series (TVmaze) and the films of our lists, and a title that nobody has opened yet asks to try again. Posters come from Trakt through our own server: look at `/api/titles/source` and at the pages in the preview first. Tested on 27 December 2026 with a copy of Trakt that refuses everything: only episode lists that are not saved and titles that nobody has opened ask to try again. Without either key, Discover uses TVmaze, which allows them too.

The page Streaming can stay as it is: Wikidata, TVmaze and the free plan of the Streaming Availability API all allow commercial use. Keep the credits below the page. When the Worker moves, its class `StreamingMemory` moves with `TelegramMemory` (wrangler.jsonc).
