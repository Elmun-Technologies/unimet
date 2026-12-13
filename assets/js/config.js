/**
 * UNIMET landing — asosiy sozlamalar.
 * Kontaktlar, Telegram, Pixel va boshqalarni shu yerda o'zgartiring.
 * (Maxfiy tokenlar bu yerga YOZILMAYDI — ular serverda, .env / Vercel Environment Variables ichida.)
 */
window.UNIMET_CONFIG = {
  // Telefon: tel: havolasi uchun va ko'rsatish uchun
  phone: "+998781136747",
  phoneDisplay: "+998 (78) 113-67-47",
  email: "info@umet.uz",

  // Telegram username (@ belgisiz). Bo'sh qoldirilsa, Telegram tugmalari yashiriladi.
  // Masalan: "unimet_uz"
  telegram: "",

  // Instagram username
  instagram: "unimet.uz",

  // Lidlar yuboriladigan endpoint (Vercel serverless function)
  apiEndpoint: "/api/lead",

  // Meta (Facebook) Pixel ID. Bo'sh bo'lsa, pixel yuklanmaydi.
  metaPixelId: "",

  // Google Analytics 4 Measurement ID (ixtiyoriy), masalan "G-XXXXXXX"
  ga4Id: "",

  // Sayt tili: "ru" yoki "uz". URL'da ?lang=uz bilan ham o'zgartirish mumkin.
  defaultLang: "ru",

  // Bot-filtr: sahifa ochilgandan keyin forma yuborilishigacha minimal vaqt (sekund)
  minFillSeconds: 4
};
