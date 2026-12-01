import Site, { noField } from "../components/Site";
import SiteHead from "../components/SiteHead";
import { loadSite } from "../lib/content";

export default function Home() {
  return (
    <>
      <SiteHead />
      <Site data={loadSite()} field={noField} />
      <script src="/js/main.js" defer />
    </>
  );
}
