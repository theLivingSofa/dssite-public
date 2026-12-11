import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

// The server keeps stylesheets and scripts in visitors' browsers for hours. A version in the
// address, taken from the file's contents, makes a changed file load at once and an unchanged one stay cached.
export function assetUrl(file: string) {
  try {
    const bytes = readFileSync(path.join(process.cwd(), "public", file));
    return `${file}?v=${createHash("sha256").update(bytes).digest("hex").slice(0, 8)}`;
  } catch {
    return file;
  }
}
