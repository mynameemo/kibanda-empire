# Kibanda Empire

Run a Nairobi roadside kiosk and grow it into a market empire. A browser game made with plain HTML5 canvas (no engine, no build step).

Play: https://kibanda-empire.pages.dev

## What's in the game
- Stock stalls from crates, serve customers at the M-Pesa till, unlock Sukuma, Mandazi (fried on a jiko) and Airtime.
- Days with a lunch rush, two daily goals and an end-of-day summary.
- Matatu rushes, Mama Mboga (buys 3), tourists (pay double), and a pickpocket to catch.
- Upgrades: bigger basket, faster shoes, helper, cashier. Haraka streak bonus.
- Works offline (installable web app), saves progress on the device, pause any time.

## Folders
| Path | What it is |
|---|---|
| `public/` | The website version: `index.html` (the whole game), offline service worker, manifest, icons |
| `functions/api/` | Cloudflare Pages Functions for the shop: `verify` (confirms a Paystack payment), `restore` (Golden Kibanda on a new phone), `shop-status` |
| `tools/build-crazygames.mjs` | Builds the CrazyGames version into `dist/kibanda-empire-crazygames/` (and the zip) |
| `store-assets/` | Cover images for game portals |

## Shop (website only)
Golden Kibanda (KSh 99) and a bag of 500 coins (KSh 20), paid with M-Pesa or card through Paystack.
The Paystack **secret** key is stored only in Cloudflare as the secret `PAYSTACK_SECRET`. Never commit it.
The shop stays closed until `/api/shop-status` reports `"mode":"live"`.

## Deploy (Cloudflare Pages)
```
npx -y wrangler@4 pages deploy public --project-name=kibanda-empire --branch=main --commit-dirty=true
```

## CrazyGames version
```
node tools/build-crazygames.mjs
```
Then upload `dist/kibanda-empire-crazygames/` (or `dist/kibanda-empire-crazygames.zip`). `node tools/deploy.mjs` rebuilds both automatically. That build uses the CrazyGames SDK (rewarded ad for free coins, short ad between days) and has no Paystack, analytics or service worker.
