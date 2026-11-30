// Restores Golden Kibanda on a new phone: looks for a successful Golden Kibanda payment made with this email.
import { PRICES_KES, json, sameSite, paystack, meta } from "./_paystack.js";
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
    if (!c.ok || !cb.data || !cb.data.id) return json({ ok: false });
    const r = await paystack(env, "/transaction?customer=" + cb.data.id + "&status=success&perPage=100");
    const body = await r.json().catch(() => ({}));
    const found = Array.isArray(body.data) && body.data.some(t => t.status === "success" && t.currency === "KES"
      && Number(t.amount) >= PRICES_KES.kibanda_gold * 100 && meta(t).product === "kibanda_gold");
    return json({ ok: !!found });
  } catch (e) {
    console.error("Paystack restore failed", e);
    return json({ ok: false, error: "upstream" }, 502);
  }
}
