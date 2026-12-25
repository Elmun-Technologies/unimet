/* =====================================================================
 *  1-QADAM: BotFather bergan tokenni pastdagi qo'shtirnoq ichiga qo'ying.
 *  2-QADAM: Yuqoridagi ro'yxatdan  setup  funksiyasini tanlab, "Выполнить" bosing.
 *  Qolganini (guruh ID, Google jadval, test lid) skript o'zi qiladi.
 * ===================================================================== */
var BOT_TOKEN = "";
// Guruh mavzularga (topic) bo'lingan bo'lsa — lidlar tushadigan mavzu nomi:
var TOPIC_NAME = "Unimet Lead";

/**
 * UNIMET — lidlarni qabul qiluvchi Google Apps Script (GitHub Pages uchun backend).
 *
 * Nima qiladi:
 *   1) Lidni tekshiradi (telefon, ism, rozilik, bot-filtr)
 *   2) Telegram guruhga yuboradi (asosiy kanal)
 *   3) Google Sheets jadvaliga zaxira nusxa yozadi (agar skript jadvalga bog'langan bo'lsa yoki SHEET_ID berilgan bo'lsa)
 *   4) UNIMET CRM (ops.umet.uz → «Входящие») ga nusxa yuboradi, agar CRM_TOKEN berilgan bo'lsa
 *   5) Ixtiyoriy: Bitrix24 CRM ga lid yaratadi, Meta Conversions API ga "Lead" yuboradi
 *
 * O'rnatish — README.md, "Lidlarni qabul qilish" bo'limiga qarang.
 * Maxfiy qiymatlar (Project Settings → Script properties):
 *   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID           — majburiy (Telegram uchun)
 *   TELEGRAM_THREAD_ID                             — ixtiyoriy (guruh mavzusi / topic ID; setup o'zi topadi)
 *   SHEET_ID                                       — ixtiyoriy (skript jadvalga bog'lanmagan bo'lsa)
 *   CRM_TOKEN                                      — UNIMET CRM kaliti (faqat lid yaratadi; kodga YOZILMAYDI)
 *   BITRIX24_WEBHOOK_URL                           — ixtiyoriy
 *   META_PIXEL_ID, META_ACCESS_TOKEN, META_TEST_EVENT_CODE — ixtiyoriy
 */

var SHEET_NAME = "Leads";
var CRM_URL = "https://ops.umet.uz/api/v1/leads";
var VALID_CODES = ["20","33","50","55","61","62","65","66","67","69","70","71","72","73","74","75","76","77","78","79","88","90","91","93","94","95","97","98","99"];
var COUNTRY_CODES = { uz: "998", tj: "992" };
var COUNTRY_NAMES = { uz: "Узбекистан", tj: "🇹🇯 Таджикистан" };
var LABELS = {
  object: { warehouse: "Склад / ангар", factory: "Производственный цех", agro: "Агро-объект", commercial: "Коммерческое здание", infra: "Инженерное сооружение", other: "Другое" },
  area: { lt500: "до 500 м²", "500-1000": "500–1 000 м²", "1000-3000": "1 000–3 000 м²", "3000-10000": "3 000–10 000 м²", gt10000: "более 10 000 м²", unknown: "не знает" },
  docs: { kmd: "Есть КМ/КМД", sketch: "Эскиз / АР", idea: "Только идея" },
  timeline: { asap: "В течение месяца", "1-3m": "1–3 месяца", "3-6m": "3–6 месяцев", research: "Изучает цены" },
  contact_via: { call: "Звонок", telegram: "Telegram", whatsapp: "WhatsApp" }
};
var HEADERS = ["Дата", "ID", "Оценка", "Score", "Имя", "Телефон", "Компания", "Связь", "Объект", "Площадь", "Документы", "Старт",
  "Язык", "Заполнял, c", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "Страница", "Referrer", "Telegram", "Bitrix24"];

function doGet() {
  var p = PropertiesService.getScriptProperties();
  return json_({ ok: true, service: "unimet-leads", version: 5, setup: {
    token: !!(p.getProperty("TELEGRAM_BOT_TOKEN") || BOT_TOKEN), chat: !!p.getProperty("TELEGRAM_CHAT_ID"),
    topic: !!p.getProperty("TELEGRAM_THREAD_ID"), sheet: !!p.getProperty("SHEET_ID"),
    crm: !!p.getProperty("CRM_TOKEN") } });
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    return json_(handleLead_(body));
  } catch (err) {
    console.error("doPost error: " + (err && err.stack || err));
    return json_({ ok: false, error: "server_error" });
  }
}

