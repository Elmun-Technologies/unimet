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
| Meta Pixel `Lead` + Conversions API (faqat lid haqiqatan yetkazilganda) | Facebook algoritmi sifatli lid beradigan auditoriyaga optimizatsiya qiladi |
| UTM / fbclid saqlash | Qaysi kampaniya/kreativ sifatli lid berayotgani ko'rinadi |

## Struktura

```
index.html            — sahifa (RU asl matn)
privacy.html          — maxfiylik siyosati (reklama uchun kerak)
assets/css/style.css  — dizayn
assets/js/config.js   — ⚙️ telefon, Telegram, Instagram, Pixel ID — SHU YERDA O'ZGARTIRING
assets/js/cases.js    — keyslar ro'yxati (yangi obyekt qo'shish shu yerda)
assets/js/i18n.js     — o'zbekcha tarjima (?lang=uz)
assets/js/main.js     — kviz, maska, yuborish, analitika
api/lead.js           — server: lidni Telegram / Bitrix24 / Meta CAPI ga yuboradi
dev-server.js         — lokal test serveri
```

Sahifa bloklari: Hero → Nimalar quramiz (kartani bosish kvizni to'ldiradi) → **Kalkulyator-kviz** → Keyslar → «Joyida» vs KMD taqqoslash → Xizmatlar → Jarayon → Zavod haqida / raqamlar → FAQ → Yakuniy CTA. Mobilda pastda doimiy «Qo'ng'iroq | Hisoblash» paneli.

## Ishga tushirish (Vercel — tavsiya etiladi)

1. Repozitoriyani GitHub'ga joylang va [vercel.com](https://vercel.com) da **Import Project** qiling (framework: *Other*, build buyrug'i kerak emas).
2. **Settings → Environment Variables** ga qo'shing (`.env.example` ga qarang):
   - `TELEGRAM_BOT_TOKEN` — @BotFather dan bot yarating.
   - `TELEGRAM_CHAT_ID` — botni sotuv guruhiga qo'shing, guruh ID sini yozing (`-100…`). Bir nechta bo'lsa vergul bilan.
   - ixtiyoriy: `BITRIX24_WEBHOOK_URL` (Bitrix24 → Разработчикам → Входящий вебхук, `crm` huquqi bilan) — lid CRM'da avtomatik yaratiladi.
   - ixtiyoriy: `META_PIXEL_ID`, `META_ACCESS_TOKEN` (Events Manager → Settings → Conversions API) va test uchun `META_TEST_EVENT_CODE`.
3. `assets/js/config.js` da `metaPixelId` (o'sha Pixel ID) va `telegram` username'ni yozing — Telegram tugmalari avtomatik paydo bo'ladi.
4. Domen: Vercel → Domains → masalan `umet.uz` yoki `go.umet.uz` (reklama uchun alohida subdomen qulay).

Kamida bitta kanal (Telegram, Bitrix24 yoki `LEAD_WEBHOOK_URL`) sozlanmagan bo'lsa, server lidni qabul qilmaydi va foydalanuvchiga telefon raqami ko'rsatiladi — lid jim-jit yo'qolmaydi.

## Lokal test

```bash
npm run dev:dry     # http://localhost:3000 — lidlar faqat konsolga chiqadi
cp .env.example .env && npm run dev   # haqiqiy Telegram/Bitrix24 bilan
```

## Reklama uchun havolalar

- Rus tili: `https://DOMEN/?utm_source=facebook&utm_medium=cpc&utm_campaign={{campaign.name}}&utm_content={{ad.name}}`
- O'zbek tili: xuddi shu + `&lang=uz`

Meta'da kampaniya maqsadi — **Leads → Website**, konversiya hodisasi — `Lead`.

## Yangi keys qo'shish

`assets/js/cases.js` massiviga obyekt qo'shing; rasm uchun `assets/img/cases/` ga `.webp` fayl joylab, `image` maydoniga yo'lini yozing.
