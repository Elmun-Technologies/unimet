/**
 * POST /api/lead — lidni qabul qiladi va yuboradi:
 *   1) Telegram (bot → guruh/chat)           TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
 *   2) Bitrix24 CRM (ixtiyoriy)               BITRIX24_WEBHOOK_URL
 *   3) Meta Conversions API (ixtiyoriy)       META_PIXEL_ID, META_ACCESS_TOKEN, META_TEST_EVENT_CODE
 *   4) Ixtiyoriy umumiy webhook (Sheets/Make) LEAD_WEBHOOK_URL
 * Kamida bitta kanal (Telegram, Bitrix24 yoki webhook) sozlangan bo'lishi kerak.
 */
const crypto = require("crypto");

const VALID_CODES = new Set(["20","33","50","55","61","62","65","66","67","69","70","71","72","73","74","75","76","77","78","79","88","90","91","93","94","95","97","98","99"]);
const LABELS = {
  object: { warehouse: "Склад / ангар", factory: "Производственный цех", agro: "Агро-объект", commercial: "Коммерческое здание", infra: "Инженерное сооружение", other: "Другое" },
  area: { lt500: "до 500 м²", "500-1000": "500–1 000 м²", "1000-3000": "1 000–3 000 м²", "3000-10000": "3 000–10 000 м²", gt10000: "более 10 000 м²", unknown: "не знает" },
  docs: { kmd: "Есть КМ/КМД", sketch: "Эскиз / АР", idea: "Только идея" },
  timeline: { asap: "В течение месяца", "1-3m": "1–3 месяца", "3-6m": "3–6 месяцев", research: "Изучает цены" },
  contact_via: { call: "Звонок", telegram: "Telegram", whatsapp: "WhatsApp" }
};

// oddiy in-memory rate limit (bitta instans ichida)
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 5;
}

const clean = (v, max = 200) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
const escHtml = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

function scoreLead(l) {
  let s = 0;
  s += { asap: 3, "1-3m": 2, "3-6m": 1, research: 0 }[l.timeline] || 0;
  s += { kmd: 3, sketch: 2, idea: 1 }[l.docs] || 0;
  s += { gt10000: 3, "3000-10000": 3, "1000-3000": 2, "500-1000": 1, lt500: 0, unknown: 0 }[l.area] || 0;
  if (l.company) s += 1;
  const tier = s >= 7 ? "🔥 Горячий" : s >= 4 ? "🟡 Тёплый" : "⚪️ Холодный";
  return { score: s, tier };
}

function formatPhone(p) {
  const d = p.replace(/\D/g, "").slice(3);
  return `+998 (${d.slice(0, 2)}) ${d.slice(2, 5)}-${d.slice(5, 7)}-${d.slice(7, 9)}`;
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body || "{}");
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (raw.length > 20000) throw new Error("too_large");
  return JSON.parse(raw || "{}");
}

