// Writes the files search engines and AI assistants read: sitemap.xml, robots.txt, llms.txt
// and llms-full.txt. All come from the finished page, so they say only what visitors can see
// and leave out hidden sources and deleted sections. Runs last in the build.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const decode = (text) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const xml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const line = (html) => decode(html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

// The largest size of every photo on the page.
export function photos(html, site) {
  const found = [...html.matchAll(/<img\b[^>]*>/gi)].map(([tag]) => {
    const set = tag.match(/\bsrcset="([^"]+)"/i)?.[1].split(",").map((item) => item.trim().split(/\s+/)) ?? [];
    const largest = set.sort((a, b) => parseInt(b[1], 10) - parseInt(a[1], 10))[0]?.[0];
    return largest ?? tag.match(/\bsrc="([^"]+)"/i)?.[1];
  });
  return [...new Set(found.filter(Boolean).map((src) => new URL(decode(src), site).href))];
}

export function sitemap(html, site, updated) {
  const images = photos(html, site).map((src) => `    <image:image><image:loc>${xml(src)}</image:loc></image:image>\n`).join("");
  const date = /^\d{4}-\d{2}-\d{2}$/.test(updated ?? "") ? `    <lastmod>${updated}</lastmod>\n` : "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${xml(site)}</loc>
${date}${images}  </url>
</urlset>
`;
}

const AI_CRAWLERS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended"];

// /admin and /edit are not listed here: they send a noindex header, which a search engine can
// only see if it may open them.
export const robots = (site) => `User-agent: *
Allow: /
Disallow: /api/

${AI_CRAWLERS.map((name) => `User-agent: ${name}`).join("\n")}
Allow: /
Disallow: /api/

Sitemap: ${new URL("sitemap.xml", site).href}
`;

// The page's own headings, paragraphs and list items, as plain Markdown.
export function pageText(html) {
  const main = html.slice(html.indexOf("<main"), html.indexOf("</body>")).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "").replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/gi, "");
  const out = [];
  for (const [, tag, inner] of main.matchAll(/<(h[1-6]|p|blockquote|dt|dd|li|figcaption)\b[^>]*>((?:(?!<\/\1>)[\s\S])*)<\/\1>/gi)) {
    const name = tag.toLowerCase();
    // A list item that holds its own headings and paragraphs is read piece by piece instead.
    if (name === "li" && /<(h[1-6]|p)\b/i.test(inner)) {
      const when = line(inner.match(/<time\b[^>]*>([\s\S]*?)<\/time>/i)?.[1] ?? "");
      if (when) out.push(`\n**${when}**`);
      for (const [, , part] of inner.matchAll(/<(h[1-6]|p)\b[^>]*>([\s\S]*?)<\/\1>/gi)) out.push(line(part));
      continue;
    }
    const text = line(inner.replace(/<\/span>(?=[^\s.,;:)])/gi, "</span> "));
    if (!text) continue;
    if (/^h[1-6]$/.test(name)) out.push(`\n${"#".repeat(Number(name[1]))} ${text}\n`);
    else if (name === "dt") out.push(`**${text}**`);
    else if (name === "li") out.push(`- ${text}`);
    else out.push(`${text}\n`);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function llms(html, site, settings) {
  const sections = [...html.matchAll(/<section id="([a-z]+)"[\s\S]*?<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map(([, id, heading]) => `- [${line(heading)}](${new URL(`#${id}`, site).href})`);
  return `# ${settings.title}

> ${settings.description}

## Sections

${sections.join("\n")}

## Full text

- [The whole page as plain text](${new URL("llms-full.txt", site).href})
`;
}

function build() {
  const ROOT = path.resolve(import.meta.dirname, "..");
  const read = (name) => JSON.parse(readFileSync(path.join(ROOT, "content/site", `${name}.json`), "utf8"));
  const settings = read("settings");
  const site = new URL("/", settings.siteUrl).href;
  const html = readFileSync(path.join(ROOT, "out/index.html"), "utf8");
  const updated = read("footer").updatedDate;
  const write = (name, text) => writeFileSync(path.join(ROOT, "out", name), text);
  write("sitemap.xml", sitemap(html, site, updated));
  write("robots.txt", robots(site));
  write("llms.txt", llms(html, site, settings));
  write("llms-full.txt", `Source: ${site}\n\n${pageText(html)}\n`);
  console.log(`seo: sitemap with ${photos(html, site).length} photos, robots.txt, llms.txt and llms-full.txt ready`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) build();
