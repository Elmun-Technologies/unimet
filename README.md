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

Sahifa bloklari: Hero → Nimalar quramiz (kartani bosish kvizni to'ldiradi) → **Kalkulyator-kviz** → Keyslar (3 ta obyekt, videodan) + zavod videosi → «Joyida» vs KMD taqqoslash → Xizmatlar → Jarayon → Zavod haqida / raqamlar → Yakuniy CTA. Mobilda pastda doimiy «Qo'ng'iroq | Hisoblash» paneli.

## Qanday ishlaydi

```
GitHub Pages (sayt)  ──POST──▶  Google Apps Script (Web app)  ──▶  Google Sheets (har bir lid)
                                                                ──▶  Telegram guruh
                                                                ──▶  UNIMET CRM (ops.umet.uz → «Входящие»)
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

## 2. Lidlarni Telegram guruhga ulash (Google Apps Script, ~10 daqiqa)

**Eng oson yo'l (4 qadam):**
1. Telegram → @BotFather → `/newbot` → token oling. Botni lidlar guruhiga qo'shing va guruhga biror xabar yozing.
2. [Code.gs](https://raw.githubusercontent.com/Elmun-Technologies/unimet/main/google-apps-script/Code.gs) ni nusxalab Apps Script'ga qo'ying, boshidagi `var BOT_TOKEN = "";` ga tokenni yozing, Ctrl+S.
3. Ro'yxatdan `setup` ni tanlab «Выполнить» → ruxsat bering. Guruh ID, Google jadval va test lid avtomatik.
4. «Начать развертывание» → «Новое развертывание» → Веб-приложение, Доступ: Все → URL'ni `assets/js/config.js` dagi `apiEndpoint` ga qo'ying.

Quyida — qo'lda sozlash (batafsil):

**A. Telegram bot**
1. Telegram'da **@BotFather** → `/newbot` → bot nomini yozing → **token** ni nusxalang.
2. Botni sotuv bo'limi guruhiga qo'shing va guruhda `/start` deb yozing.

**B. Apps Script**
1. Google Drive'da yangi **Google Sheets** jadval yarating («UNIMET — Лиды»). Jadval — lidlarning zaxira nusxasi uchun.
2. Jadvalda **Extensions (Расширения) → Apps Script** ni oching.
3. `Code.gs` ichidagi hamma narsani o'chirib, shu repozitoriydagi `google-apps-script/Code.gs` ni to'liq qo'ying → 💾 Save.
4. Chapda **⚙️ Project Settings → Script properties → Add script property**:
   `TELEGRAM_BOT_TOKEN` = bot tokeni → Save.
5. Muharrirga qayting, yuqoridagi funksiyalar ro'yxatidan **`getChatId`** ni tanlab **▶ Run** bosing
   (birinchi marta Google ruxsat so'raydi → *Advanced → Go to … → Allow*).
   Pastdagi **Execution log** da `Guruh nomi → TELEGRAM_CHAT_ID = -100…` chiqadi.
6. Script properties ga ikkinchi qiymatni qo'shing: `TELEGRAM_CHAT_ID` = o'sha `-100…` raqam.
   Bir nechta guruh bo'lsa — vergul bilan.
7. **`testLead`** ni tanlab **▶ Run** → guruhga test ariza, jadvalda «Leads» varag'i paydo bo'lishi kerak.
8. **Deploy → New deployment → ⚙️ Web app**: *Execute as:* **Me**, *Who has access:* **Anyone** → **Deploy** →
   **Web app URL** ni nusxalang (`https://script.google.com/macros/s/…/exec`).
9. URL'ni `assets/js/config.js` dagi `apiEndpoint: ""` ichiga yozib, GitHub'ga commit qiling. Tayyor.

Ixtiyoriy Script properties: `BITRIX24_WEBHOOK_URL` (Bitrix24 → Разработчикам → Входящий вебхук, `crm` huquqi),
`META_PIXEL_ID` + `META_ACCESS_TOKEN` (Conversions API), `SHEET_ID` (skript jadvalga bog'lanmagan bo'lsa).

> `Code.gs` ni keyin o'zgartirsangiz: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (URL o'zgarmaydi).

Agar `apiEndpoint` bo'sh bo'lsa yoki Google javob bermasa, forma foydalanuvchiga telefon raqamini ko'rsatadi — lid jim-jit yo'qolmaydi.
Telegram ishlamay qolsa ham lid jadvalga yoziladi.

## 2.1. UNIMET CRM (ops.umet.uz) ga ulash

Har bir lid nusxasi CRM → «Входящие» bo'limiga «Мета таргет» belgisi bilan tushadi. CRM javob bermasa ham Telegram va jadval ishlayveradi.

1. `Code.gs` ning yangi versiyasini Apps Script muharririga qo'ying → Save.
   Muharrirdagi `BOT_TOKEN` to'ldirilgan bo'lsa, qiymatini saqlab qoling.
2. **⚙️ Project Settings → Script properties** → `CRM_TOKEN` = UNIMET bergan kalit. Kalitni **kodga yoki GitHub'ga yozmang**.
3. **`testCrm`** ni tanlab **▶ Run** → logda `CRM: ok` chiqishi kerak.
4. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (URL o'zgarmaydi).
5. Tekshirish: `/exec` havolasini brauzerda oching — `"version":5` va `"crm":true` ko'rinishi kerak.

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

`assets/js/cases.js` massiviga obyekt qo'shing; rasm uchun `assets/img/cases/` ga `-800.webp` va `-1600.webp` fayllarni joylab, `image` va `image2x` maydonlariga yo'lini yozing.

## Video va tezlik

- Video `assets/video/` da ikki variantda: `unimet-480.mp4` (~6 MB, telefon) va `unimet-720.mp4` (~10 MB, kompyuter).
- Sahifa ochilganda **video yuklanmaydi**: faqat kichik poster-rasm (lazy). Video foydalanuvchi ▶ ni bosgandagina yuklanadi.
- Shrift (Onest) o'zimizda: `assets/fonts/` (Google Fonts'ga tashqi so'rov yo'q).
- Hero bloki animatsiyasiz darhol chiqadi, skriptlar `defer`.

Yangi videoni siqish (ffmpeg):

```bash
ffmpeg -i video.mov -vf "scale=854:-2,fps=30" -c:v libx264 -preset slower -crf 30 -maxrate 380k -bufsize 760k \
  -c:a aac -b:a 56k -ac 1 -movflags +faststart assets/video/unimet-480.mp4
ffmpeg -i video.mov -vf "scale=1280:-2,fps=30" -c:v libx264 -preset slower -crf 30 -maxrate 750k -bufsize 1500k \
  -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/video/unimet-720.mp4
```
