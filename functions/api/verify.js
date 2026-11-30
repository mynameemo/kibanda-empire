// Confirms a payment with Paystack before the game unlocks anything.
// Each payment only unlocks the product it was made for (checked against the product saved with the payment).
import { PRICES_KES, json, sameSite, paystack, meta } from "./_paystack.js";
export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.PAYSTACK_SECRET) return json({ ok: false, error: "not_configured" }, 503);
  let reference = "", product = "";
  try { ({ reference = "", product = "" } = await request.json()); } catch { return json({ ok: false, error: "bad_request" }, 400); }
  if (!/^[\w.\-]{6,100}$/.test(reference)) return json({ ok: false, error: "bad_reference" }, 400);
  if (!Object.hasOwn(PRICES_KES, product)) return json({ ok: false, error: "bad_product" }, 400);
  try {
    const r = await paystack(env, "/transaction/verify/" + encodeURIComponent(reference));
    const body = await r.json().catch(() => ({}));
    const t = body && body.data;
    const ok = r.ok && body.status === true && t && t.status === "success" && t.currency === "KES"
      && Number(t.amount) >= PRICES_KES[product] * 100 && meta(t).product === product;
    if (!ok) console.warn("Payment not confirmed", { reference, product, http: r.status, status: t && t.status });
    return json({ ok: !!ok, reference, product });
  } catch (e) {
    console.error("Paystack verify failed", e);
    return json({ ok: false, error: "upstream" }, 502);
  }
}
