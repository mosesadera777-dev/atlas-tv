import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SITE_URL } from "@/config/site";
import { readLeague, type History } from "@/lib/predictor/league";
import pitchedge from "@/data/pitchedge.json";
import type { Forecast } from "@/lib/predictor/model";
import { EMPTY, run, withSlips, type Source, type State } from "@/lib/telegram/job";
import { answer, findSlip } from "@/lib/telegram/messages";
import { dailySlip, gradeLeg, gradeSlip, verdict, weekKey, weeklySlip, type Match, type Slip } from "@/lib/telegram/slips";
import worker, { TelegramMemory } from "../worker/index";
import { settings, webhookSecret } from "../worker/telegram";

const file = JSON.parse(readFileSync("public/results/premier-league.json", "utf8")) as History;
const HOUR = 3600_000;
const SUNDAY = Date.parse("2026-12-27T07:23:00Z");
/** The Premier League with extra results. */
function source(now: number, scores: History["played"] = []): Source {
  const done = new Set(scores.map((s) => `${s[1]}-${s[2]}`));
  const history = { ...file, played: [...file.played, ...scores], plan: file.plan.filter((p) => !done.has(`${p[1]}-${p[2]}`)) };
  return { name: "Premier League", history, league: readLeague(history, new Date(now).toISOString().slice(0, 10))! };
}
const f = (home: number, draw: number, goals: [number, number] = [1.6, 1.1]): Forecast => ({ home, draw, away: 1 - home - draw, goals, over25: 0.5, bothScore: 0.5, scores: [] });
const match = (home: string, hours: number, forecast: Forecast): Match => ({ league: "L", home, away: `${home} away`, at: new Date(SUNDAY + hours * HOUR).toISOString(), forecast });

describe("slips", () => {
  it("know their week", () => {
    expect(["2026-12-27", "2026-12-28", "2027-01-03", "2027-01-04"].map((d) => weekKey(Date.parse(d)))).toEqual(["2026-W52", "2026-W53", "2026-W53", "2027-W01"]);
  });
  it("take one leg a match, two goal legs at most, and tomorrow only to fill up", () => {
    const list = [1, 2, 3].map((n) => match(`T${n}`, n, f(0.5, 0.26, [2.4, 1.9]))).concat([25, 26, 27, 70].map((n) => match(`T${n}`, n, f(0.5, 0.26, [2.4, 1.9]))));
    const slip = dailySlip(list, SUNDAY)!;
    expect(slip.legs.map((l) => l.home).slice(0, 3)).toEqual(["T1", "T2", "T3"]);
    expect(slip.legs).toHaveLength(5);
    expect(slip.legs.filter((l) => /OVER|UNDER/.test(l.market)).length).toBeLessThanOrEqual(2);
    for (const l of slip.legs) expect(l.odds).toBeGreaterThanOrEqual(1.2);
    expect(dailySlip(list.slice(3), SUNDAY)).toBeNull(); // a slip of a day has a match on that day
    expect(dailySlip([match("T", -1, f(0.6, 0.2))], SUNDAY)).toBeNull();
    expect(weeklySlip(list.slice(0, 2), SUNDAY)).toBeNull();
    expect(weeklySlip(list, SUNDAY)!.legs.map((l) => l.home).sort()).toEqual(["T1", "T2", "T3"]); // the week ends on Sunday
  });
  it("are graded by the score, and a draw returns the stake", () => {
    expect([gradeLeg("HOME", [1, 1]), gradeLeg("DC_1X", [1, 1]), gradeLeg("DNB_HOME", [1, 1]), gradeLeg("DNB_AWAY", [2, 1]), gradeLeg("OVER_1_5", [1, 0]), gradeLeg("UNDER_3_5", [2, 1])]).toEqual(["LOST", "WON", "VOID", "LOST", "LOST", "WON"]);
    const slip = dailySlip([match("A", 1, f(0.7, 0.2)), match("B", 2, f(0.7, 0.2))], SUNDAY)!;
    const half = gradeSlip(slip, (l) => (l.home === "A" ? [3, 0] : undefined), SUNDAY + 5 * HOUR);
    expect([half.legs[0].result, half.graded]).toEqual(["WON", undefined]);
    expect(gradeSlip(half, () => undefined, SUNDAY + 60 * HOUR)).toMatchObject({ graded: expect.any(String), legs: [{ result: "WON" }, { result: "VOID" }] });
  });
});

