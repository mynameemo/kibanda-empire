// Deploys the website version of Kibanda Empire to Cloudflare Pages.
// Run from the project folder:  node tools/deploy.mjs
// It stamps a fresh version into the game, the offline cache and version.json, so players' games notice
// the update and show "New update · Tap to update". It also rebuilds the CrazyGames zip.
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const v = new Date().toISOString().replace(/\D/g, "").slice(0, 14);

const stamp = (file, re, replacement) => {
  const f = path.join(pub, file), s = fs.readFileSync(f, "utf8");
  if (!re.test(s)) throw new Error("version marker not found in " + file);
  fs.writeFileSync(f, s.replace(re, replacement));
};
stamp("index.html", /const GAME_VERSION = "[^"]*";/, `const GAME_VERSION = "${v}";`);
stamp("sw.js", /const CACHE = "kibanda-[^"]*";/, `const CACHE = "kibanda-${v}";`);
fs.writeFileSync(path.join(pub, "version.json"), JSON.stringify({ v }) + "\n");
console.log("Version", v);

execSync("node tools/build-crazygames.mjs", { cwd: root, stdio: "inherit" });
execSync(`powershell.exe -NoProfile -Command "Compress-Archive -Path 'dist\\kibanda-empire-crazygames\\index.html' -DestinationPath 'dist\\kibanda-empire-crazygames.zip' -Force"`, { cwd: root, stdio: "inherit" });
execSync("npx -y wrangler@4 pages deploy public --project-name=kibanda-empire --branch=main --commit-dirty=true", { cwd: root, stdio: "inherit" });
