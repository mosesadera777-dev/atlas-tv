import { expect, it } from "vitest";
import { sameChannel } from "@/lib/same-channel";

it.each([
  [["ATB"], "ATB Digital: ATB en vivo"],
  [["Caracol TV"], "Caracol Televisión: Caracol Televisión EN VIVO 🔴 – Señal"],
  [["TV Cancao Nova Rede", "TV Canção Nova"], "TV Canção Nova: AO VIVO"],
  [["News18 Kerala"], "News18 Kerala: Top Headlines Of The Hour LIVE"],
  [["ChannelOne TV"], "ChannelOne TV: Channel One TV Live"],
  [["NTV NEWS24", "日テレNEWS24"], "日テレNEWS24: LIVE"],
])("knows %j by its name", (names, there) => expect(sameChannel(names, there)).toBe(true));

it.each([
  [["BabyTV"], "Disney Club UK: Play along"],
  [["Vybez Radio TV"], "KTN News Kenya: KTN Kenya | Live"],
  [["D13"], "Teletrece: EN VIVO: Noticias de Chile y el Mundo"],
  [["NTA"], "Santa Radio: Santa live"],
  [["Imam Hussein TV 5"], "AlZahra TV: Kerbela Canlı: İmam Hüseyin"],
  [[""], "Anything"],
])("does not take another channel for %j", (names, there) => expect(sameChannel(names, there)).toBe(false));
