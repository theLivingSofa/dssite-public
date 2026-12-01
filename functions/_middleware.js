// A Bulk Redirect in Cloudflare sends every old address to the live one before this runs: see
// SECURITY.md. This runs only for /api/ (public/_routes.json), as a second guard for old copies.
const LIVE_HOST = "profsharma.com";
const PAGES_HOST = "dssite-public.pages.dev";

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  // "example.com." with a final dot is the same address, and would slip past the checks below.
  const host = url.hostname.replace(/\.+$/, "");
  if (host !== url.hostname || host === PAGES_HOST || host.endsWith(`.${PAGES_HOST}`) || host === `www.${LIVE_HOST}`) {
    return new Response(null, {
      status: 308,
      headers: { location: `https://${LIVE_HOST}${url.pathname}${url.search}`, "cache-control": "no-store" },
    });
  }
  return next();
}