function handleLead_(body, opts) {
  opts = opts || {};
  var props = PropertiesService.getScriptProperties();

  // honeypot → jim-jit "ok"
  if (clean_(body.company_website)) return { ok: true, id: "UM-0" };

  // Davlat: "uz" (+998, asosiy) yoki "tj" (+992, Tojikiston reklamasi)
  var digits = String(body.phone || "").replace(/\D/g, "");
  var country = (body.country === "tj" || (digits.length === 12 && digits.indexOf("992") === 0)) ? "tj" : "uz";
  var cc = COUNTRY_CODES[country];
  var local = (digits.length === 12 && digits.indexOf(cc) === 0) ? digits.slice(3) : digits;
  if (local.length !== 9 || (country === "uz" && VALID_CODES.indexOf(local.slice(0, 2)) === -1) || /^(\d)\1{6}$/.test(local.slice(2)) || local.slice(2) === "1234567") {
    return { ok: false, error: "invalid_phone" };
  }
  var name = clean_(body.name, 60);
  if (name.replace(/[^A-Za-zА-Яа-яЁёЎўҚқҒғҲҳʻʼ'`]/g, "").length < 2) return { ok: false, error: "invalid_name" };
  if (body.consent !== true) return { ok: false, error: "no_consent" };
  if (Number(body.fill_seconds) < 3) return { ok: false, error: "too_fast" };

  // bitta raqamdan 10 daqiqada 3 tadan ko'p ariza bo'lmasin
  var cache = CacheService.getScriptCache();
  var rlKey = "rl_" + cc + local;
  var count = Number(cache.get(rlKey) || 0);
  if (count >= 3 && !opts.test) return { ok: false, error: "rate_limited" };
  if (!opts.test) cache.put(rlKey, String(count + 1), 600);

  var pick = function (key) { return LABELS[key][body[key]] ? body[key] : ""; };
  var attr = body.attribution || {};
  var a = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"].forEach(function (k) { a[k] = clean_(attr[k], 200); });

  var lead = {
    id: "UM-" + Date.now().toString(36).toUpperCase().slice(-6),
    name: name,
    phone: "+" + cc + local,
    country: country,
    company: clean_(body.company, 80),
    contact_via: pick("contact_via") || "call",
    object: pick("object"),
    area: pick("area"),
    docs: pick("docs"),
    timeline: pick("timeline"),
    lang: body.lang === "uz" ? "uz" : "ru",
    page: clean_(body.page, 300),
    referrer: clean_(body.referrer, 300),
    fill_seconds: Math.round(Number(body.fill_seconds) || 0),
    event_id: clean_(body.event_id, 80),
    ua: clean_(body.ua, 400),
    fbp: clean_(body.fbp, 200),
    fbc: clean_(body.fbc, 300),
    attribution: a
  };
  var sc = score_(lead);
  lead.score = sc.score;
  lead.tier = sc.tier;

  var L = function (k) { return LABELS[k][lead[k]] || "—"; };
  var text = [
    "<b>" + lead.tier + " · Новая заявка " + lead.id + "</b>",
    "",
    "👤 <b>" + esc_(lead.name) + "</b>" + (lead.company ? " · " + esc_(lead.company) : ""),
    "📞 " + formatPhone_(lead.phone) + " · связь: " + L("contact_via"),
    "",
    "🏗 Объект: " + L("object"),
    "📐 Площадь: " + L("area"),
    "📄 Документы: " + L("docs"),
    "🗓 Старт: " + L("timeline"),
    "",
    (lead.country === "tj" ? "🌍 Страна: " + COUNTRY_NAMES.tj + "\n" : "") +
    "🌐 Язык: " + lead.lang.toUpperCase() + " · заполнял " + lead.fill_seconds + " c · score " + lead.score + "/10",
    (a.utm_source || a.utm_campaign) ? "📊 " + esc_([a.utm_source, a.utm_medium, a.utm_campaign, a.utm_content].filter(String).join(" / ")) : "📊 без UTM"
  ].join("\n");

  // 1) Telegram
  var tgStatus = "—";
  var token = props.getProperty("TELEGRAM_BOT_TOKEN") || BOT_TOKEN;
  var chats = String(props.getProperty("TELEGRAM_CHAT_ID") || "").split(",").map(function (s) { return s.trim(); }).filter(String);
  if (token && chats.length) {
    var okCount = 0;
    var thread = Number(props.getProperty("TELEGRAM_THREAD_ID")) || 0;
    chats.forEach(function (chatId) {
      var msg = { chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true };
      if (thread) msg.message_thread_id = thread;
      var r = post_("https://api.telegram.org/bot" + token + "/sendMessage", msg);
      if (!r.ok && thread) { // mavzu topilmasa — lid yo'qolmasin, umumiy chatga yuboramiz
        console.error("Telegram topic failed: " + r.code + " " + r.body);
        delete msg.message_thread_id;
        r = post_("https://api.telegram.org/bot" + token + "/sendMessage", msg);
      }
      if (r.ok) okCount++; else console.error("Telegram failed: " + r.code + " " + r.body);
    });
    tgStatus = okCount ? "ok" : "error";
  } else {
    tgStatus = "not_configured";
  }

  // 2) Bitrix24
  var bxStatus = "—";
  var bx = props.getProperty("BITRIX24_WEBHOOK_URL");
  if (bx) {
    var rb = post_(bx.replace(/\/+$/, "") + "/crm.lead.add.json", {
      fields: {
        TITLE: "Сайт: " + L("object") + " · " + L("area") + " (" + lead.id + ")",
        NAME: lead.name,
        COMPANY_TITLE: lead.company,
        PHONE: [{ VALUE: lead.phone, VALUE_TYPE: "WORK" }],
        SOURCE_ID: "WEB",
        SOURCE_DESCRIPTION: "Лендинг · " + lead.tier + " · score " + lead.score,
        COMMENTS: text.replace(/<[^>]+>/g, ""),
        UTM_SOURCE: a.utm_source, UTM_MEDIUM: a.utm_medium, UTM_CAMPAIGN: a.utm_campaign, UTM_CONTENT: a.utm_content, UTM_TERM: a.utm_term
      },
      params: { REGISTER_SONET_EVENT: "Y" }
    });
    bxStatus = rb.ok ? "ok" : "error";
    if (!rb.ok) console.error("Bitrix24 failed: " + rb.code + " " + rb.body);
  }

  // 3) Google Sheets (har doim — zaxira nusxa)
  var sheetOk = false;
  try {
    appendRow_([
      new Date(), lead.id, lead.tier, lead.score, lead.name, lead.phone, lead.company, L("contact_via"),
      L("object"), L("area"), L("docs"), L("timeline"), lead.lang, lead.fill_seconds,
      a.utm_source, a.utm_medium, a.utm_campaign, a.utm_content, a.utm_term, a.fbclid,
      lead.page, lead.referrer, tgStatus, bxStatus
    ]);
    sheetOk = true;
  } catch (err) {
    console.error("Sheet append failed: " + err);
  }

  // 4) UNIMET CRM. Xato faqat logga yoziladi: Telegram, jadval va sayt CRM'ga bog'liq emas
  var crmStatus = opts.test ? "—" : notifyCrm_(lead);

  if (!sheetOk && tgStatus !== "ok" && bxStatus !== "ok" && crmStatus !== "ok") {
    return { ok: false, error: "delivery_failed", telegram: tgStatus, sheet: sheetOk };
  }

  // 5) Meta Conversions API
  var pixel = props.getProperty("META_PIXEL_ID");
  var capiToken = props.getProperty("META_ACCESS_TOKEN");
  if (pixel && capiToken) {
    var userData = { ph: [sha256_(lead.phone.replace(/\D/g, ""))], country: [sha256_(lead.country)] };
    var fn = lead.name.toLowerCase().split(/\s+/)[0];
    if (fn) userData.fn = [sha256_(fn)];
    if (lead.ua) userData.client_user_agent = lead.ua;
    if (lead.fbp) userData.fbp = lead.fbp;
    if (lead.fbc) userData.fbc = lead.fbc;
    var payload = {
      data: [{
        event_name: "Lead",
        event_time: Math.floor(Date.now() / 1000),
        event_id: lead.event_id || lead.id,
        action_source: "website",
        event_source_url: lead.page,
        user_data: userData,
        custom_data: { lead_score: lead.score, object: lead.object, area: lead.area, timeline: lead.timeline }
      }]
    };
    var testCode = props.getProperty("META_TEST_EVENT_CODE");
    if (testCode) payload.test_event_code = testCode;
    var rm = post_("https://graph.facebook.com/v21.0/" + pixel + "/events?access_token=" + encodeURIComponent(capiToken), payload);
    if (!rm.ok) console.error("Meta CAPI failed: " + rm.code + " " + rm.body);
  }

  return { ok: true, id: lead.id, score: lead.score };
}

/* ---------- UNIMET CRM ---------- */

/**
 * Lid nusxasini UNIMET CRM ga yuboradi: ops.umet.uz → CRM → «Входящие».
 * Javoblar rus tilidagi yorliqlari bilan ketadi — CRM kviz kodlarini bilmaydi.
 * Qaytaradi: "ok" | "error" | "not_configured".
 */
function notifyCrm_(lead) {
  var token = PropertiesService.getScriptProperties().getProperty("CRM_TOKEN");
  if (!token) return "not_configured";
  var answers = [];
  var add = function (k, v) { if (v) answers.push({ k: k, v: String(v) }); };
  add("Объект", LABELS.object[lead.object]);
  add("Площадь", LABELS.area[lead.area]);
  add("Документы", LABELS.docs[lead.docs]);
  add("Старт", LABELS.timeline[lead.timeline]);
  add("Компания", lead.company);
  add("Связь", LABELS.contact_via[lead.contact_via]);
  if (lead.country === "tj") add("Страна", "Таджикистан");
  add("Язык", lead.lang === "uz" ? "узбекский" : "русский");
  add("Номер на сайте", lead.id);
  var utm = {};
  Object.keys(lead.attribution).forEach(function (k) { if (lead.attribution[k]) utm[k] = lead.attribution[k]; });
  var r = post_(CRM_URL, {
    // event_id qayta yuborishda o'zgarmaydi — CRM takroriy lid yaratmaydi
    external_id: lead.event_id || lead.id,
    name: lead.name,
    phone: lead.phone,
    temperature: lead.score >= 7 ? "hot" : lead.score >= 4 ? "warm" : "cold",
    answers: answers,
    utm: utm,
    page: lead.page
  }, { Authorization: "Bearer " + token });
  if (!r.ok) console.error("CRM failed: " + r.code + " " + r.body);
  return r.ok ? "ok" : "error";
}

/**
 * CRM ulanishini tekshirish: "Run" bosing, logda «CRM: ok» chiqishi kerak.
 * Telegram va jadvalga hech narsa yozilmaydi, faqat CRM ga test lid tushadi.
 */
function testCrm() {
  console.log("CRM: " + notifyCrm_({
    id: "CRMTEST", event_id: "crmtest-" + Date.now(), name: "ТЕСТ (не звонить)", phone: "+998901472583", country: "uz",
    company: "", contact_via: "call", object: "warehouse", area: "1000-3000", docs: "kmd", timeline: "asap",
    lang: "ru", page: "test", score: 0, attribution: { utm_source: "test" }
  }));
}

/* ---------- yordamchi funksiyalar ---------- */

function appendRow_(row) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getSpreadsheet_();
    if (!ss) throw new Error("no spreadsheet (script is not bound to a Sheet and SHEET_ID is empty)");
    var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) {
      sh.appendRow(HEADERS);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    }
    // formula-injection himoyasi
    sh.appendRow(row.map(function (v) { return typeof v === "string" && /^[=+\-@]/.test(v) ? "'" + v : v; }));
  } finally {
    lock.releaseLock();
  }
}

