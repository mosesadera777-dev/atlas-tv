"use client";

import { withBase } from "@/config/site";
import type { Source } from "@/lib/titles";
import { useTitles } from "@/lib/use-titles";

/** Who the data is from. TMDB asks for its logo and for this sentence, word for word. */
export default function Credit({ where = false }: { where?: boolean }) {
  const { data } = useTitles<{ source: Source }>("source");
  if (!data) return null;
  return (
    <div className="mt-12 max-w-[68ch] space-y-3 text-sm text-muted">
      {data.source === "tmdb" && (
        <>
          <a href="https://www.themoviedb.org" target="_blank" rel="noopener" className="inline-block rounded-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={withBase("/tmdb.svg")} alt="TMDB" width={154} height={20} className="h-5 w-auto" />
          </a>
          <p>This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.</p>
          {where && <p>Where to watch: data from JustWatch.</p>}
        </>
      )}
      <p>
        {data.source === "tmdb" ? "Air schedule" : "Series, pictures and ratings"} from{" "}
        <a href="https://www.tvmaze.com" target="_blank" rel="noopener" className="link">
          TVmaze
        </a>{" "}
        (
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener" className="link">
          CC BY-SA
        </a>
        ).
      </p>
    </div>
  );
}
