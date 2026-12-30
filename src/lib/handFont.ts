/** NeuraProof's Adobe Fonts kit: Chauncy Pro, the hand lettering of the current site. */
const KIT = "https://use.typekit.net/dci3fwy.css";

/** Fetches it once, when something set in it is on the page, so the first screen never waits for it. */
export function loadHandFont() {
  if (document.querySelector(`link[href="${KIT}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = KIT;
  document.head.append(link);
}
