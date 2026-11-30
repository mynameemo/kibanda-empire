// Tells the game whether the shop can take real payments: the server must hold a LIVE secret key,
// because the game uses the live public key. Otherwise customers could pay and not get their item.
// /api/shop-status?check=1 also asks Paystack whether it accepts the key (for setup checks; never shows the key).
import { json, paystack } from "./_paystack.js";
export async function onRequestGet({ request, env }) {
  const key = (env.PAYSTACK_SECRET || "").trim();
  const mode = key.startsWith("sk_live_") ? "live" : key.startsWith("sk_test_") ? "test" : "none";
  const out = { ready: mode === "live", mode };
  if (new URL(request.url).searchParams.get("check") === "1" && key) {
    try { const r = await paystack(env, "/transaction?perPage=1"); out.keyAccepted = r.status === 200; out.paystackStatus = r.status; }
    catch (e) { out.keyAccepted = false; out.paystackStatus = "unreachable"; }
  }
  return json(out);
}
