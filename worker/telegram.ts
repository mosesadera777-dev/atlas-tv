import { SITE_URL } from "../src/config/site.ts";
import { COMMANDS, answer } from "../src/lib/telegram/messages.ts";
import { EMPTY, type Post, type State } from "../src/lib/telegram/job.ts";
import { fromOurWorkflow } from "./github.ts";
import type { Env } from "./videos.ts";

/** Posts per run, so that a backlog cannot flood the channel. */
const MOST = 4;
/** Questions that one chat may ask in a minute. */
const PER_MINUTE = 20;
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Forgives a token pasted with its address, and a channel pasted as a link. */
export function settings(env: Pick<Env, "TELEGRAM_BOT_TOKEN" | "TELEGRAM_CHAT_ID">): { token: string; chat: string } | { problem: string } {
  const token = /(\d{5,15}:[\w-]{30,64})/.exec(env.TELEGRAM_BOT_TOKEN ?? "")?.[1];
  if (!token) return { problem: env.TELEGRAM_BOT_TOKEN ? "TELEGRAM_BOT_TOKEN is not a bot token from @BotFather" : "TELEGRAM_BOT_TOKEN is not set" };
  const raw = (env.TELEGRAM_CHAT_ID ?? "").trim().replace(/^["']|["']$/g, "").replace(/^(?:https?:\/\/)?(?:t|telegram)\.me\//i, "").replace(/\/+$/, "");
  const chat = /^-?\d{5,20}$/.test(raw) ? raw : `@${raw.replace(/^@/, "")}`;
  if (!/^(?:@[a-z]\w{4,31}|-?\d{5,20})$/i.test(chat)) return { problem: raw ? "TELEGRAM_CHAT_ID is not a channel (@name) or a chat number" : "TELEGRAM_CHAT_ID is not set" };
  return { token, chat };
}

/** Telegram sends this back with every message, so that nobody else can pretend to be Telegram. */
export async function webhookSecret(token: string): Promise<string> {
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", text.encode(token), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sum = new Uint8Array(await crypto.subtle.sign("HMAC", key, text.encode("atlas-tv webhook")));
  return Array.from(sum, (b) => b.toString(16).padStart(2, "0")).join("");
}

interface Reply<T> {
  ok: boolean;
  result?: T;
  description?: string;
}
async function call<T>(token: string, method: string, body: unknown): Promise<Reply<T>> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    return await res.json<Reply<T>>();
  } catch {
    return { ok: false, description: "Telegram did not answer" }; // the error would name the address, and that holds the token
  }
}
const message = (chat: string | number, text: string) => ({ chat_id: chat, text: text.slice(0, 4096), parse_mode: "HTML", link_preview_options: { is_disabled: true } });

/** The memory of the bot: one object that takes one request at a time, so nothing is posted twice. */
export class TelegramMemory {
  private asked = new Map<number, number>();
  private minute = 0;
  constructor(
    private ctx: DurableObjectState,
    private env: Env
  ) {}

  async fetch(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
    const set = settings(this.env);
    if (pathname === "/about") {
      const bot = await this.ctx.storage.get<string>("bot");
      return json({ channel: "chat" in set && set.chat.startsWith("@") && bot ? set.chat.slice(1) : null, bot: bot ?? null });
    }
    if (pathname === "/slips") {
      const { slips, weeks, waiting, since } = (await this.ctx.storage.get<State>("state")) ?? EMPTY;
      return json({ slips, weeks, waiting, since });
    }
    if ("problem" in set) return json({ error: set.problem }, 503);
    if (pathname === "/state") return json((await this.ctx.storage.get<State>("state")) ?? EMPTY);
    if (pathname === "/ask") return this.ask(await request.json());
    return this.run(set.token, set.chat, await request.json());
  }

  private async ask({ chat, text, isPrivate }: { chat: number; text: string; isPrivate: boolean }): Promise<Response> {
    const minute = Math.floor(Date.now() / 60_000);
    if (minute !== this.minute) [this.minute, this.asked] = [minute, new Map()];
    const times = (this.asked.get(chat) ?? 0) + 1;
    this.asked.set(chat, times);
    if (times > PER_MINUTE) return json({ text: null });
    const [state, bot] = await Promise.all([this.ctx.storage.get<State>("state"), this.ctx.storage.get<string>("bot")]);
    return json({ text: answer(text, isPrivate, bot, state, Date.now(), SITE_URL) });
  }

