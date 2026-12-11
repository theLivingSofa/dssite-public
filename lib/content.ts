import { readFileSync } from "node:fs";
import path from "node:path";
import { imageSize } from "./content-rules.mjs";
import type { SiteQuery } from "../tina/__generated__/types";

const NAMES = ["settings", "hero", "profile", "quote", "timeline", "research", "institute", "roles", "gallery", "contact", "footer"] as const;

// The public page reads the files of the commit being built, so a save can never
// publish content that TinaCloud has not finished indexing.
export function loadSite() {
  const entries = NAMES.map((name) => [
    name,
    JSON.parse(readFileSync(path.join(process.cwd(), "content/site", `${name}.json`), "utf8")),
  ]);
  const site = Object.fromEntries(entries) as SiteQuery;
  // Book covers are shown as they are, so read their size to reserve the space.
  for (const book of site.research.books ?? []) {
    if (!book?.image) continue;
    try {
      const file = path.join(process.cwd(), "public", book.image);
      const size = imageSize(readFileSync(file), path.extname(file).slice(1).toLowerCase().replace("jpeg", "jpg"));
      if (size) (book as { coverSize?: unknown }).coverSize = size;
    } catch {
      // A missing file is reported by the content check, not here.
    }
  }
  return site;
}
