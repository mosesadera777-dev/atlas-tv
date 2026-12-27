import { RefreshCw } from "lucide-react";
import type { Trouble as Kind } from "@/lib/use-titles";

const TEXT: Record<Kind, [string, string]> = {
  offline: ["You are offline", "Check your connection, then try again."],
  busy: ["Too many questions at once", "Wait a moment, then try again."],
  broken: ["The film service did not answer", "This is usually short. Try again in a moment."],
  not_found: ["This title is not here", "The link may be old. Search for the name instead."],
  no_key: ["Films cannot be looked up yet", "Series can. Search for one instead."],
};
export default function Trouble({ kind, again }: { kind: Kind; again: () => void }) {
  const [title, text] = TEXT[kind];
  return (
    <div role="alert" className="panel p-6">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-muted">{text}</p>
      {kind !== "not_found" && kind !== "no_key" && (
        <button type="button" onClick={again} className="key mt-4">
          <RefreshCw className="size-4" aria-hidden="true" /> Try again
        </button>
      )}
    </div>
  );
}