  private async run(token: string, chat: string, { state, posts }: { state?: State; posts?: Post[] }): Promise<Response> {
    const me = await call<{ id: number; username: string }>(token, "getMe", {});
    if (!me.ok) return json({ error: `Telegram: ${me.description}` }, 502);
    await this.ctx.storage.put("bot", me.result!.username);
    const hook = await call(token, "setWebhook", { url: `${SITE_URL}/api/telegram/webhook`, secret_token: await webhookSecret(token), allowed_updates: ["message"], max_connections: 10 });
    await call(token, "setMyCommands", { commands: COMMANDS });
    if (state) await this.ctx.storage.put("state", state);
    const done: string[] = [];
    const problems = hook.ok ? [] : [`setWebhook: ${hook.description}`];
    const self = await call<{ status: string; can_post_messages?: boolean }>(token, "getChatMember", { chat_id: chat, user_id: me.result!.id });
    if (!self.ok) problems.push(`channel: ${self.description}`);
    else if (/left|kicked/.test(self.result!.status) || self.result!.can_post_messages === false) problems.push("channel: the bot is not an administrator who may post");
    for (const { key, text } of posts ?? []) {
      if (done.length === MOST) break;
      if (await this.ctx.storage.get(`posted:${key}`)) continue;
      // Noted first: better one post too few than the same one twice.
      await this.ctx.storage.put(`posted:${key}`, Date.now());
      const sent = await call(token, "sendMessage", message(chat, text));
      if (sent.ok) {
        done.push(key);
        continue;
      }
      problems.push(`${key}: ${sent.description}`);
      // A refusal is certain, so the next run may try again. After silence it may have gone out.
      if (sent.description !== "Telegram did not answer") await this.ctx.storage.delete(`posted:${key}`);
      break;
    }
    return json({ bot: me.result!.username, posted: done, problems }, problems.length > 0 ? 502 : 200);
  }
}

interface Update {
  message?: { message_id: number; text?: string; chat?: { id: number; type: string } };
}

/** GET /api/telegram and /slips for the site, /webhook for Telegram, and /state and /run for the workflow. */
export async function telegram(path: string, request: Request, env: Env): Promise<Response> {
  if (!env.TELEGRAM) return json({ error: "not_available" }, 404);
  const memory = env.TELEGRAM.get(env.TELEGRAM.idFromName("main"));
  const ask = (to: string, body?: unknown) => memory.fetch(`https://memory${to}`, body === undefined ? {} : { method: "POST", body: JSON.stringify(body) }) as unknown as Promise<Response>;
  const { method } = request;
  if ((path === "" || path === "slips") && method === "GET") {
    const { body } = await ask(path === "" ? "/about" : "/slips");
    return new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" } });
  }
  if (path === "webhook" && method === "POST") {
    const set = settings(env);
    if ("problem" in set) return json({ error: "not_available" }, 404);
    if (request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== (await webhookSecret(set.token))) return json({ error: "unauthorized" }, 401);
    const { message: m } = await request.json<Update>().catch((): Update => ({}));
    if (!m?.chat || typeof m.text !== "string") return json({ ok: true });
    const isPrivate = m.chat.type === "private";
    const { text } = await (await ask("/ask", { chat: m.chat.id, text: m.text.slice(0, 200), isPrivate })).json<{ text: string | null }>();
    // Telegram carries out what the answer says.
    return json(text ? { method: "sendMessage", ...message(m.chat.id, text), ...(isPrivate ? {} : { reply_parameters: { message_id: m.message_id, allow_sending_without_reply: true } }) } : { ok: true });
  }
  if ((path === "state" && method === "GET") || (path === "run" && method === "POST")) {
    if (!(await fromOurWorkflow(request, SITE_URL))) return json({ error: "unauthorized" }, 401);
    return path === "state" ? ask("/state") : ask("/run", await request.json());
  }
  return json({ error: "not_found" }, 404);
}
