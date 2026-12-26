import type { APIRoute, GetStaticPaths } from "astro";
import { loadArchiveMediaPreview } from "../../lib/archive-media-preview";

const prefix = "/archive-media/";

export const getStaticPaths: GetStaticPaths = async () => {
  const preview = await loadArchiveMediaPreview();
  if (!preview) return [];
  return preview.files.map(file => {
    const expected = prefix + file.sha256 + (file.mediaType === "image/png" ? ".png" : ".svg");
    if (file.localUrl !== expected || !/^[a-f0-9]{64}$/u.test(file.sha256)) {
      throw new Error("Synthetic media path is inconsistent");
    }
    return {
      params: { file: file.localUrl.slice(prefix.length) },
      props: { bytes: file.bytes, mediaType: file.mediaType },
    };
  });
};

export const GET: APIRoute = ({ props }) =>
  new Response(new Uint8Array(props.bytes), {
    headers: {
      "Content-Type": props.mediaType,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
