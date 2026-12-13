# UNIMET — lid yig'uvchi landing

Metall konstruksiyalar zavodi UNIMET (Toshkent) uchun Facebook/Instagram reklamasiga mo'ljallangan landing.
Asosiy vazifa — **sifatli lid** olish (Facebook lead-formadagi «adashib qoldirdim» tipidagi musor lidlarsiz).

## Musor lidlarga qarshi nima qilingan

| Mexanizm | Nima beradi |
|---|---|
| 5 qadamli kviz (obyekt → maydon → hujjatlar → muddat → kontakt) | Tasodifiy bosish bilan lid qoldirib bo'lmaydi; odam 4 ta savolga javob berib, niyatini ko'rsatadi |
| Raqamni tasdiqlash ekrani («Raqam to'g'rimi?») | «Men qoldirmaganman / adashib qoldirdim» va xato raqamlarni kesadi |
| «Arizani o'zim qoldiryapman» belgisi (majburiy) | Qo'ng'iroqda e'tiroz bo'lmaydi — mijoz o'zi tasdiqlagan |
| O'zbekiston operator kodlari tekshiruvi, `1234567`/`1111111` kabi soxta raqamlarni rad etish | Soxta raqamlar CRM'ga tushmaydi (brauzerda va serverda) |
| Honeypot maydon + minimal to'ldirish vaqti + IP bo'yicha limit | Botlar va spam |
| Lid skoringi (🔥 Issiq / 🟡 Iliq / ⚪️ Sovuq) | Sotuv bo'limi birinchi navbatda issiq lidlarga qo'ng'iroq qiladi |
| Meta Pixel `Lead` + Conversions API (faqat lid haqiqatan qabul qilinganda) | Facebook algoritmi sifatli lid beradigan auditoriyaga optimizatsiya qiladi |
| UTM / fbclid saqlash | Qaysi kampaniya/kreativ sifatli lid berayotgani ko'rinadi |

## Struktura

```
index.html                    — sahifa (RU asl matn)
privacy.html                  — maxfiylik siyosati (reklama uchun kerak)
assets/css/style.css          — dizayn
assets/js/config.js           — ⚙️ telefon, Telegram, Instagram, Pixel ID, lid manzili — SHU YERDA O'ZGARTIRING
assets/js/cases.js            — keyslar ro'yxati (yangi obyekt qo'shish shu yerda)
assets/js/i18n.js             — o'zbekcha tarjima (?lang=uz)
assets/js/main.js             — kviz, maska, yuborish, analitika
google-apps-script/Code.gs    — lidlarni qabul qiluvchi backend (Google Sheets + Telegram + Bitrix24 + Meta CAPI)
dev-server.js                 — lokal ko'rish serveri
```

