import { defineConfig } from "tinacms";
import { IMAGE_MIME_TYPES } from "../lib/content-rules.mjs";
import { collections } from "./collections";
import { draftForm, installDrafts } from "./drafts";

// Save draft stays in the browser. Publish writes to `edits`, and changes reach
// `production` only after the content checks pass.
const branch = "edits";

// After signing in, TinaCloud sends the browser back with a code that Tina swaps for a login.
// If that is refused, Tina's login box shows its loading dots forever. A successful login
// reloads the page, so a box that is still here later means no access.
const LOGIN_WAIT_MS = 10000;
const backFromLogin = typeof window !== "undefined" && /[?&]code=/.test(window.location.search);
function explainRefusedLogin() {
  window.setTimeout(() => {
    const picture = document.querySelector('img[alt^="Tina the Llama"]');
    if (!picture) return;
    const note = document.createElement("div");
    note.setAttribute("role", "alert");
    note.style.cssText = "margin:16px auto 0;max-width:46ch;text-align:center;font:15px/1.45 system-ui,sans-serif;color:#16130f";
    const text = document.createElement("p");
    text.style.cssText = "margin:0 0 10px";
    text.textContent = "Login was not completed. This account may not have access to this site. Use an invited account, or ask the site owner for access.";
    const again = document.createElement("button");
    again.type = "button";
    again.textContent = "Try again";
    again.style.cssText = "min-height:40px;padding:0 16px;border:1px solid #16130f;border-radius:6px;background:#fff;color:#16130f;font:600 15px/1 system-ui,sans-serif;cursor:pointer";
    again.onclick = () => window.location.replace(window.location.pathname);
    note.append(text, again);
    picture.after(note);
  }, LOGIN_WAIT_MS);
}

export default defineConfig({
  branch,
  clientId: process.env.NEXT_PUBLIC_TINA_CLIENT_ID,
  // Read-only and build-time only. The site never imports the client that holds it.
  token: process.env.TINA_TOKEN,
  build: {
    outputFolder: "admin",
    publicFolder: "public",
  },
  media: {
    accept: IMAGE_MIME_TYPES,
    tina: {
      mediaRoot: "assets/img",
      publicFolder: "public",
    },
  },
  // Every section is a single document, so Tina's back arrow would reopen the same one.
  // In the page preview it shows the list of sections instead, and keeps unsaved changes.
  cmsCallback: (cms) => {
    installDrafts(cms);
    if (typeof document !== "undefined") {
      if (backFromLogin) explainRefusedLogin();
      document.addEventListener(
        "click",
        (event) => {
          const back = (event.target as Element | null)?.closest?.('button[aria-label^="Back to "]');
          if (!back || !window.location.hash.startsWith("#/~")) return;
          event.preventDefault();
          event.stopPropagation();
          cms.dispatch({ type: "forms:set-active-form-id", value: null });
        },
        true,
      );
    }
    return cms;
  },
  formifyCallback: draftForm as never,
  schema: { collections },
});