describe("job", () => {
  it("posts a slip once made, then its result, then the review on Monday", () => {
    const first = run(EMPTY, [source(SUNDAY)], SUNDAY, "https://s");
    expect(first.posts.map((p) => p.key)).toContain("slip:daily:2026-12-27");
    expect(first.posts[0].text).toMatch(/^<b>Daily Top \d<\/b> · 27 Dec/);
    expect(first.state.waiting).toBeGreaterThan(2);
    const slip = first.state.slips.find((s) => s.kind === "daily")!;
    // Later that day the same slip stands, whatever the model says by then.
    expect(run(first.state, [source(SUNDAY + 5 * HOUR)], SUNDAY + 5 * HOUR, "https://s").state.slips.find((s) => s.kind === "daily")).toEqual(slip);

    const monday = Date.parse("2027-01-04T07:23:00Z");
    const day = (at: string) => at.slice(0, 10);
    const id = (n: string) => file.teams.indexOf(n);
    const scores = first.state.open.map((o): History["played"][number] => [day(o.at), id(o.home), id(o.away), 2, 1]);
    const second = run(first.state, [source(SUNDAY + 38 * HOUR, scores)], SUNDAY + 38 * HOUR, "https://s");
    const result = second.posts.find((p) => p.key === "result:daily:2026-12-27");
    if (slip.legs.every((l) => first.state.open.some((o) => o.home === l.home))) expect(result!.text).toMatch(/Daily Top \d (won|lost)/);
    const all = Object.values(second.state.weeks).reduce((n, t) => n + t.matches, 0);
    expect(all).toBe(first.state.open.length);
    expect(second.posts.find((p) => p.key === "review:2026-W52")!.text).toContain("the favourite won");
    const last = run(second.state, [source(monday, scores)], monday, "https://s");
    expect(last.posts.some((p) => p.key === "review:2026-W53")).toBe(true);
    expect(last.posts.some((p) => p.key === "result:daily:2026-12-27")).toBe(false); // old news
  });
  it("takes over PitchEdge's slips, and posts only the result that was still missing", () => {
    const slips = pitchedge as Slip[];
    for (const s of slips) for (const l of s.legs) if (l.result) expect(gradeLeg(l.market, l.score!)).toBe(l.result);
    const taken = withSlips(EMPTY, slips);
    expect(withSlips(taken, slips)).toEqual(taken);
    const first = run(taken, [source(SUNDAY)], SUNDAY, "https://s");
    expect(first.posts.map((p) => p.key)).toEqual(["slip:daily:2026-12-27"]);
    const { teams } = file;
    const [palace, arsenal] = ["Crystal Palace FC", "Arsenal FC"].map((n) => teams.indexOf(n));
    const evening = SUNDAY + 15 * HOUR;
    const second = run(first.state, [source(evening, [["2026-12-27", palace, arsenal, 0, 2]])], evening, "https://s");
    expect(second.posts.find((p) => p.key === "result:weekly:2026-W52:pitchedge")!.text).toContain("6 of 6 right");
    expect(second.state.slips.filter((s) => s.kind === "weekly").map(verdict)).toEqual(["WON", "WON"]);
  });
  it("keeps our slip next to PitchEdge's of the same day", () => {
    const old = (pitchedge as Slip[]).find((s) => s.key === "2026-12-26")!;
    const ours: Slip = { ...old, announced: undefined, graded: undefined, legs: old.legs.map((l) => ({ ...l, result: undefined })) };
    const both = withSlips({ ...EMPTY, slips: [ours] }, pitchedge as Slip[]);
    expect(both.slips.filter((s) => s.key === "2026-12-26")).toHaveLength(2);
    expect(findSlip(both.slips, "daily", Date.parse("2026-12-26T12:00:00Z"))).toBe(ours);
  });
  it("keeps forecasts of a league that did not load", () => {
    const { state } = run(EMPTY, [source(SUNDAY)], SUNDAY, "https://s");
    expect(run(state, [], SUNDAY + HOUR, "https://s").state.open).toEqual(state.open);
  });
});