Sahifa bloklari: Hero → Nimalar quramiz (kartani bosish kvizni to'ldiradi) → **Kalkulyator-kviz** → Keyslar → «Joyida» vs KMD taqqoslash → Xizmatlar → Jarayon → Zavod haqida / raqamlar → FAQ → Yakuniy CTA. Mobilda pastda doimiy «Qo'ng'iroq | Hisoblash» paneli.

## Qanday ishlaydi

```
GitHub Pages (sayt)  ──POST──▶  Google Apps Script (Web app)  ──▶  Google Sheets (har bir lid)
                                                                ──▶  Telegram guruh
                                                                ──▶  Bitrix24 (ixtiyoriy)
                                                                ──▶  Meta Conversions API (ixtiyoriy)
```

GitHub Pages faqat statik fayllarni ko'rsatadi, shuning uchun lidlarni Google Apps Script qabul qiladi. Bepul, server kerak emas.
Bot tokeni saytda ochiq turmaydi — u Google'ning Script properties ichida saqlanadi.

## 1. Saytni GitHub Pages'da yoqish

1. GitHub → repozitoriy → **Settings → Pages**.
2. **Source: Deploy from a branch**, **Branch: `main`**, papka **`/ (root)`** → **Save**.
3. 1–2 daqiqadan keyin sayt ochiladi: `https://elmun-technologies.github.io/unimet/`
4. O'z domeningiz (masalan `go.umet.uz`) uchun: o'sha sahifada **Custom domain** ga yozing va DNS'da `CNAME go.umet.uz → elmun-technologies.github.io` yozuvini qo'shing. So'ng **Enforce HTTPS** ni yoqing.

## 2. Lidlarni qabul qilish (Google Apps Script)

1. Google Drive'da yangi **Google Sheets** jadval yarating (masalan «UNIMET — Лиды»).
2. Jadvalda **Extensions (Расширения) → Apps Script** ni oching.
3. `Code.gs` ichidagi hamma narsani o'chirib, shu repozitoriydagi `google-apps-script/Code.gs` matnini to'liq qo'ying va saqlang (💾).
4. Telegram bot:
   - Telegram'da **@BotFather** → `/newbot` → bot tokenini oling.
   - Botni sotuv bo'limi guruhiga qo'shing va guruhda biror xabar yozing.
   - Brauzerda `https://api.telegram.org/bot<TOKEN>/getUpdates` ni oching — `"chat":{"id":-100...}` dagi raqam — guruh ID si.
5. Apps Script → **Project Settings (⚙️) → Script properties → Add script property**:
   - `TELEGRAM_BOT_TOKEN` = bot tokeni
   - `TELEGRAM_CHAT_ID` = guruh ID si (bir nechta bo'lsa vergul bilan)
   - ixtiyoriy: `BITRIX24_WEBHOOK_URL` (Bitrix24 → Разработчикам → Входящий вебхук, `crm` huquqi bilan)
   - ixtiyoriy: `META_PIXEL_ID`, `META_ACCESS_TOKEN` (Events Manager → Settings → Conversions API), test uchun `META_TEST_EVENT_CODE`
6. Muharrirda funksiyalar ro'yxatidan **`testLead`** ni tanlab **Run** bosing → Google ruxsat so'raydi → ruxsat bering. Jadvalda «Leads» varag'i va test qatori, Telegram guruhda test xabar paydo bo'lishi kerak.
7. **Deploy → New deployment → ⚙️ Web app**:
   - *Execute as:* **Me**
   - *Who has access:* **Anyone**
   - **Deploy** → chiqqan **Web app URL** ni nusxalang (`https://script.google.com/macros/s/…/exec`).
8. Shu URL'ni `assets/js/config.js` dagi `apiEndpoint: ""` ichiga yozing va GitHub'ga commit qiling. Tayyor.

> `Code.gs` ni keyinchalik o'zgartirsangiz: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (URL o'zgarmaydi).

Agar `apiEndpoint` bo'sh bo'lsa yoki Google javob bermasa, forma foydalanuvchiga telefon raqamini ko'rsatadi — lid jim-jit yo'qolmaydi. Telegram ishlamay qolsa ham lid jadvalga yoziladi.

## 3. Meta Pixel

`assets/js/config.js` da `metaPixelId` ni yozing. Kampaniya maqsadi — **Leads → Website**, konversiya hodisasi — `Lead` (faqat ariza muvaffaqiyatli yuborilganda ishlaydi).

## Lokal ko'rish

```bash
npm run dev        # http://localhost:3000
npm run dev:mock   # Code.gs ni soxta Google xizmatlari bilan lokal sinash (hech narsa yuborilmaydi)
```

## Reklama uchun havolalar

- Rus tili: `https://elmun-technologies.github.io/unimet/?utm_source=facebook&utm_medium=cpc&utm_campaign={{campaign.name}}&utm_content={{ad.name}}`
- O'zbek tili: xuddi shu + `&lang=uz`

## Yangi keys qo'shish

`assets/js/cases.js` massiviga obyekt qo'shing; rasm uchun `assets/img/cases/` ga `.webp` fayl joylab, `image` maydoniga yo'lini yozing.
