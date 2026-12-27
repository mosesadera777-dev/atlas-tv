"use client";

import { withBase } from "@/config/site";
import type { Source } from "@/lib/titles";
import { useTitles } from "@/lib/use-titles";

/** Who the data is from. TMDB asks for its logo and for this sentence, word for word. */
export default function Credit({ where = false, streaming = false, titles = true }: { where?: boolean; streaming?: boolean; titles?: boolean }) {
  const { data } = useTitles<{ source: Source; lists?: number }>("source");
  if (!data && !streaming) return null;
  return (
    <div className="mt-12 max-w-[68ch] space-y-3 text-sm text-muted">
      {streaming && (
        <p>
          Streaming availability metadata and images are provided by{" "}
          <a href="https://www.movieofthenight.com/about/api" target="_blank" rel="noopener" className="link">
            Streaming Availability API by Movie of the Night
          </a>
          .
        </p>
      )}
      {titles && (data?.source === "trakt" || !!data?.lists) && (
        <p>
          Films and series from{" "}
          <a href="https://trakt.tv" target="_blank" rel="noopener" className="link">
            Trakt
          </a>
          . Atlas TV uses Trakt but is not endorsed or certified by Trakt.
        </p>
      )}
      {titles && data?.source === "tmdb" && (
        <>
          <a href="https://www.themoviedb.org" target="_blank" rel="noopener" className="inline-block rounded-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={withBase("/tmdb.svg")} alt="TMDB" width={154} height={20} className="h-5 w-auto" />
          </a>
          <p>This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.</p>
          {where && <p>Where to watch: data from JustWatch.</p>}
        </>
      )}
      {titles && data && (
        <p>
          {data.source !== "tvmaze" ? "Air schedule" : "Series, pictures and ratings"} from{" "}
          <a href="https://www.tvmaze.com" target="_blank" rel="noopener" className="link">
            TVmaze
          </a>{" "}
          (
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener" className="link">
            CC BY-SA
          </a>
          ).
        </p>
      )}
    </div>
  );
}