describe("bot answers", () => {
  const { state } = run(EMPTY, [source(SUNDAY)], SUNDAY, "https://s");
  const say = (text: string, isPrivate = true, board: State | undefined = state) => answer(text, isPrivate, "atlas_bot", board, SUNDAY, "https://s");
  it("every command", () => {
    expect(say("/start")).toContain("/today");
    expect(say("/today")).toContain("Daily Top");
    expect(say("/weekly")).toMatch(/Weekly slip|No slip this week/);
    expect(say("/next")).toMatch(/Strongest|No strong/);
    expect(say("/record")).toContain("No forecast has been checked yet");
    expect(say("/today", true, EMPTY)).toContain("No slip for today yet");
    expect(answer("/today", true, undefined, undefined, SUNDAY, "https://s")).toContain("not in yet");
  });
  it("keeps quiet in groups unless asked", () => {
    expect([say("hello", false), say("/today@other_bot", false), say("/dance", false)]).toEqual([null, null, null]);
    expect(say("/today@Atlas_Bot", false)).toContain("Daily Top");
    expect(say("hello")).toContain("/help");
  });
});

const TOKEN = `123456789:${"a".repeat(35)}`;
const ENV = { TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_CHAT_ID: "https://t.me/atlaspicks" };
let sent: { method: string; body: Record<string, unknown> }[];
let refuse = false;
let mayPost = true;
let keys: CryptoKeyPair;
let env: Record<string, unknown>;

beforeEach(async () => {
  sent = [];
  refuse = false;
  mayPost = true;
  keys = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", keys.publicKey);
  vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/jwks")) return Response.json({ keys: [{ ...jwk, kid: "k1" }] });
    const method = url.split("/").at(-1)!;
    expect(url).toBe(`https://api.telegram.org/bot${TOKEN}/${method}`);
    sent.push({ method, body: JSON.parse(String(init?.body)) });
    if (method === "getMe") return Response.json({ ok: true, result: { id: 1, username: "atlas_bot" } });
    if (method === "getChatMember") return Response.json({ ok: true, result: { status: "administrator", can_post_messages: mayPost } });
    return refuse && method === "sendMessage" ? Response.json({ ok: false, description: "Bad Request: chat not found" }) : Response.json({ ok: true, result: true });
  });
  const store = new Map<string, unknown>();
  const storage = { get: async (k: string) => store.get(k), put: async (k: string, v: unknown) => void store.set(k, v), delete: async (k: string) => store.delete(k) };
  env = { ...ENV };
  const memory = new TelegramMemory({ storage } as never, env as never);
  env.TELEGRAM = { idFromName: (n: string) => n, get: () => ({ fetch: (u: string, i: RequestInit) => memory.fetch(new Request(u, i)) }) };
});
afterEach(() => vi.unstubAllGlobals());

const b64 = (data: string | ArrayBuffer) => Buffer.from(data as string).toString("base64url");
async function pass(claims: Record<string, unknown> = {}, signer = keys.privateKey) {
  const head = b64(JSON.stringify({ alg: "RS256", kid: "k1" }));
  const body = b64(JSON.stringify({ iss: "https://token.actions.githubusercontent.com", aud: SITE_URL, exp: Date.now() / 1000 + 300, repository: "mosesadera777-dev/atlas-tv", ref: "refs/heads/main", ...claims }));
  return `Bearer ${head}.${body}.${b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", signer, new TextEncoder().encode(`${head}.${body}`)))}`;
}
async function send(path: string, init: RequestInit = {}) {
  const res = await worker.fetch(new Request(`https://tv.test/api/telegram${path}`, init) as never, env as never, {} as never);
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}
const post = async (body: unknown, auth?: string) => send("/run", { method: "POST", body: JSON.stringify(body), headers: { Authorization: auth ?? (await pass()) } });

