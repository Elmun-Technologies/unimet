(function () {
  "use strict";

  var CFG = window.UNIMET_CONFIG || {};
  var UZ = window.I18N_UZ || {};
  var MSG = window.I18N_MSG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var pageLoadedAt = Date.now();
  var lang = "ru";

  window.dataLayer = window.dataLayer || [];
  function track(event, data) {
    var payload = Object.assign({ event: event }, data || {});
    window.dataLayer.push(payload);
  }
  // Kviz voronkasi Meta Pixel'da ko'rinsin: qaysi qadamda odam chiqib ketayotgani
  // va Lead kam bo'lganda "QuizStart" bo'yicha custom conversion bilan optimizatsiya qilish uchun.
  var fbOnce = {};
  function fbCustom(name, data, once) {
    if (once) { if (fbOnce[name]) return; fbOnce[name] = true; }
    if (window.fbq) window.fbq("trackCustom", name, data || {});
  }

  /* ---------------- Analytics loaders ---------------- */
  function loadMetaPixel(id) {
    if (!id) return;
    // fbq navbati darhol ishlaydi (PageView/Lead yo'qolmaydi). Skript async — renderni
    // bloklamaydi. "load"ni kutmaymiz: sekin mobil internetda odam sahifa to'liq yuklanmasdan
    // chiqib ketsa, PageView/LandingPageView umuman yozilmay qolardi.
    var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!window._fbq) window._fbq = n;
    n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
    window.fbq("init", id);
    window.fbq("track", "PageView");
    var t = document.createElement("script");
    t.async = true;
    t.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(t);
  }
  function loadGA4(id) {
    if (!id) return;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", id);
  }
  loadMetaPixel(CFG.metaPixelId);
  loadGA4(CFG.ga4Id);

  /* ---------------- UTM / click ids ---------------- */
  var ATTR_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"];
  function readAttribution() {
    var params = new URLSearchParams(location.search);
    var current = {};
    ATTR_KEYS.forEach(function (k) { if (params.get(k)) current[k] = params.get(k).slice(0, 200); });
    try {
      if (Object.keys(current).length) {
        sessionStorage.setItem("um_attr", JSON.stringify(current));
        if (!localStorage.getItem("um_first")) localStorage.setItem("um_first", JSON.stringify(current));
      }
      var stored = JSON.parse(sessionStorage.getItem("um_attr") || "{}");
      return Object.assign({}, stored, current);
    } catch (e) { return current; }
  }
  var attribution = readAttribution();

  function getCookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : "";
  }
  function getFbc() {
    var c = getCookie("_fbc");
    if (c) return c;
    if (attribution.fbclid) return "fb.1." + pageLoadedAt + "." + attribution.fbclid;
    return "";
  }

  /* ---------------- Config → DOM ---------------- */
  function applyConfig() {
    var tel = "tel:" + (CFG.phone || "+998781136747");
    $$(".js-phone, .js-phone-btn").forEach(function (a) { a.setAttribute("href", tel); });
    if (CFG.phoneDisplay) {
      $$(".js-phone, .js-phone-text").forEach(function (el) { el.textContent = CFG.phoneDisplay; });
    }
    var tg = (CFG.telegram || "").replace(/^@/, "").trim();
    $$(".js-telegram").forEach(function (a) {
      if (tg) {
        a.hidden = false;
        a.setAttribute("href", "https://t.me/" + tg);
        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener");
      } else {
        a.hidden = true;
      }
    });
    var ig = (CFG.instagram || "").replace(/^@/, "").trim();
    $$(".js-instagram").forEach(function (a) {
      if (ig) a.setAttribute("href", "https://instagram.com/" + ig);
      else a.hidden = true;
    });
    $$(".js-year").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  /* ---------------- i18n ---------------- */
  var RU = {};
  var RU_PH = {};
  $$("[data-i18n]").forEach(function (el) {
    var k = el.getAttribute("data-i18n");
    if (!(k in RU)) RU[k] = el.innerHTML;
  });
  var RU_ARIA = {};
  var metaDesc = document.querySelector('meta[name="description"]');
  var RU_META = { title: document.title, description: metaDesc ? metaDesc.getAttribute("content") : "" };
  $$("[data-i18n-ph]").forEach(function (el) { RU_PH[el.getAttribute("data-i18n-ph")] = el.getAttribute("placeholder"); });

  function setLang(next) {
    lang = next === "uz" ? "uz" : "ru";
    var dict = lang === "uz" ? UZ : RU;
    $$("[data-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-i18n");
      var v = dict[k] != null ? dict[k] : RU[k];
      if (v != null) el.innerHTML = v;
    });
    $$("[data-i18n-aria]").forEach(function (el) {
      var k = el.getAttribute("data-i18n-aria");
      if (!(k in RU_ARIA)) RU_ARIA[k] = el.getAttribute("aria-label");
      var v = lang === "uz" ? UZ[k] : RU_ARIA[k];
      if (v) el.setAttribute("aria-label", v);
    });
    $$("[data-i18n-ph]").forEach(function (el) {
      var k = el.getAttribute("data-i18n-ph");
      var v = lang === "uz" ? UZ[k] : RU_PH[k];
      if (v) el.setAttribute("placeholder", v);
    });
    document.documentElement.lang = lang === "uz" ? "uz" : "ru";
    document.title = (lang === "uz" && UZ["meta.title"]) || RU_META.title;
    if (metaDesc) metaDesc.setAttribute("content", (lang === "uz" && UZ["meta.description"]) || RU_META.description);
    $$(".lang__btn").forEach(function (b) { b.classList.toggle("is-active", b.dataset.lang === lang); });
    try { localStorage.setItem("um_lang", lang); } catch (e) {}
    renderCases();
    applyConfig();
    if (currentStep === "confirm") fillConfirm();
  }

  function initialLang() {
    var p = new URLSearchParams(location.search).get("lang");
    if (p === "uz" || p === "ru") return p;
    try { var s = localStorage.getItem("um_lang"); if (s) return s; } catch (e) {}
    return CFG.defaultLang || "ru";
  }

  function t(key) { return (MSG[lang] && MSG[lang][key]) || (MSG.ru && MSG.ru[key]) || key; }

  /* ---------------- Cases ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function L(v) { return v && typeof v === "object" ? (v[lang] || v.ru || "") : (v || ""); }
  function unit(v) { return lang === "uz" ? String(v).replace(/м²/g, "m²").replace(/(\d)\s?т\b|(\d)\s?т$/g, function (m, a, b) { return (a || b) + " t"; }) : v; }
  function renderCases() {
    var root = $(".js-cases");
    if (!root) return;
    var list = window.UNIMET_CASES || [];
    root.innerHTML = list.map(function (c, i) {
      var title = L(c.title);
      var stats = (c.stats || []).map(function (s) {
        return '<li class="case__stat"><b>' + esc(unit(L(s.value))) + "</b><span>" + esc(L(s.label)) + "</span></li>";
      }).join("");
      var media = c.image
        ? '<div class="case__media"><img loading="lazy" decoding="async" src="' + esc(c.image) + '"' +
            (c.image2x ? ' srcset="' + esc(c.image) + " 800w, " + esc(c.image2x) + ' 1600w" sizes="(max-width: 1020px) 100vw, 50vw"' : "") +
            ' alt="' + esc(title) + '" /></div>'
        : '<div class="case__media case__media--type" aria-hidden="true"><span>' + esc(unit(L(c.project) || L(c.client))) + "</span></div>";
      return '<article class="case is-in">' +
        media +
        '<div class="case__body">' +
          '<div class="case__meta"><span class="pill pill--outline-light">' + esc(L(c.client)) + '</span><span class="case__idx">' + String(i + 1).padStart(2, "0") + " / " + String(list.length).padStart(2, "0") + "</span></div>" +
          '<h3 class="case__title">' + esc(title) + "</h3>" +
          '<p class="case__text">' + esc(L(c.text)) + "</p>" +
          '<ul class="case__stats">' + stats + "</ul>" +
        "</div>" +
      "</article>";
    }).join("");
  }

  /* ---------------- Header / reveal / mobile bar ---------------- */
  function initChrome() {
    var header = $("#header");
    var mbar = $("#mbar");
    var calc = $("#calc");
    var calcVisible = false;

    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      header.classList.toggle("is-scrolled", y > 10);
      mbar.classList.toggle("is-visible", y > 480 && !calcVisible);
    }
    window.addEventListener("scroll", onScroll, { passive: true });

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
      $$(".reveal").forEach(function (el) { io.observe(el); });

      new IntersectionObserver(function (entries) {
        calcVisible = entries[0].isIntersecting;
        onScroll();
      }, { threshold: 0, rootMargin: "0px 0px -120px 0px" }).observe(calc);
    } else {
      $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
    }
    onScroll();

    $$(".lang__btn").forEach(function (b) {
      b.addEventListener("click", function () { setLang(b.dataset.lang); track("lang_switch", { lang: b.dataset.lang }); });
    });

    $$(".js-cta").forEach(function (a) {
      a.addEventListener("click", function () { track("cta_click", { cta: a.dataset.cta || "" }); });
    });
    $$('a[href^="tel:"]').forEach(function (a) {
      a.addEventListener("click", function () {
        track("phone_click");
        if (window.fbq) window.fbq("track", "Contact", { method: "phone" });
      });
    });
    $$(".js-telegram").forEach(function (a) {
      a.addEventListener("click", function () {
        track("telegram_click");
        if (window.fbq) window.fbq("track", "Contact", { method: "telegram" });
      });
    });
  }

  /* ---------------- Phone mask ---------------- */
  // O'zbekiston (+998) — asosiy. Tojikiston (+992) — TJ reklamasi uchun: ?geo=tj,
  // Dushanbe vaqt zonasi yoki raqam oldidagi tanlov orqali.
  var VALID_CODES = ["20","33","50","55","61","62","65","66","67","69","70","71","72","73","74","75","76","77","78","79","88","90","91","93","94","95","97","98","99"];
  var COUNTRIES = { uz: "998", tj: "992" };
  var country = initialCountry();

  function initialCountry() {
    try {
      var g = (new URLSearchParams(location.search).get("geo") || "").toLowerCase();
      if (COUNTRIES[g]) { sessionStorage.setItem("um_geo", g); return g; }
      var saved = sessionStorage.getItem("um_geo");
      if (COUNTRIES[saved]) return saved;
    } catch (e) {}
    try { if (Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Dushanbe") return "tj"; } catch (e) {}
    return "uz";
  }
  function cc() { return COUNTRIES[country]; }

  function phoneDigits(value) {
    var d = String(value || "").replace(/\D/g, "");
    var other = country === "uz" ? COUNTRIES.tj : COUNTRIES.uz;
    if (d.indexOf(cc()) === 0) d = d.slice(3);
    else if (d.length >= 12 && d.indexOf(other) === 0) d = d.slice(3);
    else if (d.length > 9 && d.indexOf("8") === 0) d = d.slice(1);
    return d.slice(0, 9);
  }
  function formatPhone(d) {
    var out = "+" + cc();
    if (!d.length) return out + " ";
    out += " (" + d.slice(0, 2);
    if (d.length >= 2) out += ")";
    if (d.length > 2) out += " " + d.slice(2, 5);
    if (d.length > 5) out += "-" + d.slice(5, 7);
    if (d.length > 7) out += "-" + d.slice(7, 9);
    return out;
  }
  function phoneProblem(d) {
    if (d.length !== 9) return "phone";
    if (country === "uz" && VALID_CODES.indexOf(d.slice(0, 2)) === -1) return "phone_bad";
    var rest = d.slice(2);
    if (/^(\d)\1{6}$/.test(rest) || rest === "1234567" || rest === "7654321") return "phone_bad";
    return "";
  }
  function setCountry(next, input) {
    if (!COUNTRIES[next]) return;
    country = next;
    try { sessionStorage.setItem("um_geo", next); } catch (e) {}
    var sel = $(".js-cc");
    if (sel && sel.value !== next) sel.value = next;
    if (input) {
      input.setAttribute("placeholder", "+" + cc() + " (__) ___-__-__");
      var d = phoneDigits(input.value);
      if (input.value) input.value = formatPhone(d);
    }
  }
  function initPhoneMask(input) {
    var sel = $(".js-cc");
    if (sel) sel.addEventListener("change", function () { setCountry(sel.value, input); clearErr("phone"); track("country_switch", { country: sel.value }); });
    setCountry(country, input);
    input.addEventListener("focus", function () { if (!input.value) input.value = "+" + cc() + " "; });
    input.addEventListener("blur", function () { if (phoneDigits(input.value).length === 0) input.value = ""; });
    input.addEventListener("input", function () {
      // Odam boshqa davlat kodini yozsa yoki joylasa (+992 … / +998 …) — o'sha davlatga o'tamiz
      var raw = String(input.value || "").replace(/\D/g, "");
      var other = country === "uz" ? "tj" : "uz";
      if (raw.length >= 12 && raw.indexOf(COUNTRIES[other]) === 0) setCountry(other, input);
      var d = phoneDigits(input.value);
      input.value = formatPhone(d);
      clearErr("phone");
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Backspace" && phoneDigits(input.value).length === 0) e.preventDefault();
    });
  }

  /* ---------------- Quiz ---------------- */
  var quiz, form, currentStep = 1, TOTAL = 5, sending = false, stepTimes = {};

  function setErr(name, msg) {
    var el = $('[data-err="' + name + '"]', form);
    if (el) { el.textContent = msg; el.classList.add("is-on"); }
    var input = form.elements[name];
    if (input && input.closest) { var f = input.closest(".field"); if (f) f.classList.add("is-error"); }
  }
  function clearErr(name) {
    var el = $('[data-err="' + name + '"]', form);
    if (el) { el.textContent = ""; el.classList.remove("is-on"); }
    var input = form.elements[name];
    if (input && input.closest) { var f = input.closest(".field"); if (f) f.classList.remove("is-error"); }
  }
  function showFormError(html) {
    var el = $(".js-form-error", quiz);
    if (!html) { el.hidden = true; el.innerHTML = ""; return; }
    el.innerHTML = html;
    el.hidden = false;
  }

  function goTo(step) {
    currentStep = step;
    quiz.dataset.step = String(step);
    $$(".quiz__step", form).forEach(function (s) { s.classList.toggle("is-active", s.dataset.step === String(step)); });
    var n = typeof step === "number" ? step : TOTAL;
    $(".js-step-num", quiz).textContent = n;
    var pct = step === "success" ? 100 : step === "confirm" ? 96 : ((step - 1) / TOTAL) * 100 + 6;
    $(".js-bar", quiz).style.width = pct + "%";
    showFormError("");
    stepTimes[String(step)] = Date.now() - pageLoadedAt;
    track("quiz_step", { step: String(step) });
    if (step === 5) fbCustom("QuizContacts", {}, true);
    if (step === "confirm") fbCustom("QuizConfirm", {}, true);

    if (step === 5) {
      setTimeout(function () { var nm = form.elements.name; if (nm && window.innerWidth > 800) nm.focus({ preventScroll: true }); }, 50);
    }
  }

  function selected(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : "";
  }
  function selectedLabel(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    if (!el) return "";
    var span = el.parentNode.querySelector("span");
    return span ? span.textContent.trim() : el.value;
  }

  var STEP_FIELD = { 1: "object", 2: "area", 3: "docs", 4: "timeline" };

  function validateChoice(step) {
    var name = STEP_FIELD[step];
    if (!name) return true;
    if (selected(name)) return true;
    showFormError(t("pick"));
    var fs = $('.quiz__step[data-step="' + step + '"]', form);
    fs.classList.remove("shake"); void fs.offsetWidth; fs.classList.add("shake");
    return false;
  }

  function validateContacts() {
    var ok = true;
    var name = (form.elements.name.value || "").trim();
    var letters = name.replace(/[^A-Za-zА-Яа-яЁёЎўҚқҒғҲҳʻʼ'`]/g, "");
    if (letters.length < 2) { setErr("name", t("name")); ok = false; } else clearErr("name");
    var d = phoneDigits(form.elements.phone.value);
    var p = phoneProblem(d);
    if (p) { setErr("phone", t(p).replace("+998", "+" + cc())); ok = false; } else clearErr("phone");
    if (!form.elements.consent.checked) { setErr("consent", t("consent")); ok = false; } else clearErr("consent");
    return ok;
  }

  function fillConfirm() {
    var d = phoneDigits(form.elements.phone.value);
    $(".js-confirm-phone", quiz).textContent = formatPhone(d);
    var rows = [
      [t("sum_object"), selectedLabel("object")],
      [t("sum_area"), selectedLabel("area")],
      [t("sum_docs"), selectedLabel("docs")],
      [t("sum_time"), selectedLabel("timeline")]
    ];
    $(".js-confirm-summary", quiz).innerHTML = rows.map(function (r) {
      return "<div><span>" + esc(r[0]) + "</span><b>" + esc(r[1]) + "</b></div>";
    }).join("");
  }

  var leadEventId = "", leadPixelSent = false;
  function makeEventId() {
    return "lead_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function send() {
    if (sending) return;
    // honeypot → jim-jit "muvaffaqiyat"
    if ((form.elements.company_website.value || "").trim()) { goTo("success"); return; }
    var elapsed = (Date.now() - pageLoadedAt) / 1000;
    if (elapsed < (CFG.minFillSeconds || 4)) { showFormError(t("too_fast")); return; }

    sending = true;
    var btn = $(".js-send", quiz);
    var btnHtml = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = t("sending");

    // Bitta lid uchun bitta event_id: qayta yuborishda ham o'sha ID (CAPI dedup)
    var eventId = leadEventId || (leadEventId = makeEventId());
    var payload = {
      name: form.elements.name.value.trim(),
      phone: "+" + cc() + phoneDigits(form.elements.phone.value),
      country: country,
      company: (form.elements.company.value || "").trim(),
      contact_via: selected("contact_via"),
      object: selected("object"),
      area: selected("area"),
      docs: selected("docs"),
      timeline: selected("timeline"),
      labels: {
        object: selectedLabel("object"),
        area: selectedLabel("area"),
        docs: selectedLabel("docs"),
        timeline: selectedLabel("timeline")
      },
      consent: true,
      lang: lang,
      page: location.href.split("#")[0],
      referrer: document.referrer || "",
      attribution: attribution,
      first_touch: (function () { try { return JSON.parse(localStorage.getItem("um_first") || "{}"); } catch (e) { return {}; } })(),
      fbp: getCookie("_fbp"),
      fbc: getFbc(),
      event_id: eventId,
      fill_seconds: Math.round(elapsed),
      step_times: stepTimes,
      company_website: ""
    };

    payload.ua = navigator.userAgent;
    // Lead pixelga "Yuborish" bosilgan zahoti yoziladi (javobni kutmasdan):
    // sekin internet yoki Apps Script kechiksa ham Meta lidni ko'radi.
    // Bir sahifa ochilishida faqat bir marta; event_id CAPI bilan bir xil.
    if (window.fbq && !leadPixelSent) {
      leadPixelSent = true;
      window.fbq("track", "Lead", { content_name: payload.object, content_category: payload.area }, { eventID: eventId });
    }
    // Google Apps Script: text/plain — CORS preflight'siz yuboriladi
    var endpoint = (CFG.apiEndpoint || "").trim();
    (endpoint ? fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow"
    }) : Promise.reject(new Error("endpoint_not_configured")))
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, body: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.body.ok) throw new Error((res.body && res.body.error) || "send_failed");
        $(".js-lead-id", quiz).textContent = res.body.id ? t("lead_no") + " " + res.body.id : "";
        goTo("success");
        track("generate_lead", { object: payload.object, area: payload.area, docs: payload.docs, timeline: payload.timeline, score: res.body.score });
        if (window.gtag) window.gtag("event", "generate_lead", { object: payload.object });
        try { localStorage.setItem("um_lead_sent", String(Date.now())); } catch (e) {}
        quiz.scrollIntoView({ behavior: "smooth", block: "center" });
      })
      .catch(function (err) {
        fbCustom("LeadError", { reason: String((err && err.message) || "unknown").slice(0, 60) });
        var phone = CFG.phoneDisplay || "+998 (78) 113-67-47";
        showFormError(esc(t("error")) + '<a href="tel:' + esc(CFG.phone || "+998781136747") + '">' + esc(phone) + "</a>");
        track("lead_error");
      })
      .then(function () {
        sending = false;
        btn.disabled = false;
        btn.innerHTML = btnHtml;
      });
  }

  function initQuiz() {
    quiz = $("#quiz");
    form = $("#leadForm");
    if (!quiz || !form) return;

    initPhoneMask(form.elements.phone);

    // auto-advance on choice
    $$('.quiz__step input[type="radio"]', form).forEach(function (r) {
      if (r.name === "contact_via") return;
      r.addEventListener("change", function () {
        showFormError("");
        if (currentStep === 1 && !stepTimes.started) { stepTimes.started = Date.now() - pageLoadedAt; track("quiz_start"); fbCustom("QuizStart", { object: r.value }, true); }
        if (typeof currentStep === "number" && currentStep < TOTAL) {
          setTimeout(function () { goTo(currentStep + 1); }, 220);
        }
      });
    });

    form.elements.name.addEventListener("input", function () { clearErr("name"); });
    form.elements.consent.addEventListener("change", function () { clearErr("consent"); });

    $(".js-next", quiz).addEventListener("click", function () {
      if (validateChoice(currentStep)) goTo(currentStep + 1);
    });
    $(".js-back", quiz).addEventListener("click", function () {
      if (typeof currentStep === "number" && currentStep > 1) goTo(currentStep - 1);
    });
    $(".js-submit-step", quiz).addEventListener("click", function () {
      if (validateContacts()) { fillConfirm(); goTo("confirm"); }
    });
    $(".js-edit", quiz).addEventListener("click", function () {
      goTo(5);
      setTimeout(function () { form.elements.phone.focus(); }, 30);
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (currentStep === "confirm") send();
      else if (currentStep === 5) { if (validateContacts()) { fillConfirm(); goTo("confirm"); } }
    });
    // Enter on step-5 inputs → go to confirm
    form.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && currentStep === 5 && e.target.tagName === "INPUT" && e.target.type !== "checkbox") {
        e.preventDefault();
        $(".js-submit-step", quiz).click();
      }
    });

    // object cards → preselect type
    $$("[data-object]").forEach(function (card) {
      card.addEventListener("click", function () {
        var v = card.getAttribute("data-object");
        var r = form.querySelector('input[name="object"][value="' + v + '"]');
        if (r) r.checked = true;
        track("object_card", { object: v });
        if (!stepTimes.started) { stepTimes.started = Date.now() - pageLoadedAt; track("quiz_start"); fbCustom("QuizStart", { object: v }, true); }
        if (currentStep === 1 || currentStep === 2) goTo(2);
        quiz.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    goTo(1);
  }

  /* ---------------- Video (faqat bosilganda yuklanadi) ---------------- */
  function initVideo() {
    $$(".js-video").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var small = window.matchMedia("(max-width: 800px)").matches ||
          (navigator.connection && (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType || "")));
        var v = document.createElement("video");
        v.src = btn.getAttribute(small ? "data-src-sm" : "data-src-lg");
        v.poster = (btn.querySelector("img") || {}).currentSrc || "";
        v.controls = true; v.autoplay = true; v.playsInline = true;
        v.setAttribute("playsinline", ""); v.setAttribute("preload", "auto");
        v.className = "vid__video";
        btn.replaceWith(v);
        var p = v.play(); if (p && p.catch) p.catch(function () {});
        track("video_play", { size: small ? "480" : "720" });
      });
    });
  }

  /* ---------------- Boot ---------------- */
  applyConfig();
  initQuiz();
  initChrome();
  initVideo();
  setLang(initialLang());
})();
