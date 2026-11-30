// Builds the CrazyGames version of Kibanda Empire from public/index.html.
// Run from the project folder:  node tools/build-crazygames.mjs
// Output: dist/kibanda-empire-crazygames/index.html  (upload that folder, or the zip made from it, on developer.crazygames.com)
//
// Differences from the website version:
//  - loads the CrazyGames SDK and sets window.KE_PORTAL = "crazygames"
//  - no Paystack shop (CrazyGames doesn't allow outside payments): the Shop gives free coins for a rewarded ad,
//    and a short ad plays between days
//  - no GoatCounter, no offline service worker, no manifest (CrazyGames hosts and measures the game itself)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let html = fs.readFileSync(path.join(root, "public", "index.html"), "utf8");

const drop = [
  /\s*<!-- Anonymous visit and progress counts[^\n]*-->/,
  /\s*<script data-goatcounter=[^\n]*<\/script>/,
  /\s*<meta name="theme-color"[^\n]*>/,
  /\s*<link rel="manifest"[^\n]*>/,
  /\s*<link rel="icon"[^\n]*>/,
  /\s*<link rel="apple-touch-icon"[^\n]*>/,
];
for (const re of drop) {
  if (!re.test(html)) throw new Error("Build pattern not found: " + re);
  html = html.replace(re, "");
}
const marker = "<title>Kibanda Empire</title>";
if (!html.includes(marker)) throw new Error("title not found");
html = html.replace(marker, marker + '\n<script>window.KE_PORTAL = "crazygames";</script>\n<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>');
if (/js\.paystack\.co\/v2\/inline\.js/.test(html) && !/PORTAL \|\| window\.PaystackPop/.test(html)) throw new Error("Paystack loader is not portal-guarded");

const out = path.join(root, "dist", "kibanda-empire-crazygames");
fs.mkdirSync(out, { recursive: true }); // update the folder in place (it's the one uploaded to CrazyGames)
fs.writeFileSync(path.join(out, "index.html"), html);
console.log("Built", path.join(out, "index.html"), (html.length / 1024).toFixed(1) + " KB");
