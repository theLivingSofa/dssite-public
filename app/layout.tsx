import type { ReactNode } from "react";
import { loadSite } from "../lib/content";
import { fontAttributes } from "../lib/fonts.mjs";
import { responsive } from "../lib/images";

const ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%2316130F'/%3E%3Ctext x='16' y='23' text-anchor='middle' font-family='Georgia,serif' font-size='20' fill='%23F3EEE4'%3ED%3C/text%3E%3C/svg%3E";

export default function RootLayout({ children }: { children: ReactNode }) {
  const { settings: s, hero } = loadSite();
  const portrait = responsive(hero.portrait, 480);

  return (
    <html lang="en" suppressHydrationWarning {...fontAttributes(s.typography)}>
      <head>
        <meta name="theme-color" content="#F3EEE4" />
        <link rel="icon" href={ICON} />
        <link rel="preload" href="/assets/fonts/newsreader-var.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/assets/fonts/hanken-grotesk-var.woff2" as="font" type="font/woff2" crossOrigin="" />
        {portrait.src && (
          <link
            rel="preload"
            as="image"
            href={portrait.src}
            imageSrcSet={portrait.srcSet}
            imageSizes="(min-width: 900px) 38vw, 100vw"
            fetchPriority="high"
          />
        )}
        <link rel="stylesheet" href="/css/main.css" />
        {(s.customFonts?.length ?? 0) > 0 && <link rel="stylesheet" href="/css/custom-fonts.css" />}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
