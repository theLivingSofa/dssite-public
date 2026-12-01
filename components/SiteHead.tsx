import { responsive } from "../lib/images";
import { loadSite } from "../lib/content";

// Titles, sharing tags and structured data for the public page only. They are not in the
// layout, so the editor preview and the 404 page never claim to be the home page.
export default function SiteHead() {
  const { settings: s, hero, footer } = loadSite();
  const person = s.person;
  const site = s.siteUrl ?? undefined;
  const shareImage = new URL(s.shareImage ?? "/assets/img/og.jpg", site).href;
  const portrait = responsive(hero.portrait, 1600).src;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${site}#website`, url: site, name: s.siteName, inLanguage: "en-IN" },
      {
        "@type": "ProfilePage",
        "@id": `${site}#page`,
        url: site,
        name: s.title,
        description: s.description,
        isPartOf: { "@id": `${site}#website` },
        mainEntity: { "@id": `${site}#person` },
        inLanguage: "en-IN",
        dateModified: footer.updatedDate || undefined,
      },
      {
        "@type": "Person",
        "@id": `${site}#person`,
        url: site,
        name: person?.name,
        honorificPrefix: person?.honorificPrefix,
        alternateName: person?.name && person.honorificPrefix ? `${person.honorificPrefix} ${person.name}` : undefined,
        jobTitle: person?.jobTitle,
        description: person?.description,
        image: portrait && new URL(portrait, site).href,
        worksFor: { "@type": "CollegeOrUniversity", name: person?.worksForName, url: person?.worksForUrl },
        alumniOf: { "@type": "CollegeOrUniversity", name: person?.alumniOf },
        knowsAbout: person?.knowsAbout,
        sameAs: person?.sameAs,
      },
    ],
  };

  return (
    <>
      <title>{s.title}</title>
      <meta name="robots" content="max-image-preview:large, max-snippet:-1" />
      <meta name="description" content={s.description ?? undefined} />
      <link rel="canonical" href={s.siteUrl ?? undefined} />
      <meta property="og:type" content="profile" />
      <meta property="og:site_name" content={s.siteName ?? undefined} />
      <meta property="og:title" content={s.shareTitle ?? undefined} />
      <meta property="og:description" content={s.shareDescription ?? undefined} />
      <meta property="og:url" content={s.siteUrl ?? undefined} />
      <meta property="og:image" content={shareImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={s.shareImageAlt ?? undefined} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={s.shareTitle ?? undefined} />
      <meta name="twitter:description" content={s.shareDescription ?? undefined} />
      <meta name="twitter:image" content={shareImage} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
