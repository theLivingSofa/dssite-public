import type { ReactNode } from "react";
import { assetUrl } from "../lib/asset-url";
import { loadSite } from "../lib/content";
import { fontAttributes } from "../lib/fonts.mjs";
import { responsive } from "../lib/images";

export default function RootLayout({ children }: { children: ReactNode }) {
  const { settings: s, hero } = loadSite();
  const portrait = responsive(hero.portrait, 480);

  return (
    <html lang="en" suppressHydrationWarning {...fontAttributes(s.typography)}>
      <head>
        <meta name="theme-color" content="#F3EEE4" />
        <link rel="icon" type="image/png" sizes="32x32" href="/assets/icons/icon-32.png" />
        <link rel="icon" type="image/png" sizes="48x48" href="/assets/icons/icon-48.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/assets/icons/icon-192.png" />
        <link rel="apple-touch-icon" href="/assets/icons/icon-180.png" />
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
        <link rel="stylesheet" href={assetUrl("/css/main.css")} />
        {(s.customFonts?.length ?? 0) > 0 && <link rel="stylesheet" href={assetUrl("/css/custom-fonts.css")} />}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