function getSpreadsheet_() {
  var id = PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  if (id) return SpreadsheetApp.openById(id);
  try { return SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { return null; }
}

function post_(url, data, headers) {
  try {
    var r = UrlFetchApp.fetch(url, { method: "post", contentType: "application/json", payload: JSON.stringify(data), headers: headers || {}, muteHttpExceptions: true });
    var code = r.getResponseCode();
    return { ok: code >= 200 && code < 300, code: code, body: String(r.getContentText()).slice(0, 300) };
  } catch (err) {
    return { ok: false, code: 0, body: String(err) };
  }
}

function score_(l) {
  var s = 0;
  s += ({ asap: 3, "1-3m": 2, "3-6m": 1, research: 0 })[l.timeline] || 0;
  s += ({ kmd: 3, sketch: 2, idea: 1 })[l.docs] || 0;
  s += ({ gt10000: 3, "3000-10000": 3, "1000-3000": 2, "500-1000": 1 })[l.area] || 0;
  if (l.company) s += 1;
  return { score: s, tier: s >= 7 ? "🔥 Горячий" : s >= 4 ? "🟡 Тёплый" : "⚪️ Холодный" };
}

function sha256_(s) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { var h = (b & 0xff).toString(16); return h.length === 1 ? "0" + h : h; }).join("");
}

