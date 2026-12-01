// The site has one public address. Cloudflare's own address, the address every deployment
// keeps (such as abc12345.dssite-public.pages.dev, which would leave older versions
// readable) and www are all sent there.
const LIVE_HOST = "profsharma.com";
const PAGES_HOST = "dssite-public.pages.dev";

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.hostname === PAGES_HOST || url.hostname.endsWith(`.${PAGES_HOST}`) || url.hostname === `www.${LIVE_HOST}`) {
    return new Response(null, {
      status: 308,
      headers: { location: `https://${LIVE_HOST}${url.pathname}${url.search}`, "cache-control": "no-store" },
    });
  }
  return next();
}
