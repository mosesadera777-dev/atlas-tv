import { CHANNELS } from "@/lib/tv";

export const dynamic = "force-static";
export const GET = () => Response.json(CHANNELS);
