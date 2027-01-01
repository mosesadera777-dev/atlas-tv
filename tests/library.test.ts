import { afterEach, expect, it, vi } from "vitest";
import { library } from "../worker/library";
import type { Env } from "../worker/videos";

vi.mock("../worker/github.ts", () => ({ fromOurWorkflow: () => Promise.resolve(true) }));
afterEach(() => vi.unstubAllGlobals());

const TUBE = `UC${"a".repeat(22)}`;
const uploads = async (...list: string[]) => {
  const res = await library("uploads", new Request("https://a.b/", { method: "POST", body: JSON.stringify(list) }), { YOUTUBE_API_KEY: "key" } as Env);
  return [res.status, await res.json()];
};

it("looks up the videos of a channel, or its live broadcasts", async () => {
  const asked: (string | null)[] = [];
  vi.stubGlobal("fetch", (url: URL) => (asked.push(url.searchParams.get("playlistId")), Promise.resolve(Response.json({ items: [{ contentDetails: { videoId: "aaaaaaaaaaa" } }] }))));
  expect(await uploads(TUBE, "")).toEqual([200, { ids: ["aaaaaaaaaaa"] }]);
  await uploads(TUBE, "", "live");
  expect(asked).toEqual([`UULF${"a".repeat(22)}`, `UULV${"a".repeat(22)}`]);
  expect(await uploads("somebody", "")).toEqual([400, { error: "bad_request" }]);
});

it("takes a channel that never broadcast live for an empty one", async () => {
  vi.stubGlobal("fetch", () => Promise.resolve(new Response("{}", { status: 404 })));
  expect(await uploads(TUBE, "", "live")).toEqual([200, { ids: [] }]);
});
