/**
 * Works out what the Telegram channel gets, and hands it to the Worker, which keeps the bot's token and does the
 * posting. Runs in GitHub Actions (.github/workflows/telegram.yml), because it is too much work for a free Worker.
 */
import { readFileSync } from "node:fs";
import { SITE_URL } from "../src/config/site.ts";
import { PREDICTOR_LEAGUES } from "../src/content/predictor.ts";
import { readLeague, update, type History, type Season } from "../src/lib/predictor/league.ts";
import { run, withSlips, type Source, type State } from "../src/lib/telegram/job.ts";
import type { Slip } from "../src/lib/telegram/slips.ts";

const { ACTIONS_ID_TOKEN_REQUEST_URL: tokenUrl, ACTIONS_ID_TOKEN_REQUEST_TOKEN: tokenKey } = process.env;
if (!tokenUrl || !tokenKey) throw new Error("Only runs in GitHub Actions, with permission id-token: write.");
const pass = async () => {
  const res = await fetch(`${tokenUrl}&audience=${encodeURIComponent(SITE_URL)}`, { headers: { Authorization: `Bearer ${tokenKey}` } });
  return { Authorization: `Bearer ${((await res.json()) as { value: string }).value}` };
};

/** Football-Data.org allows ten calls a minute, so a refusal is worth a second try. */
async function season(slug: string): Promise<Season | null> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${SITE_URL}/api/season/${slug}`).catch(() => null);
    if (res?.ok) return (await res.json()) as Season;
    if (res?.status === 404 || attempt === 3) return null;
    await new Promise((r) => setTimeout(r, 65_000));
  }
}

const before = await fetch(`${SITE_URL}/api/telegram/state`, { headers: await pass() });
if (before.status === 503 || before.status === 404) {
  console.log(`Not set up yet: ${await before.text()}`);
  process.exit(0);
}
if (!before.ok) throw new Error(`State: ${before.status} ${await before.text()}`);
// The slips that PitchEdge made before it became part of this site. They leave after two months, like all others.
const pitchedge = JSON.parse(readFileSync("src/data/pitchedge.json", "utf8")) as Slip[];
const state = withSlips((await before.json()) as State, pitchedge);

const now = Date.now();
const today = new Date(now).toISOString().slice(0, 10);
const sources = await Promise.all(
  PREDICTOR_LEAGUES.map(async ({ slug, name }): Promise<Source | null> => {
    const [file, fresh] = await Promise.all([fetch(`${SITE_URL}/results/${slug}.json`).then((r) => r.json() as Promise<History>), season(slug)]);
    if (!fresh) return null; // nothing is posted on results that are months old
    const history = update(file, fresh);
    const league = readLeague(history, today);
    return league && { name, league, history };
  })
);
const good = sources.filter((s) => s !== null);
console.log(`${good.length} of ${sources.length} leagues have this season's results`);
if (good.length === 0) console.log("Nothing to post. Is FOOTBALL_DATA_KEY set in Cloudflare?");

const next = good.length > 0 ? run(state, good, now, SITE_URL) : {};
const res = await fetch(`${SITE_URL}/api/telegram/run`, { method: "POST", headers: { ...(await pass()), "Content-Type": "application/json" }, body: JSON.stringify(next) });
console.log(res.status, await res.text());
if (!res.ok) process.exit(1);
