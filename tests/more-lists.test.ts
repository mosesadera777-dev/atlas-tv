import { describe, expect, it } from "vitest";
import type { Row } from "@/lib/channel-rules";
import { isOwnStream } from "@/lib/channel-rules";
import { fromM3u, fromTable, plainName, toEntries } from "../scripts/more-lists.mts";

const row = (id: string, name: string, more: Partial<Row> = {}): [string, Row] => [id, { id, name, country: "PT", categories: "general", is_nsfw: "FALSE", closed: "", website: "https://www.rtp.pt/", ...more }];
const rows = new Map([row("RTP1.pt", "RTP1", { alt_names: "RTP Um" }), row("RTP2.pt", "RTP2"), row("SIC.pt", "SIC"), row("SICAlt.pt", "SIC HD"), row("La1.es", "La 1", { country: "ES", website: "https://www.rtve.es/" })]);

describe("other open lists", () => {
  it("reads the usual list, with the country from its group", () => {
    const list = fromM3u('#EXTM3U\n#EXTINF:-1 tvg-id="RTP1.pt@SD" group-title="Portugal",RTP 1 Ⓖ\nhttps://streaming-live.rtp.pt/1.m3u8\n#EXTINF:-1 group-title="UK",BBC\nhttp://a.example/b.m3u8\n');
    expect(list).toEqual([
      { name: "RTP 1 Ⓖ", url: "https://streaming-live.rtp.pt/1.m3u8", id: "RTP1.pt", country: "PT" },
      { name: "BBC", url: "http://a.example/b.m3u8", id: "", country: "GB" },
    ]);
  });
  it("reads a table", () => {
    const line = "| La 1 | [m3u8 # 1](https://rtvelivestream.rtve.es/la1.m3u8) - [youtube](https://www.youtube.com/x) | [web](https://www.rtve.es/) |";
    expect(fromTable(line, "ES")).toEqual([{ name: "La 1", url: "https://rtvelivestream.rtve.es/la1.m3u8", id: "", country: "ES" }]);
  });
  it("knows a channel by its ID or its name, and passes over what is not clear", () => {
    const ask = (name: string, id = "", country = "PT") => toEntries([{ name, id, country, url: "http://streaming-live.rtp.pt/x.m3u8" }], rows, new Set()).map((c) => `${c.id} ${c.url}`);
    expect(ask("anything", "RTP2.pt")).toEqual(["RTP2.pt https://streaming-live.rtp.pt/x.m3u8"]);
    expect(ask("RTP um (720p)")).toEqual(["RTP1.pt https://streaming-live.rtp.pt/x.m3u8"]);
    expect(ask("SIC")).toEqual([]); // two channels
    expect(ask("RTP1", "", "ES")).toEqual([]);
    expect(toEntries([{ name: "RTP1", id: "RTP1.pt", url: "https://streaming-live.rtp.pt/x.m3u8" }], rows, new Set(["RTP1.pt"]))).toEqual([]);
  });
  it("ignores marks and accents in names", () => expect(plainName("Canal Málaga HD (720p) Ⓢ")).toBe("canalmalaga"));
  it("never takes a stream from a platform with its own player", () => expect(isOwnStream("https://service-stitcher.clusters.pluto.tv/a.m3u8", "https://pluto.tv/")).toBe(false));
});
