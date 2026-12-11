import Site, { noField } from "../components/Site";
import { assetUrl } from "../lib/asset-url";
import SiteHead from "../components/SiteHead";
import { loadSite } from "../lib/content";

export default function Home() {
  return (
    <>
      <SiteHead />
      <Site data={loadSite()} field={noField} />
      <script src={assetUrl("/js/main.js")} defer />
    </>
  );
}
