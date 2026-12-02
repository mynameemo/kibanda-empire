// Builds the game-portal versions of Kibanda Empire from public/index.html.
// Run from the project folder:  node tools/build-portals.mjs   (tools/deploy.mjs runs it for you)
//
// Output (folder + zip of the same file, upload either):
//   dist/kibanda-empire-crazygames/        CrazyGames SDK: rewarded ad for coins, ad between days, cloud save
//   dist/kibanda-empire-gamedistribution/  GameDistribution SDK: same ads (needs your game ID in tools/portals.json)
//   dist/kibanda-empire-itch/              itch.io: the full game, no ads and no shop
// CrazyGames ads stay off until "crazygamesAds": true in tools/portals.json (Basic Launch has no ads; turn on for Full Launch).
// All portal builds drop the Paystack shop, GoatCounter, the offline service worker and the install manifest.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cfgFile = path.join(root, "tools", "portals.json");
const cfg = fs.existsSync(cfgFile) ? JSON.parse(fs.readFileSync(cfgFile, "utf8")) : {};
const src = fs.readFileSync(path.join(root, "public", "index.html"), "utf8");

function base() {
  let html = src;
  const drop = [
    /\s*<!-- Anonymous visit and progress counts[^\n]*-->/,
    /\s*<script data-goatcounter=[^\n]*<\/script>/,
    /\s*<meta name="theme-color"[^\n]*>/,
    /\s*<link rel="manifest"[^\n]*>/,
    /\s*<link rel="icon"[^\n]*>/,
    /\s*<link rel="apple-touch-icon"[^\n]*>/,
  ];
  for (const re of drop) { if (!re.test(html)) throw new Error("Build pattern not found: " + re); html = html.replace(re, ""); }
  if (!/PORTAL \|\| window\.PaystackPop/.test(html)) throw new Error("Paystack loader is not portal-guarded");
  return html;
}
const marker = "<title>Kibanda Empire</title>";
const gdId = String(cfg.gamedistributionGameId || "").trim();
const targets = {
  crazygames: `<script>window.KE_PORTAL = "crazygames";${cfg.crazygamesAds ? "" : " window.KE_NO_ADS = true;"}</script>\n<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>`,
  gamedistribution: `<script>window.KE_PORTAL = "gamedistribution";
window["GD_OPTIONS"] = { gameId: ${JSON.stringify(gdId || "PUT-YOUR-GAMEDISTRIBUTION-GAME-ID-HERE")}, onEvent: function (event) { if (window.KE_GD_EVENT) window.KE_GD_EVENT(event); } };
(function (d, s, id) { var js, fjs = d.getElementsByTagName(s)[0]; if (d.getElementById(id)) return; js = d.createElement(s); js.id = id; js.src = "https://html5.api.gamedistribution.com/main.min.js"; fjs.parentNode.insertBefore(js, fjs); }(document, "script", "gamedistribution-jssdk"));</script>`,
  itch: `<script>window.KE_PORTAL = "itch";</script>`,
};
for (const [name, head] of Object.entries(targets)) {
  const html = base().replace(marker, marker + "\n" + head);
  const out = path.join(root, "dist", "kibanda-empire-" + name);
  fs.mkdirSync(out, { recursive: true }); // updated in place: these are the folders you upload
  fs.writeFileSync(path.join(out, "index.html"), html);
  const zip = path.join(root, "dist", "kibanda-empire-" + name + ".zip");
  execFileSync("powershell.exe", ["-NoProfile", "-Command", `Compress-Archive -Path '${path.join(out, "index.html")}' -DestinationPath '${zip}' -Force`], { stdio: "inherit" });
  console.log("Built", name.padEnd(17), (html.length / 1024).toFixed(1) + " KB");
}
if (!gdId) console.warn("Note: no GameDistribution game ID yet. Add it to tools/portals.json as {\"gamedistributionGameId\": \"...\"} and rebuild.");
