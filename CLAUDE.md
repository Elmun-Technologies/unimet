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
- `fbq('track','Lead')` faqat Apps Script `{ok:true}` qaytarganda yuboriladi (event_id bilan, CAPI dedup uchun).
- Telefon: faqat O'zbekiston operator kodlari, soxta raqamlar rad etiladi (brauzer + server).

## Analitika (Meta Pixel 1790774242615034)
| Event | Qachon |
|---|---|
| PageView | sahifa ochilganda |
| Contact | telefon / Telegram bosilganda |
| QuizStart (custom) | kvizda birinchi javob |
| QuizContacts (custom) | 5-qadam (kontakt) ga yetganda |
| QuizConfirm (custom) | raqamni tasdiqlash ekrani |
| Lead | lid serverga muvaffaqiyatli yozilganda |
| LeadError (custom) | yuborish xatosi (endpoint/tarmoq) — diagnostika |

## Decisions
- 2026-12-15: barcha CTA `#quiz` ga olib boradi (`#calc` emas). Sabab: mobilda `#calc` qora intro blokga tushardi, forma ekran ostida qolardi.
- 2026-12-15: `fbevents.js` `load` eventini kutmasdan darhol async yuklanadi. Sabab: link click → LPV konversiyasi 43% edi; sekin mobil internetda pixel umuman ishlamay qolardi.
- 2026-12-15: kviz voronkasi custom eventlari qo'shildi — Lead kam bo'lganda `QuizStart`/`QuizContacts` bo'yicha custom conversion bilan optimizatsiya qilish mumkin.

- 2026-12-16: kviz (#calc) hero'dan keyin darhol, «Nimalar quramiz» blokidan oldinga ko'chirildi; mobilda hero rasmi 380 → 260px. Sabab: 15-dekabrda 41 PageView → 2 QuizStart (5%); reklama «5 ta savol, 1 daqiqa» deydi, kviz esa 3-ekranda edi.
- 2026-12-16: ?lang=uz da sahifa sarlavhasi, meta description va aria-label'lar ham o'zbekcha.

## Meta Ads (ad account `unimet`, 1183567800756317) — known pitfalls
- Kichik byudjetni ko'p ad set'ga bo'lmang: $30/kun 13 ad set'ga bo'linganda har biri ~$1–3/kun oladi, Lead optimizatsiyasi o'rganmaydi.
- Advantage+ audience yoqilgan bo'lsa, yosh/jins faqat "tavsiya" — yosh/jins bo'yicha ad set split segmentlamaydi.
- Yangi pixel asosidagi retarget/lookalike auditoriyalar (sayt tashrifchilari) bir necha yuz kishi yig'ilmaguncha deyarli ko'rsatilmaydi.
- Kreativ CTA va matn landing bilan mos bo'lsin ("narxini hisoblang", "ro'yxatdan o'ting" emas).

## Known limitations / TODO
- CAPI (server event) ulanmagan: `META_PIXEL_ID` + `META_ACCESS_TOKEN` Script properties'ga qo'shilmagan.
- GA4 ID bo'sh — voronka faqat Pixel orqali ko'rinadi.
- Ishlab chiqarishdagi sayt → Apps Script → Lead yo'li haqiqiy telefondan test qilinishi kerak (pixel'da bitta ham Lead yo'q edi).
