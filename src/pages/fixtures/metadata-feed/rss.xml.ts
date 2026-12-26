import type { APIRoute } from "astro";
import { fixturePublicMetadataFeeds } from "../../../lib/public-metadata-feed.ts";

export const prerender = true;
export const GET: APIRoute = () =>
  new Response(fixturePublicMetadataFeeds().rss, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
