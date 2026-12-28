# UNIMET landing — loyiha bilim bazasi

## Overview
- Metall konstruksiya zavodi UNIMET (Toshkent) uchun Meta Ads (FB/IG) lid landing.
- Maqsad: **sifatli** lid (musor lidsiz). Kanal: Meta Ads → landing → 5 qadamli kviz → Apps Script → Telegram/Sheets.
- Hosting: GitHub Pages (`https://elmun-technologies.github.io/unimet/`), backend: Google Apps Script (`google-apps-script/Code.gs`).
- Batafsil sozlash: `README.md`.

## Tech stack / struktura
- Statik HTML/CSS/vanilla JS, build yo'q. `index.html` (RU asl matn), `assets/js/i18n.js` (UZ), `assets/js/config.js` (telefon, Pixel ID, endpoint).
- `assets/js/main.js`: kviz, telefon maskasi, yuborish, analitika.
- Lokal: `npm run dev` (http://localhost:3000), `npm run dev:mock`.

## Business rules
- Lid faqat 5 qadam + raqamni tasdiqlash ekranidan keyin yuboriladi (intent filtri — ataylab).
- `fbq('track','Lead')` «Yuborish» bosilgan zahoti (honeypot va vaqt tekshiruvidan keyin, fetch'dan oldin) yuboriladi, sahifa ochilishida bir marta; qayta yuborishda o'sha event_id ishlatiladi (CAPI dedup uchun).
- Telefon: O'zbekiston (+998, operator kodlari tekshiriladi) va Tojikiston (+992, 9 raqam). Davlat: `?geo=tj`, Dushanbe vaqt zonasi yoki raqam oldidagi tanlov; payload'da `country`. Soxta raqamlar rad etiladi (brauzer + server).

## Analitika (Meta Pixel 1790774242615034)
| Event | Qachon |
|---|---|
| PageView | sahifa ochilganda |
| Contact | telefon / Telegram bosilganda |
| QuizStart (custom) | kvizda birinchi javob |
| QuizContacts (custom) | 5-qadam (kontakt) ga yetganda |
| QuizConfirm (custom) | raqamni tasdiqlash ekrani |
| Lead | «Yuborish» bosilganda (server javobini kutmasdan) |
| LeadError (custom) | yuborish xatosi (endpoint/tarmoq) — diagnostika |

## Decisions
- 2026-12-15: barcha CTA `#quiz` ga olib boradi (`#calc` emas). Sabab: mobilda `#calc` qora intro blokga tushardi, forma ekran ostida qolardi.
- 2026-12-15: `fbevents.js` `load` eventini kutmasdan darhol async yuklanadi. Sabab: link click → LPV konversiyasi 43% edi; sekin mobil internetda pixel umuman ishlamay qolardi.
- 2026-12-15: kviz voronkasi custom eventlari qo'shildi — Lead kam bo'lganda `QuizStart`/`QuizContacts` bo'yicha custom conversion bilan optimizatsiya qilish mumkin.

- 2026-12-16: kviz (#calc) hero'dan keyin darhol, «Nimalar quramiz» blokidan oldinga ko'chirildi; mobilda hero rasmi 380 → 260px. Sabab: 15-dekabrda 41 PageView → 2 QuizStart (5%); reklama «5 ta savol, 1 daqiqa» deydi, kviz esa 3-ekranda edi.
- 2026-12-16: ?lang=uz da sahifa sarlavhasi, meta description va aria-label'lar ham o'zbekcha.
- 2026-12-17: hero'ga kvizning 1-savoli (obyekt turi, 6 tugma) qo'yildi; tugma bosilsa javob belgilanadi, `QuizStart` yoziladi va kviz 2-qadamdan ochiladi. Sabab: 16-dekabrda 40 PageView → 3 QuizStart; birinchi ekranda savol yo'q edi.
- 2026-12-17: pixel `Lead` server javobini kutmasdan yuboriladi. Sabab: 16-dekabrda 3 ta QuizConfirm, lekin 2 ta Lead; foydalanuvchi 3 ta lid kelganini aytdi — sekin javobda sahifa yopilsa pixel lidni yo'qotardi. Endi Apps Script xato bersa ham Lead hisoblanadi (`LeadError` bilan solishtiring). Pixel'da avtomatik moslashtirish (automatic advanced matching) yoqildi.

- 2026-12-24: Tojikiston reklamasi uchun +992 raqam qo'shildi (brauzer + `Code.gs` v4). Sabab: forma faqat +998 qabul qilardi, tojik lidlar noto'g'ri saqlanardi. TJ reklama havolasida `?geo=tj` bo'ladi. `Code.gs` o'zgargani uchun Apps Script'da yangi versiya deploy qilinishi kerak.

## Meta Ads (ad account `unimet`, 1183567800756317) — known pitfalls
- Kichik byudjetni ko'p ad set'ga bo'lmang: $30/kun 13 ad set'ga bo'linganda har biri ~$1–3/kun oladi, Lead optimizatsiyasi o'rganmaydi.
- Advantage+ audience yoqilgan bo'lsa, yosh/jins faqat "tavsiya" — yosh/jins bo'yicha ad set split segmentlamaydi.
- Yangi pixel asosidagi retarget/lookalike auditoriyalar (sayt tashrifchilari) bir necha yuz kishi yig'ilmaguncha deyarli ko'rsatilmaydi.
- Kreativ CTA va matn landing bilan mos bo'lsin ("narxini hisoblang", "ro'yxatdan o'ting" emas).

## Meta Ads joriy struktura (2026-12-15 dan)
- Bitta faol kampaniya: `UNIMET | Lid (Pixel) | 4 auditoriya | UZ` (120257187137990221), CBO **$20/kun**, Lead (Pixel) optimizatsiya.
- Faol ad set: faqat `UZ | Keng auditoriya | Pixel Lead` (120257187141860221). A2–A4 ad set'lar, `Lid #2`, `Lid #3` kampaniyalar — PAUSED.
- Faol e'lonlar: `v4 | T1/T2/T3 | Hisoblash` — CTA `GET_QUOTE`, link `?lang=uz`, `utm_campaign=unimet_lead_v4`. Eski T1–T3 (SIGN_UP) — PAUSED.
- Qoida: 5–7 kun tegmaslik. ~$60–70 sarfdan keyin ham Lead 0 bo'lsa — `QuizContacts` bo'yicha custom conversion yaratib, vaqtincha unga optimizatsiya.

## Known limitations / TODO
- CAPI (server event) ulanmagan: `META_PIXEL_ID` + `META_ACCESS_TOKEN` Script properties'ga qo'shilmagan.
- GA4 ID bo'sh — voronka faqat Pixel orqali ko'rinadi.
- Ishlab chiqarishdagi sayt → Apps Script → Lead yo'li haqiqiy telefondan test qilinishi kerak (pixel'da bitta ham Lead yo'q edi).
