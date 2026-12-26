import type { APIRoute } from "astro";
import { fixturePublicMetadataFeeds } from "../../../lib/public-metadata-feed.ts";

export const prerender = true;
export const GET: APIRoute = () =>
  new Response(fixturePublicMetadataFeeds().llms, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
