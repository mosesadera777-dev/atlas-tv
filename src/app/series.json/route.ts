import { CARDS } from "@/lib/shows";

export const dynamic = "force-static";
export const GET = () => Response.json(CARDS);
