/**
 * UNIMET landing — asosiy sozlamalar.
 * Kontaktlar, Telegram, Pixel va boshqalarni shu yerda o'zgartiring.
 * (Maxfiy tokenlar bu yerga YOZILMAYDI — ular Google Apps Script → Script properties ichida.)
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

  // Lidlar yuboriladigan manzil — Google Apps Script "Web app" URL'i
  // (README → "Lidlarni qabul qilish"). Masalan:
  // "https://script.google.com/macros/s/AKfycb.../exec"
  apiEndpoint: "https://script.google.com/macros/s/AKfycbzDFJ2mWpZpTNpbhKNhOzgt_gKl_sDdHIqLePtBPEjIM02S_0MHwjfNuz6FQD2lXbNNDg/exec",

  // Meta (Facebook) Pixel ID. Bo'sh bo'lsa, pixel yuklanmaydi.
  metaPixelId: "1790774242615034",

  // Google Analytics 4 Measurement ID (ixtiyoriy), masalan "G-XXXXXXX"
  ga4Id: "",

  // Sayt tili: "ru" yoki "uz". URL'da ?lang=uz bilan ham o'zgartirish mumkin.
  defaultLang: "ru",

  // Bot-filtr: sahifa ochilgandan keyin forma yuborilishigacha minimal vaqt (sekund)
  minFillSeconds: 4
};