describe("telegram in the Worker", () => {
  it("lets only our own workflow in", async () => {
    const other = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
    for (const auth of ["", "Bearer x", await pass({ repository: "somebody/atlas-tv" }), await pass({ ref: "refs/heads/other" }), await pass({ aud: "x" }), await pass({ exp: 1 }), await pass({}, other.privateKey)]) {
      expect((await post({}, auth)).status, auth.slice(0, 12)).toBe(401);
    }
    expect(sent).toEqual([]);
    expect((await send("/state", { headers: { Authorization: await pass() } })).body).toEqual(EMPTY);
  });
  it("posts each message once, four at a time, and tries refused ones again", async () => {
    const posts = [1, 2, 3, 4, 5].map((n) => ({ key: `k${n}`, text: `m${n}` }));
    refuse = true;
    expect(await post({ state: EMPTY, posts })).toMatchObject({ status: 502, body: { posted: [], problems: ["k1: Bad Request: chat not found"] } });
    refuse = false;
    expect((await post({ posts })).body.posted).toEqual(["k1", "k2", "k3", "k4"]);
    expect((await post({ posts })).body.posted).toEqual(["k5"]);
    expect((await post({ posts })).body.posted).toEqual([]);
    expect(sent.find((s) => s.method === "sendMessage")!.body.chat_id).toBe("@atlaspicks");
    expect((await send("")).body).toEqual({ channel: "atlaspicks", bot: "atlas_bot" });
  });
  it("reports a bot that may not post, before there is anything to post", async () => {
    mayPost = false;
    expect(await post({ state: EMPTY })).toMatchObject({ status: 502, body: { problems: ["channel: the bot is not an administrator who may post"] } });
  });
  it("shows slips and record on the site, but not what is still being worked on", async () => {
    const { state } = run(EMPTY, [source(SUNDAY)], SUNDAY, "https://s");
    expect((await send("/slips")).body).toEqual({ slips: [], weeks: {}, waiting: 0 });
    await post({ state });
    const { body } = await send("/slips");
    expect(body.slips).toEqual(state.slips);
    expect(Object.keys(body)).not.toContain("open");
  });
  it("answers Telegram and nobody else", async () => {
    const ask = async (text: string, secret: string, type = "private") =>
      send("/webhook", { method: "POST", headers: { "X-Telegram-Bot-Api-Secret-Token": secret }, body: JSON.stringify({ update_id: 1, message: { message_id: 7, text, chat: { id: 5, type } } }) });
    const secret = await webhookSecret(TOKEN);
    expect((await ask("/help", "wrong")).status).toBe(401);
    expect((await ask("/help", secret)).body).toMatchObject({ method: "sendMessage", chat_id: 5, text: expect.stringContaining("/record") });
    expect((await ask("hello", secret, "group")).body).toEqual({ ok: true });
    for (let i = 0; i < 25; i++) await ask("/help", secret);
    expect((await ask("/help", secret)).body).toEqual({ ok: true });
  });
  it("says what is missing, but never the token", async () => {
    env.TELEGRAM_CHAT_ID = "";
    expect(await send("/state", { headers: { Authorization: await pass() } })).toEqual({ status: 503, body: { error: "TELEGRAM_CHAT_ID is not set" } });
    expect(settings({ TELEGRAM_BOT_TOKEN: "nonsense" })).toEqual({ problem: "TELEGRAM_BOT_TOKEN is not a bot token from @BotFather" });
    expect(settings({ TELEGRAM_BOT_TOKEN: `https://api.telegram.org/bot${TOKEN}/getMe`, TELEGRAM_CHAT_ID: "-1001234567890" })).toEqual({ token: TOKEN, chat: "-1001234567890" });
    expect((await send("/nothing")).status).toBe(404);
  });
});