function formatPhone_(p) {
  var all = p.replace(/\D/g, "");
  var d = all.slice(3);
  return "+" + all.slice(0, 3) + " (" + d.slice(0, 2) + ") " + d.slice(2, 5) + "-" + d.slice(5, 7) + "-" + d.slice(7, 9);
}

function clean_(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max || 200);
}

function esc_(s) {
  return String(s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Tekshiruv: Apps Script muharririda shu funksiyani tanlab "Run" bosing.
 * Jadvalga test qatori yoziladi va Telegram guruhga test xabar keladi.
 */
function testLead() {
  var res = handleLead_({
    name: "Тест", phone: "+998901472583", consent: true, fill_seconds: 20,
    object: "warehouse", area: "1000-3000", docs: "kmd", timeline: "asap", contact_via: "call",
    lang: "ru", page: "test", attribution: { utm_source: "test" }
  }, { test: true });
  console.log(JSON.stringify(res));
}

/** Tojikiston (+992) raqami bilan test lid. */
function testLeadTj() {
  var res = handleLead_({
    name: "Тест TJ", phone: "+992931472583", country: "tj", consent: true, fill_seconds: 20,
    object: "warehouse", area: "1000-3000", docs: "kmd", timeline: "asap", contact_via: "call",
    lang: "ru", page: "test", attribution: { utm_source: "test" }
  }, { test: true });
  console.log(JSON.stringify(res));
}

/**
 * Guruh ID sini topish: botni guruhga qo'shing, guruhda istalgan xabar yozing,
 * so'ng shu funksiyani tanlab "Run" bosing. Pastdagi "Execution log" da guruh nomi va ID si chiqadi.
 * (Avval Script properties ga TELEGRAM_BOT_TOKEN ni kiritgan bo'lishingiz kerak.)
 */
function getChatId() {
  var token = PropertiesService.getScriptProperties().getProperty("TELEGRAM_BOT_TOKEN");
  if (!token) { console.log("Avval Script properties ga TELEGRAM_BOT_TOKEN qo'shing"); return; }
  var r = UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/getUpdates", { muteHttpExceptions: true });
  var data = JSON.parse(r.getContentText() || "{}");
  if (!data.ok) { console.log("Telegram xatosi: " + r.getContentText()); return; }
  var seen = {};
  (data.result || []).forEach(function (u) {
    var m = u.message || u.channel_post || u.my_chat_member || {};
    var c = m.chat;
    if (c && !seen[c.id]) { seen[c.id] = 1; console.log((c.title || c.username || c.first_name) + "  →  TELEGRAM_CHAT_ID = " + c.id + "  (" + c.type + ")"); }
  });
  if (!Object.keys(seen).length) console.log("Hech narsa topilmadi. Botni guruhga qo'shib, guruhda biror xabar yozing va qayta Run bosing.");
}

/**
 * BIR TUGMALI SOZLASH. Botni guruhga qo'shgandan keyin shu funksiyani ishga tushiring.
 *  - tokenni saqlaydi
 *  - bot qo'shilgan guruhni topib, TELEGRAM_CHAT_ID ni saqlaydi
 *  - "UNIMET — лиды с сайта" Google jadvalini ochadi (bo'lmasa) va SHEET_ID ni saqlaydi
 *  - guruhga va jadvalga test lid yuboradi
 */
function setup() {
  var props = PropertiesService.getScriptProperties();
  var token = String(BOT_TOKEN || props.getProperty("TELEGRAM_BOT_TOKEN") || "").trim();
  if (!/^\d+:[\w-]{30,}$/.test(token)) {
    console.log("❌ Token topilmadi yoki noto'g'ri. Kod boshidagi  var BOT_TOKEN = \"\";  qatoriga BotFather bergan tokenni qo'ying, saqlang (Ctrl+S) va qayta ishga tushiring.");
    return;
  }
  var me = JSON.parse(UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/getMe", { muteHttpExceptions: true }).getContentText() || "{}");
  if (!me.ok) { console.log("❌ Telegram tokenni qabul qilmadi. Tokenni BotFather'dan qayta nusxalang."); return; }
  props.setProperty("TELEGRAM_BOT_TOKEN", token);
  console.log("✅ Bot: @" + me.result.username);

  // Guruhni topish (bot qo'shilgan / guruhda yozilgan xabarlar bo'yicha)
  var up = JSON.parse(UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/getUpdates", { muteHttpExceptions: true }).getContentText() || "{}");
  var groups = {}, order = [], topics = {};
  (up.result || []).forEach(function (u) {
    var m = u.message || u.my_chat_member || u.channel_post || {};
    var tc = m.forum_topic_created || (m.reply_to_message && m.reply_to_message.forum_topic_created);
    if (tc && m.message_thread_id) topics[tc.name] = { id: m.message_thread_id, chat: String(m.chat.id) };
    var c = m.chat;
    if (!c || (c.type !== "group" && c.type !== "supergroup")) return;
    var id = String(m.migrate_to_chat_id || c.id);
    if (!groups[id]) order.push(id);
    groups[id] = c.title || id;
    if (u.my_chat_member && /left|kicked/.test(u.my_chat_member.new_chat_member.status)) { delete groups[id]; }
  });
  order = order.filter(function (id) { return groups[id]; });
  var chatId = order.length ? order[order.length - 1] : props.getProperty("TELEGRAM_CHAT_ID");
  if (!chatId) {
    console.log("❌ Guruh topilmadi. @" + me.result.username + " ni lidlar guruhiga qo'shing, guruhga biror xabar yozing va setup ni qayta ishga tushiring.");
    return;
  }
  // Mavzu (topic) bo'yicha guruhni aniqlash
  var want = String(TOPIC_NAME || "").trim().toLowerCase();
  var topicName = Object.keys(topics).filter(function (n) { return want && n.trim().toLowerCase() === want; })[0];
  if (topicName) chatId = topics[topicName].chat;
  props.setProperty("TELEGRAM_CHAT_ID", chatId);
  console.log("✅ Guruh: " + (groups[chatId] || chatId) + "  (ID " + chatId + ")");
  if (topicName) {
    props.setProperty("TELEGRAM_THREAD_ID", String(topics[topicName].id));
    console.log("✅ Mavzu: «" + topicName + "»  (ID " + topics[topicName].id + ")");
  } else if (want && props.getProperty("TELEGRAM_THREAD_ID")) {
    console.log("ℹ️ Mavzu avval saqlangan: ID " + props.getProperty("TELEGRAM_THREAD_ID"));
  } else if (want) {
    console.log("⚠️ «" + TOPIC_NAME + "» mavzusi topilmadi" + (Object.keys(topics).length ? " (topilganlar: " + Object.keys(topics).join(", ") + ")" : "") +
      ". O'sha mavzuga  /start@" + me.result.username + "  deb yozing va setup ni qayta ishga tushiring. Hozircha lidlar General'ga tushadi.");
  }
  if (order.length > 1) console.log("ℹ️ Bir nechta guruh topildi, oxirgisi tanlandi: " + order.map(function (id) { return groups[id] + " = " + id; }).join(", "));

  // Google jadval
  var ss = null;
  try { ss = getSpreadsheet_(); } catch (e) { ss = null; }
  if (!ss) {
    ss = SpreadsheetApp.create("UNIMET — лиды с сайта");
    props.setProperty("SHEET_ID", ss.getId());
  }
  console.log("✅ Jadval: " + ss.getUrl());

  // Test
  testLead();
  console.log("🎉 Tayyor! Telegram guruhga test lid kelganini tekshiring. Endi: Начать развертывание → Новое развертывание → Веб-приложение → Доступ: Все.");
}
