// Shared helpers for the Kibanda Empire shop. The Paystack secret key lives only in Cloudflare
// (Workers & Pages -> kibanda-empire -> Settings -> Variables and Secrets -> PAYSTACK_SECRET). Never put it in the game files.
export const PRICES_KES = { kibanda_gold: 99, kibanda_coins20: 20 };
export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
export const sameSite = (request) => {
  const url = new URL(request.url), from = request.headers.get("origin") || request.headers.get("referer") || "";
  return !from || from.startsWith(url.origin);
};
export const paystack = (env, path) =>
  fetch("https://api.paystack.co" + path, { headers: { Authorization: "Bearer " + env.PAYSTACK_SECRET.trim() } });
export const meta = (t) => { let m = t && t.metadata; if (typeof m === "string") { try { m = JSON.parse(m); } catch { m = {}; } } return m || {}; };
