const HEADERS = { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=3600", "Accept-Ranges": "bytes" };

/** An MP3, or the part of it that the browser asks for. Without parts, a browser cannot go back a few words. */
export function recording(bytes: Uint8Array, request: Request): Response {
  const total = bytes.byteLength;
  const [, first = "", final = ""] = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "") ?? [];
  if (!first && !final) return new Response(new Uint8Array(bytes), { headers: { ...HEADERS, "Content-Length": String(total) } });
  const start = first ? Number(first) : Math.max(0, total - Number(final));
  const end = first && final ? Math.min(Number(final), total - 1) : total - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  return new Response(new Uint8Array(bytes.subarray(start, end + 1)), {
    status: 206, headers: { ...HEADERS, "Content-Length": String(end - start + 1), "Content-Range": `bytes ${start}-${end}/${total}` },
  });
}
