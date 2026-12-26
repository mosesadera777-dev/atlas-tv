import { SITE_URL } from "../src/config/site.ts";

const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: key } = process.env;
let token = { value: "", at: 0 };
/** Asks our Worker, which holds the YouTube key. Only works in a workflow on GitHub with the permission "id-token: write". */
export async function ask<T>(path: string, body: unknown): Promise<T> {
  if (!url || !key) throw new Error("This runs only in the workflow on GitHub");
  for (let attempt = 1; ; attempt++) {
    if (Date.now() - token.at > 200_000) {
      const res = await fetch(`${url}&audience=${encodeURIComponent(SITE_URL)}`, { headers: { Authorization: `Bearer ${key}` } });
      token = { value: ((await res.json()) as { value: string }).value, at: Date.now() };
    }
    const res = await fetch(`${SITE_URL}/api/${path}`, { method: "POST", headers: { Authorization: `Bearer ${token.value}`, "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (res?.ok) return (await res.json()) as T;
    const why = `${path}: ${res?.status ?? "no answer"} ${((await res?.text().catch(() => "")) ?? "").slice(0, 120)}`;
    if (attempt === 3) throw new Error(why);
    await new Promise((done) => setTimeout(done, 3_000 * attempt));
  }
}