async function postJSON(url, data, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data), signal: ctrl.signal });
    const text = await r.text();
    if (!r.ok) throw new Error(`${r.status} ${text.slice(0, 200)}`);
    return text;
  } finally { clearTimeout(t); }
}

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(obj));
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { ok: false, error: "method_not_allowed" });

  const env = process.env;
  const ip = clean((req.headers["x-forwarded-for"] || "").split(",")[0] || (req.socket && req.socket.remoteAddress) || "", 64);
  const ua = clean(req.headers["user-agent"] || "", 400);

  let body;
  try { body = await readBody(req); } catch (e) { return send(res, 400, { ok: false, error: "bad_json" }); }

  // honeypot → jim-jit "ok"
  if (clean(body.company_website)) return send(res, 200, { ok: true, id: "UM-0" });

  const digits = String(body.phone || "").replace(/\D/g, "");
  const local = digits.startsWith("998") ? digits.slice(3) : digits;
  if (local.length !== 9 || !VALID_CODES.has(local.slice(0, 2)) || /^(\d)\1{6}$/.test(local.slice(2))) {
    return send(res, 422, { ok: false, error: "invalid_phone" });
  }
  const name = clean(body.name, 60);
  if (name.replace(/[^\p{L}]/gu, "").length < 2) return send(res, 422, { ok: false, error: "invalid_name" });
  if (body.consent !== true) return send(res, 422, { ok: false, error: "no_consent" });
  if (Number(body.fill_seconds) < 3) return send(res, 422, { ok: false, error: "too_fast" });
  if (rateLimited(ip || "unknown")) return send(res, 429, { ok: false, error: "rate_limited" });

  const pick = (key) => (LABELS[key][body[key]] ? body[key] : "");
  const lead = {
    id: "UM-" + Date.now().toString(36).toUpperCase().slice(-6),
    name,
    phone: "+998" + local,
    company: clean(body.company, 80),
    contact_via: pick("contact_via") || "call",
    object: pick("object"),
    area: pick("area"),
    docs: pick("docs"),
    timeline: pick("timeline"),
    lang: body.lang === "uz" ? "uz" : "ru",
    page: clean(body.page, 300),
    referrer: clean(body.referrer, 300),
    attribution: Object.fromEntries(Object.entries(body.attribution || {}).slice(0, 10).map(([k, v]) => [clean(k, 30), clean(v, 200)])),
    fill_seconds: Math.round(Number(body.fill_seconds) || 0),
    event_id: clean(body.event_id, 80),
    ip, ua,
    created_at: new Date().toISOString()
  };
  const { score, tier } = scoreLead(lead);
  lead.score = score;
  lead.tier = tier;

  const L = (k) => LABELS[k][lead[k]] || "—";
  const a = lead.attribution;
  const lines = [
    `<b>${tier} · Новая заявка ${lead.id}</b>`,
    ``,
    `👤 <b>${escHtml(lead.name)}</b>${lead.company ? " · " + escHtml(lead.company) : ""}`,
    `📞 <a href="tel:${lead.phone}">${formatPhone(lead.phone)}</a> · связь: ${L("contact_via")}`,
    ``,
    `🏗 Объект: ${L("object")}`,
    `📐 Площадь: ${L("area")}`,
    `📄 Документы: ${L("docs")}`,
    `🗓 Старт: ${L("timeline")}`,
    ``,
    `🌐 Язык: ${lead.lang.toUpperCase()} · заполнял ${lead.fill_seconds} c · score ${score}/10`,
    a.utm_source || a.utm_campaign ? `📊 ${escHtml([a.utm_source, a.utm_medium, a.utm_campaign, a.utm_content].filter(Boolean).join(" / "))}` : `📊 без UTM`,
    lead.referrer ? `↩️ ${escHtml(lead.referrer)}` : ""
  ].filter((x) => x !== "").join("\n");

  const jobs = [];
  const delivered = [];

  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    for (const chatId of env.TELEGRAM_CHAT_ID.split(",").map((s) => s.trim()).filter(Boolean)) {
      jobs.push(postJSON(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        chat_id: chatId, text: lines, parse_mode: "HTML", disable_web_page_preview: true
      }).then(() => delivered.push("telegram")));
    }
  }

  if (env.BITRIX24_WEBHOOK_URL) {
    const base = env.BITRIX24_WEBHOOK_URL.replace(/\/+$/, "");
    jobs.push(postJSON(`${base}/crm.lead.add.json`, {
      fields: {
        TITLE: `Сайт: ${L("object")} · ${L("area")} (${lead.id})`,
        NAME: lead.name,
        COMPANY_TITLE: lead.company,
        PHONE: [{ VALUE: lead.phone, VALUE_TYPE: "WORK" }],
        SOURCE_ID: "WEB",
        SOURCE_DESCRIPTION: `Лендинг · ${tier} · score ${score}`,
        COMMENTS: lines.replace(/<[^>]+>/g, ""),
        UTM_SOURCE: a.utm_source || "", UTM_MEDIUM: a.utm_medium || "", UTM_CAMPAIGN: a.utm_campaign || "",
        UTM_CONTENT: a.utm_content || "", UTM_TERM: a.utm_term || ""
      },
      params: { REGISTER_SONET_EVENT: "Y" }
    }).then(() => delivered.push("bitrix24")));
  }

  if (env.LEAD_WEBHOOK_URL) {
    jobs.push(postJSON(env.LEAD_WEBHOOK_URL, lead).then(() => delivered.push("webhook")));
  }

  if (!jobs.length) {
    console.error("[lead] no delivery channel configured", lead);
    return send(res, 500, { ok: false, error: "not_configured" });
  }

  const results = await Promise.allSettled(jobs);
  results.filter((r) => r.status === "rejected").forEach((r) => console.error("[lead] delivery failed:", r.reason && r.reason.message));
  if (!delivered.length) {
    console.error("[lead] all channels failed", lead);
    return send(res, 502, { ok: false, error: "delivery_failed" });
  }

  // Meta Conversions API — faqat lid haqiqatan yetkazilgandan keyin
  if (env.META_PIXEL_ID && env.META_ACCESS_TOKEN) {
    const userData = { ph: [sha256(lead.phone.replace(/\D/g, ""))], country: [sha256("uz")], client_ip_address: ip || undefined, client_user_agent: ua || undefined };
    const fn = lead.name.toLowerCase().split(/\s+/)[0];
    if (fn) userData.fn = [sha256(fn)];
    if (clean(body.fbp)) userData.fbp = clean(body.fbp);
    if (clean(body.fbc)) userData.fbc = clean(body.fbc);
    const payload = {
      data: [{
        event_name: "Lead",
        event_time: Math.floor(Date.now() / 1000),
        event_id: lead.event_id || lead.id,
        action_source: "website",
        event_source_url: lead.page,
        user_data: userData,
        custom_data: { lead_score: score, object: lead.object, area: lead.area, timeline: lead.timeline }
      }]
    };
    if (env.META_TEST_EVENT_CODE) payload.test_event_code = env.META_TEST_EVENT_CODE;
    try {
      await postJSON(`https://graph.facebook.com/v21.0/${env.META_PIXEL_ID}/events?access_token=${encodeURIComponent(env.META_ACCESS_TOKEN)}`, payload, 5000);
    } catch (e) { console.error("[lead] CAPI failed:", e.message); }
  }

  return send(res, 200, { ok: true, id: lead.id, score });
};
