// Restores paid upgrades (Golden Kibanda, Boda Boda Supplier, Matatu Stage Deal, Kibanda Radio) on a new phone:
// looks for successful payments for them made with this email and returns the list.
import { PRICES_KES, PERMANENT, json, sameSite, paystack, meta } from "./_paystack.js";
export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.PAYSTACK_SECRET) return json({ ok: false, error: "not_configured" }, 503);
  let email = "";
  try { ({ email = "" } = await request.json()); } catch { return json({ ok: false, error: "bad_request" }, 400); }
  email = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return json({ ok: false, error: "bad_email" }, 400);
  try {
    const c = await paystack(env, "/customer/" + encodeURIComponent(email));
    const cb = await c.json().catch(() => ({}));
    if (!c.ok || !cb.data || !cb.data.id) return json({ ok: false, owned: [] });
    const r = await paystack(env, "/transaction?customer=" + cb.data.id + "&status=success&perPage=100");
    const body = await r.json().catch(() => ({}));
    const owned = new Set();
    for (const t of Array.isArray(body.data) ? body.data : []) {
      const p = meta(t).product;
      if (t.status === "success" && t.currency === "KES" && PERMANENT.includes(p) && Number(t.amount) >= PRICES_KES[p] * 100) owned.add(p);
    }
    return json({ ok: owned.size > 0, owned: [...owned] });
  } catch (e) {
    console.error("Paystack restore failed", e);
    return json({ ok: false, error: "upstream" }, 502);
  }
}
