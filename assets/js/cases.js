/**
 * Keyslar (amalga oshirilgan obyektlar). Ma'lumotlar kompaniya videosidan olingan.
 * Yangi keys qo'shish uchun massivga yangi obyekt qo'shing.
 * image — ixtiyoriy: "assets/img/cases/fayl-800.webp" (rasm bo'lmasa, tipografik karta chiqadi).
 * image2x — ixtiyoriy: katta ekranlar uchun 1600px versiya.
 * client / title / text / label / value — oddiy matn yoki { ru: "...", uz: "..." }.
 * value'dagi "м²" va "т" o'zbek tilida avtomatik "m²" va "t" bo'lib chiqadi.
 */
window.UNIMET_CASES = [
  {
    client: { ru: "SQB Construction · Паркент", uz: "SQB Construction · Parkent" },
    project: "«Oltin Bel»",
    image: "assets/img/cases/sqb-800.webp",
    image2x: "assets/img/cases/sqb-1600.webp",
    title: {
      ru: "2 новых здания на объекте «Oltin Bel»",
      uz: "«Oltin Bel» obyektida 2 ta yangi bino"
    },
    text: {
      ru: "Металлокаркас для двух зданий компании SQB Construction: общественное здание с вентфасадом и многоэтажный каркас. Всего 112 тонн металлоконструкций заводского изготовления.",
      uz: "SQB Construction kompaniyasi uchun ikki bino karkasi: ventfasadli jamoat binosi va ko'p qavatli karkas. Jami 112 tonna zavodda tayyorlangan metall konstruksiya."
    },
    stats: [
      { value: "1 000 м²", label: { ru: "здание 1 — площадь", uz: "1-bino maydoni" } },
      { value: "52 т", label: { ru: "металла — здание 1", uz: "metall — 1-bino" } },
      { value: "60 т", label: { ru: "металла — здание 2", uz: "metall — 2-bino" } },
      { value: "112 т", label: { ru: "всего по объекту", uz: "obyekt bo'yicha jami" } }
    ]
  },
  {
    client: { ru: "Андижанская область", uz: "Andijon viloyati" },
    project: "7 200 м²",
    image: "assets/img/cases/andijan-800.webp",
    image2x: "assets/img/cases/andijan-1600.webp",
    title: {
      ru: "Производственный цех на 7 200 м²",
      uz: "7 200 m² maydonli ishlab chiqarish sexi"
    },
    text: {
      ru: "Изготовили и смонтировали металлокаркас с фермами покрытия, затем здание закрыли сэндвич-панелями. Готовый цех под ключ по каркасу.",
      uz: "Tom fermalari bilan metall karkasni tayyorlab, montaj qildik, so'ng bino sendvich-panellar bilan yopildi. Karkas bo'yicha tayyor sex."
    },
    stats: [
      { value: "7 200 м²", label: { ru: "площадь здания", uz: "bino maydoni" } },
      { value: "252 т", label: { ru: "металлоконструкций", uz: "metall konstruksiya" } }
    ]
  },
  {
    client: { ru: "Джизакская область", uz: "Jizzax viloyati" },
    project: "17 200 м²",
    image: "assets/img/cases/jizzax-800.webp",
    image2x: "assets/img/cases/jizzax-1600.webp",
    title: {
      ru: "Металлокаркас на 17 200 м²",
      uz: "17 200 m² maydonga metall karkas"
    },
    text: {
      ru: "Крупный промышленный каркас: 905 тонн металла изготовлены на нашем заводе, доставлены своим транспортом и смонтированы кранами на объекте.",
      uz: "Yirik sanoat karkasi: 905 tonna metall zavodimizda tayyorlandi, o'z transportimizda yetkazildi va obyektda kranlar bilan montaj qilindi."
    },
    stats: [
      { value: "17 200 м²", label: { ru: "площадь", uz: "maydon" } },
      { value: "905 т", label: { ru: "металлоконструкций", uz: "metall konstruksiya" } }
    ]
  }
];
