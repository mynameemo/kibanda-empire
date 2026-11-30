// Tells the game whether the shop can take real payments: the server must hold a LIVE secret key,
// because the game uses the live public key. Otherwise customers could pay and not get their item.
import { json } from "./_paystack.js";
export function onRequestGet({ env }) {
  const key = (env.PAYSTACK_SECRET || "").trim();
  const mode = key.startsWith("sk_live_") ? "live" : key.startsWith("sk_test_") ? "test" : "none";
  return json({ ready: mode === "live", mode });
}
