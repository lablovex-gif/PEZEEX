import { GoogleGenAI, ThinkingLevel } from "@google/genai";

export interface StoreSubQuery {
  titleAr: string;
  titleEn: string;
  searchKeyEn: string;
  searchKeyAr: string;
  specialty: "sports" | "fashion" | "luxury" | "marketplace" | "tech" | "beauty" | "home" | "general";
}

export interface NormalizedSearchQuery {
  rawQuery: string;
  cleanArabicMsa: string;
  cleanEnglish: string;
  hasArabic: boolean;
  isBroadGeneric: boolean;
  subQueries: StoreSubQuery[];
}

// Colloquial Arabic -> Modern Standard Arabic normalization (sorted longest/phrase first where needed)
const ARABIC_COLLOQUIAL_TO_MSA: Array<[RegExp, string]> = [
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:جزمة\s+رياضية|جزمه\s+رياضيه|كوتشي|سنيكر)(?=$|[^\p{L}\p{N}])/giu, "حذاء رياضي"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:جزمة\s+جلد|جزمه\s+جلد)(?=$|[^\p{L}\p{N}])/giu, "حذاء جلد"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:جزمة|جزمه|جزم|كندرة|كندره|كنادر|شوزات|شوز)(?=$|[^\p{L}\p{N}])/giu, "حذاء"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:شنطة\s+سفر|شنطه\s+سفر)(?=$|[^\p{L}\p{N}])/giu, "حقيبة سفر"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:شنطة\s+ظهر|شنطه\s+ظهر|باك\s+باك)(?=$|[^\p{L}\p{N}])/giu, "حقيبة ظهر"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:شنطة|شنطه|شنط)(?=$|[^\p{L}\p{N}])/giu, "حقيبة"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:بوك)(?=$|[^\p{L}\p{N}])/giu, "محفظة"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:جوال|موبايل|تلفون|تليفون)(?=$|[^\p{L}\p{N}])/giu, "هاتف ذكي"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:لاب\s*توب|لابتوب)(?=$|[^\p{L}\p{N}])/giu, "حاسوب محمول"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:تي\s*شيرت|تيشيرت)(?=$|[^\p{L}\p{N}])/giu, "قميص تي شيرت"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:بنطلون)(?=$|[^\p{L}\p{N}])/giu, "سروال"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:سشوار|استشوار)(?=$|[^\p{L}\p{N}])/giu, "مجفف شعر"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:مكواة\s+شعر|سيراميك\s+شعر|ستريتنر)(?=$|[^\p{L}\p{N}])/giu, "مصفف شعر"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:اير\s*فراير|إير\s*فراير)(?=$|[^\p{L}\p{N}])/giu, "قلاية هوائية"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:ساعة\s+يد|ساعه)(?=$|[^\p{L}\p{N}])/giu, "ساعة"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:سماعه)(?=$|[^\p{L}\p{N}])/giu, "سماعة"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:نظاره)(?=$|[^\p{L}\p{N}])/giu, "نظارة"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:مكنسه)(?=$|[^\p{L}\p{N}])/giu, "مكنسة كهربائية"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:غساله)(?=$|[^\p{L}\p{N}])/giu, "غسالة"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:تلاجة|ثلاجه)(?=$|[^\p{L}\p{N}])/giu, "ثلاجة"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:دراجه|سيكل)(?=$|[^\p{L}\p{N}])/giu, "دراجة"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:برفان|بارفان)(?=$|[^\p{L}\p{N}])/giu, "عطر"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:روج)(?=$|[^\p{L}\p{N}])/giu, "أحمر شفاه"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:مناكير)(?=$|[^\p{L}\p{N}])/giu, "طلاء أظافر"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:مسكرة)(?=$|[^\p{L}\p{N}])/giu, "ماسكارا"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:ترابيزة)(?=$|[^\p{L}\p{N}])/giu, "طاولة"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:كنبه)(?=$|[^\p{L}\p{N}])/giu, "أريكة"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:مخده)(?=$|[^\p{L}\p{N}])/giu, "وسادة"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:شرشف)(?=$|[^\p{L}\p{N}])/giu, "مفرش سرير"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:كفرات)(?=$|[^\p{L}\p{N}])/giu, "إطارات"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:سوداء|سودا|اسود)(?=$|[^\p{L}\p{N}])/giu, "أسود"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:بيضاء|بيضا|ابيض)(?=$|[^\p{L}\p{N}])/giu, "أبيض"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:حمراء|حمرا|احمر)(?=$|[^\p{L}\p{N}])/giu, "أحمر"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:زرقاء|زرقا|ازرق)(?=$|[^\p{L}\p{N}])/giu, "أزرق"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:خضراء|خضرا|اخضر)(?=$|[^\p{L}\p{N}])/giu, "أخضر"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:صفراء|صفرا|اصفر)(?=$|[^\p{L}\p{N}])/giu, "أصفر"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:رصاصي)(?=$|[^\p{L}\p{N}])/giu, "رمادي"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:حريمي|نسائيه|ستاتي)(?=$|[^\p{L}\p{N}])/giu, "نسائي"],
  [/(?:^|(?<=[^\p{L}\p{N}]))(?:رجالي|رجالية)(?=$|[^\p{L}\p{N}])/giu, "رجالي"],
];

// Deterministic Arabic -> English shopping dictionary (phrases first, then single words)
const ARABIC_TO_ENGLISH_PHRASES: Array<[RegExp, string]> = [
  // Footwear
  [/(?:جزمة|جزمه|جزم|حذاء|أحذية|احذية|كندرة|كنادر|شوز)\s*(?:رياضي|رياضية|جري|للجري|مشي|للمشي)/giu, "running sneakers"],
  [/(?:جزمة|جزمه|حذاء|كندرة)\s*(?:جلد|رسمي|رسمية|كلاسيك)/giu, "leather dress shoes"],
  [/(?:جزمة|جزمه|حذاء)\s*(?:كعب|بكعب|كعب\s*عالي)/giu, "high heels shoes"],
  [/(?:جزمة|جزمه|حذاء)\s*(?:شتوي|شتوية|بوت)/giu, "boots"],
  [/كوتشي|سنيكرز|سنيكر/giu, "sneakers"],
  [/صندل|صنادل/giu, "sandals"],
  [/شبشب|شحاطة|نعال/giu, "slippers slides"],
  [/بوت|بسطار/giu, "boots"],
  [/كعب\s*عالي|كعب/giu, "heels"],
  [/جزمة|جزمه|جزم|حذاء|أحذية|احذية|كندرة|كنادر|شوزات|شوز/giu, "shoes"],

  // Bags
  [/شنطة\s*سفر|حقيبة\s*سفر/giu, "travel luggage suitcase"],
  [/شنطة\s*ظهر|حقيبة\s*ظهر|باك\s*باك/giu, "backpack"],
  [/شنطة\s*لابتوب|حقيبة\s*لابتوب/giu, "laptop bag"],
  [/شنطة\s*يد|حقيبة\s*يد/giu, "handbag"],
  [/شنطة|شنطه|شنط|حقيبة|حقائب/giu, "bag"],
  [/محفظة|بوك/giu, "wallet"],

  // Clothing
  [/تي\s*شيرت|تيشيرت/giu, "t-shirt"],
  [/فستان|فساتين/giu, "dress"],
  [/عباية|عبايات/giu, "abaya"],
  [/جاكيت|معطف/giu, "jacket coat"],
  [/هودي|بلوفر|سويتر|كنزة/giu, "hoodie sweater"],
  [/بنطلون\s*جينز|جينز/giu, "jeans"],
  [/بنطلون|سروال/giu, "pants trousers"],
  [/قميص/giu, "shirt"],
  [/بلوزة/giu, "blouse"],
  [/تنورة/giu, "skirt"],
  [/شورت/giu, "shorts"],
  [/بدلة/giu, "suit"],
  [/بيجامة/giu, "pajamas"],
  [/ملابس\s*رياضية/giu, "sportswear"],
  [/ملابس/giu, "clothing"],

  // Electronics & Tech
  [/ساعة\s*ذكية|ساعات\s*ذكية|ساعه\s*ذكيه|سمارت\s*واتش/giu, "smartwatch"],
  [/ساعة\s*حائط/giu, "wall clock"],
  [/ساعة|ساعات|ساعه/giu, "watch"],
  [/سماعة\s*لاسلكية|سماعات\s*لاسلكية|سماعة\s*بلوتوث|ايربودز|إيربودز/giu, "wireless earbuds"],
  [/سماعة\s*رأس|هيدفون/giu, "headphones"],
  [/سماعة\s*قيمنق|سماعة\s*ألعاب/giu, "gaming headset"],
  [/سماعة|سماعات|سماعه/giu, "headphones earbuds"],
  [/سبيكر|مكبر\s*صوت/giu, "bluetooth speaker"],
  [/ساوند\s*بار/giu, "soundbar"],
  [/ميكروفون|مايك/giu, "microphone"],
  [/جوال|هاتف\s*ذكي|هاتف|موبايل/giu, "smartphone"],
  [/ايفون|آيفون/giu, "iPhone"],
  [/ايباد|آيباد|تابلت/giu, "tablet"],
  [/لابتوب|لاب\s*توب|حاسوب\s*محمول/giu, "laptop"],
  [/كمبيوتر|حاسوب/giu, "computer"],
  [/شاشة\s*كمبيوتر|شاشة\s*قيمنق/giu, "computer monitor"],
  [/شاشة\s*تلفزيون|تلفزيون|تلفاز/giu, "smart tv"],
  [/بروجكتر|بروجيكتور/giu, "projector"],
  [/كيبورد|لوحة\s*مفاتيح/giu, "keyboard"],
  [/ماوس|فأرة/giu, "mouse"],
  [/طابعة/giu, "printer"],
  [/راوتر/giu, "wifi router"],
  [/باور\s*بانك|باوربانك|بطارية\s*متنقلة/giu, "power bank"],
  [/شاحن\s*سريع|شاحن/giu, "fast charger"],
  [/كابل|كيبل|سلك\s*شاحن/giu, "charging cable"],
  [/كفر\s*جوال|جراب/giu, "phone case"],
  [/كاميرا/giu, "camera"],
  [/درون/giu, "drone"],
  [/بلايستيشن|بلاي\s*ستيشن/giu, "playstation"],
  [/يد\s*تحكم/giu, "game controller"],
  [/كرسي\s*قيمنق/giu, "gaming chair"],

  // Beauty, Perfume, Care
  [/عطر\s*رجالي/giu, "men perfume cologne"],
  [/عطر\s*نسائي/giu, "women perfume"],
  [/عطر|عطور|برفان|بارفان/giu, "perfume fragrance"],
  [/عود|دهن\s*عود|بخور/giu, "oud incense"],
  [/واقي\s*شمس/giu, "sunscreen"],
  [/سيروم/giu, "face serum"],
  [/مرطب|كريم\s*مرطب|كريم/giu, "moisturizer cream"],
  [/غسول/giu, "facial cleanser"],
  [/شامبو/giu, "shampoo"],
  [/بلسم/giu, "hair conditioner"],
  [/أحمر\s*شفاه|احمر\s*شفاه|روج/giu, "lipstick"],
  [/ماسكارا|مسكرة/giu, "mascara"],
  [/فاونديشن/giu, "foundation makeup"],
  [/مكياج|أدوات\s*تجميل/giu, "makeup cosmetics"],
  [/استشوار|سشوار|مجفف\s*شعر/giu, "hair dryer"],
  [/مكواة\s*شعر|مصفف\s*شعر|ستريتنر/giu, "hair straightener styler"],
  [/ماكينة\s*حلاقة|مكينة\s*حلاقة/giu, "electric shaver trimmer"],
  [/فرشاة\s*أسنان\s*كهربائية/giu, "electric toothbrush"],
  [/فيتامينات|فيتامين/giu, "vitamins"],
  [/مكملات|مكمل/giu, "supplements"],
  [/بروتين/giu, "whey protein"],

  // Home & Kitchen
  [/مكنسة\s*روبوت/giu, "robot vacuum"],
  [/مكنسة\s*(?:كهربائية|سجاد|مفروشات)?|مكانس|مكنسه/giu, "vacuum cleaner"],
  [/قلاية\s*هوائية|مقلاة\s*هوائية|اير\s*فراير/giu, "air fryer"],
  [/ماكينة\s*قهوة|آلة\s*قهوة|صانعة\s*قهوة/giu, "coffee espresso machine"],
  [/غلاية/giu, "electric kettle"],
  [/خلاط/giu, "blender"],
  [/عجانة/giu, "stand mixer"],
  [/ميكروويف|ميكرويف/giu, "microwave"],
  [/منقي\s*هواء/giu, "air purifier"],
  [/مرطب\s*هواء/giu, "humidifier"],
  [/طاولة\s*قهوة/giu, "coffee table"],
  [/طاولة\s*طعام/giu, "dining table"],
  [/طاولة\s*مكتب|مكتب/giu, "office desk"],
  [/طاولة|ترابيزة/giu, "table"],
  [/كرسي\s*مكتب/giu, "office chair"],
  [/كرسي/giu, "chair"],
  [/كنب|كنبة|أريكة/giu, "sofa couch"],
  [/سرير/giu, "bed frame"],
  [/مرتبة/giu, "mattress"],
  [/مفرش|لحاف|شرشف/giu, "bedding comforter"],
  [/وسادة|مخدة/giu, "pillow"],
  [/سجادة|سجاد|موكيت/giu, "rug carpet"],
  [/ثلاجة/giu, "refrigerator"],
  [/غسالة/giu, "washing machine"],
  [/مكيف|تكييف/giu, "air conditioner"],

  // Eyewear, Jewelry, Sports, Toys
  [/نظارة\s*شمسية|نظارات\s*شمسية/giu, "sunglasses"],
  [/نظارة|نظارات|نظاره/giu, "eyewear glasses"],
  [/خاتم|خواتم/giu, "ring"],
  [/سلسال|عقد/giu, "necklace"],
  [/سوار|إسوارة|اسوارة/giu, "bracelet"],
  [/مجوهرات/giu, "jewelry"],
  [/دراجة|سيكل/giu, "bicycle"],
  [/سكوتر/giu, "scooter"],
  [/دمبل|أوزان/giu, "dumbbells"],
  [/جهاز\s*مشي/giu, "treadmill"],
  [/خيمة/giu, "camping tent"],
  [/عربة\s*أطفال|عربية\s*طفل/giu, "baby stroller"],
  [/كرسي\s*سيارة/giu, "baby car seat"],
  [/ألعاب\s*أطفال|ألعاب|لعبة/giu, "kids toys"],

  // Colors, Genders, Materials & Attributes
  [/أسود|اسود|سوداء|سودا/giu, "black"],
  [/أبيض|ابيض|بيضاء|بيضا/giu, "white"],
  [/أحمر|احمر|حمراء|حمرا/giu, "red"],
  [/أزرق|ازرق|زرقاء|زرقا/giu, "blue"],
  [/كحلي/giu, "navy blue"],
  [/أخضر|اخضر|خضراء|خضرا/giu, "green"],
  [/أصفر|اصفر|صفراء|صفرا/giu, "yellow"],
  [/بني|بنية/giu, "brown"],
  [/بيج/giu, "beige"],
  [/رمادي|رصاصي/giu, "grey"],
  [/وردي|زهري/giu, "pink"],
  [/بنفسجي/giu, "purple"],
  [/برتقالي/giu, "orange"],
  [/ذهبي/giu, "gold"],
  [/فضي/giu, "silver"],
  [/رجالي|رجالية|للرجال/giu, "men"],
  [/نسائي|نسائية|للنساء|حريمي/giu, "women"],
  [/أطفال|اطفال|للأطفال|ولادي|بناتي/giu, "kids"],
  [/جلد\s*طبيعي|جلد/giu, "leather"],
  [/قطن/giu, "cotton"],
  [/قماش/giu, "fabric"],
  [/معدن|ستانلس\s*ستيل/giu, "stainless steel"],
  [/خشب/giu, "wood"],
  [/رياضي|رياضية/giu, "sports"],
  [/رسمي|رسمية|كلاسيك/giu, "formal classic"],
  [/كاجوال|يومي|يومية/giu, "casual"],
  [/شتوي|شتوية/giu, "winter"],
  [/صيفي|صيفية/giu, "summer"],
  [/مريح|مريحة/giu, "comfort"],
  [/خفيف|خفيفة/giu, "lightweight"],
  [/ضد\s*الماء|مقاوم\s*للماء/giu, "waterproof"],
  [/لاسلكي|لاسلكية|بلوتوث/giu, "wireless bluetooth"],
  [/أصلي|أصلية/giu, "original"],
  [/صغير|صغيرة/giu, "compact mini"],
  [/كبير|كبيرة/giu, "large"],
];

const ARABIC_STOPWORDS_RE =
  /(?:^|\s)(?:من|في|على|عن|إلى|الى|مع|لـ|ال|أو|او|و|ثم|جداً|جدا|ممتاز|ممتازة|حلو|حلوة|أفضل|افضل|ارخص|أرخص|جديد|جديدة|سعر|أسعار|اسعار|نوع|لون|ماركة|شركة)(?=\s|$)/giu;

export function hasArabicChars(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text || "");
}

export function normalizeArabicColloquialToMsa(text: string): string {
  let out = (text || "").replace(/\s+/g, " ").trim();
  if (!out) return "";
  for (const [rx, msa] of ARABIC_COLLOQUIAL_TO_MSA) {
    out = out.replace(rx, msa);
  }
  return out.replace(/\s+/g, " ").trim();
}

export function translateArabicToEnglishDeterministic(rawText: string): {
  english: string;
  hadUntranslatedArabic: boolean;
} {
  let work = (rawText || "")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[،,؛;!؟?()[\]{}"'`]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!work) return { english: "", hadUntranslatedArabic: false };
  if (!hasArabicChars(work)) {
    return { english: work, hadUntranslatedArabic: false };
  }

  for (const [rx, en] of ARABIC_TO_ENGLISH_PHRASES) {
    work = work.replace(rx, ` ${en} `);
  }

  work = work.replace(ARABIC_STOPWORDS_RE, " ");

  const hadUntranslatedArabic = hasArabicChars(work);
  // Strip remaining untranslated Arabic tokens for pure English query
  const englishOnly = work
    .replace(/[\u0600-\u06FF]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Deduplicate repeated words (e.g. "shoes shoes black") preserving order
  const seenWords = new Set<string>();
  const deduped: string[] = [];
  for (const w of englishOnly.split(/\s+/)) {
    const low = w.toLowerCase();
    if (!low || seenWords.has(low)) continue;
    seenWords.add(low);
    deduped.push(w);
  }

  return {
    english: deduped.join(" ").trim(),
    hadUntranslatedArabic,
  };
}

function detectBroadGenericQuery(rawQuery: string, cleanEnglish: string): boolean {
  const q = (rawQuery || "").trim();
  if (!q || /https?:\/\//i.test(q)) return false;

  // Specific model codes, numbers (e.g. XM5, 15 Pro, V15, 2024, 55 inch) or known specific brands
  const hasModelSignature =
    /\b(?:pro|max|ultra|plus|mini|air|se|fe|gt|ti|xt|mk\d|[a-z]+\d{2,}|\d{3,4}[a-z]*|air\s*force|stan\s*smith|samba|gazelle|dunk|jordan\s*\d+|ultraboost|pegasus|vomero|spotclean|airwrap|supersonic)\b/i.test(
      `${q} ${cleanEnglish}`
    );
  if (hasModelSignature) return false;

  const wordCount = (cleanEnglish || q).split(/\s+/).filter(Boolean).length;
  return wordCount <= 4;
}

function buildDeterministicSubQueries(
  cleanEnglish: string,
  cleanArabicMsa: string,
  isBroadGeneric: boolean
): StoreSubQuery[] {
  const enLow = cleanEnglish.toLowerCase();
  const arLow = cleanArabicMsa.toLowerCase();

  const colorEn =
    /\b(black|white|navy|blue|red|green|brown|beige|grey|gray|pink|gold|silver)\b/i.exec(enLow)?.[1] || "";
  const colorArMap: Record<string, string> = {
    black: "أسود",
    white: "أبيض",
    navy: "كحلي",
    blue: "أزرق",
    red: "أحمر",
    green: "أخضر",
    brown: "بني",
    beige: "بيج",
    grey: "رمادي",
    gray: "رمادي",
    pink: "وردي",
    gold: "ذهبي",
    silver: "فضي",
  };
  const colorAr = colorEn ? colorArMap[colorEn.toLowerCase()] || "" : "";
  const genderEn = /\b(men|women|kids)\b/i.exec(enLow)?.[1] || "";
  const genderAr =
    genderEn === "men" ? "رجالي" : genderEn === "women" ? "نسائي" : genderEn === "kids" ? "للأطفال" : "";

  const prefixEn = [genderEn, colorEn].filter(Boolean).join(" ");
  const suffixAr = [colorAr, genderAr].filter(Boolean).join(" ");
  const withPrefixEn = (phrase: string) =>
    [prefixEn, phrase].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  const withSuffixAr = (phrase: string) =>
    [phrase, suffixAr].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();

  // Footwear broad queries (e.g. "جزمة سوداء" / "black shoes")
  if (/\b(shoes?|sneakers?|boots?|heels?|sandals?|loafers?|footwear)\b/i.test(enLow) && isBroadGeneric) {
    if (/\bheels?\b/i.test(enLow)) {
      return [
        {
          titleAr: withSuffixAr("حذاء كعب عالي كلاسيكي"),
          titleEn: withPrefixEn("classic high heels"),
          searchKeyEn: withPrefixEn("classic high heels"),
          searchKeyAr: withSuffixAr("حذاء كعب كلاسيك"),
          specialty: "fashion",
        },
        {
          titleAr: withSuffixAr("صندل بكعب أنيق"),
          titleEn: withPrefixEn("heeled sandals"),
          searchKeyEn: withPrefixEn("heeled sandals"),
          searchKeyAr: withSuffixAr("صندل كعب"),
          specialty: "luxury",
        },
        {
          titleAr: withSuffixAr("حذاء سهرة بكعب مريح"),
          titleEn: withPrefixEn("evening block heels"),
          searchKeyEn: withPrefixEn("block heel shoes"),
          searchKeyAr: withSuffixAr("حذاء كعب سهرة"),
          specialty: "marketplace",
        },
      ];
    }

    return [
      {
        titleAr: withSuffixAr("سنيكرز رياضي مريح للجري والمشي"),
        titleEn: withPrefixEn("running sneakers"),
        searchKeyEn: withPrefixEn("running sneakers"),
        searchKeyAr: withSuffixAr("حذاء رياضي جري"),
        specialty: "sports",
      },
      {
        titleAr: withSuffixAr("حذاء سنيكرز كاجوال للاستخدام اليومي"),
        titleEn: withPrefixEn("casual everyday sneakers"),
        searchKeyEn: withPrefixEn("casual sneakers"),
        searchKeyAr: withSuffixAr("حذاء سنيكرز كاجوال"),
        specialty: "marketplace",
      },
      {
        titleAr: withSuffixAr("حذاء جلد أنيق رسمي / لوفر"),
        titleEn: withPrefixEn("leather loafers dress shoes"),
        searchKeyEn: withPrefixEn("leather loafers"),
        searchKeyAr: withSuffixAr("حذاء جلد رسمي"),
        specialty: "luxury",
      },
      {
        titleAr: withSuffixAr("حذاء تشيلسي بوت عصري"),
        titleEn: withPrefixEn("chelsea boots"),
        searchKeyEn: withPrefixEn("chelsea boots"),
        searchKeyAr: withSuffixAr("حذاء بوت جلد"),
        specialty: "fashion",
      },
      {
        titleAr: withSuffixAr("حذاء تدريب رياضي خفيف الوزن"),
        titleEn: withPrefixEn("lightweight training shoes"),
        searchKeyEn: withPrefixEn("training shoes"),
        searchKeyAr: withSuffixAr("حذاء تدريب رياضي"),
        specialty: "sports",
      },
      {
        titleAr: withSuffixAr("حذاء مشي يومي بنعل مريح"),
        titleEn: withPrefixEn("comfort walking shoes"),
        searchKeyEn: withPrefixEn("walking shoes"),
        searchKeyAr: withSuffixAr("حذاء مشي مريح"),
        specialty: "general",
      },
    ];
  }

  // Headphones / Audio broad queries
  if (/\b(headphones?|earbuds?|headset)\b/i.test(enLow) && isBroadGeneric) {
    return [
      {
        titleAr: withSuffixAr("سماعات أذن لاسلكية بعزل ضوضاء"),
        titleEn: withPrefixEn("noise cancelling wireless earbuds"),
        searchKeyEn: withPrefixEn("anc wireless earbuds"),
        searchKeyAr: withSuffixAr("سماعة اذن لاسلكية"),
        specialty: "tech",
      },
      {
        titleAr: withSuffixAr("سماعة رأس بلوتوث فوق الأذن"),
        titleEn: withPrefixEn("over ear bluetooth headphones"),
        searchKeyEn: withPrefixEn("over ear wireless headphones"),
        searchKeyAr: withSuffixAr("سماعة رأس لاسلكية"),
        specialty: "tech",
      },
      {
        titleAr: withSuffixAr("سماعة رياضية مقاومة للتعرق"),
        titleEn: withPrefixEn("sport wireless earbuds"),
        searchKeyEn: withPrefixEn("sport wireless earbuds"),
        searchKeyAr: withSuffixAr("سماعة رياضية بلوتوث"),
        specialty: "sports",
      },
      {
        titleAr: withSuffixAr("سماعة قيمنق بميكروفون احترافي"),
        titleEn: withPrefixEn("gaming headset"),
        searchKeyEn: withPrefixEn("gaming headset"),
        searchKeyAr: withSuffixAr("سماعة قيمنق"),
        specialty: "marketplace",
      },
    ];
  }

  // Bags broad queries
  if (/\b(bag|handbag|backpack|luggage)\b/i.test(enLow) && isBroadGeneric) {
    return [
      {
        titleAr: withSuffixAr("حقيبة يد جلدية أنيقة"),
        titleEn: withPrefixEn("leather crossbody handbag"),
        searchKeyEn: withPrefixEn("leather handbag"),
        searchKeyAr: withSuffixAr("حقيبة يد جلد"),
        specialty: "luxury",
      },
      {
        titleAr: withSuffixAr("حقيبة ظهر عملية يومية"),
        titleEn: withPrefixEn("everyday backpack"),
        searchKeyEn: withPrefixEn("casual backpack"),
        searchKeyAr: withSuffixAr("حقيبة ظهر عملية"),
        specialty: "marketplace",
      },
      {
        titleAr: withSuffixAr("حقيبة توت واسعة عصرية"),
        titleEn: withPrefixEn("tote shoulder bag"),
        searchKeyEn: withPrefixEn("tote bag"),
        searchKeyAr: withSuffixAr("حقيبة كتف توت"),
        specialty: "fashion",
      },
    ];
  }

  // Watches broad queries
  if (/\bwatch\b/i.test(enLow) && isBroadGeneric) {
    return [
      {
        titleAr: withSuffixAr("ساعة يد كلاسيكية بسوار ستانلس أو جلد"),
        titleEn: withPrefixEn("classic analog wristwatch"),
        searchKeyEn: withPrefixEn("classic wristwatch"),
        searchKeyAr: withSuffixAr("ساعة يد كلاسيك"),
        specialty: "luxury",
      },
      {
        titleAr: withSuffixAr("ساعة كرونوغراف رياضية أنيقة"),
        titleEn: withPrefixEn("chronograph watch"),
        searchKeyEn: withPrefixEn("chronograph watch"),
        searchKeyAr: withSuffixAr("ساعة كرونوغراف"),
        specialty: "fashion",
      },
      {
        titleAr: withSuffixAr("ساعة يومية مقاومة للماء"),
        titleEn: withPrefixEn("everyday quartz watch"),
        searchKeyEn: withPrefixEn("quartz watch"),
        searchKeyAr: withSuffixAr("ساعة يد يومية"),
        specialty: "marketplace",
      },
    ];
  }

  // Perfumes broad queries
  if (/\b(perfume|fragrance|oud)\b/i.test(enLow) && isBroadGeneric) {
    return [
      {
        titleAr: withSuffixAr("عطر أو دو بارفان فاخر بثبات عالٍ"),
        titleEn: withPrefixEn("eau de parfum luxury fragrance"),
        searchKeyEn: withPrefixEn("eau de parfum"),
        searchKeyAr: withSuffixAr("عطر او دو بارفان"),
        specialty: "beauty",
      },
      {
        titleAr: withSuffixAr("عطر خشبي وعود شرقي مميز"),
        titleEn: withPrefixEn("woody oud perfume"),
        searchKeyEn: withPrefixEn("oud wood perfume"),
        searchKeyAr: withSuffixAr("عطر عود خشبي"),
        specialty: "luxury",
      },
      {
        titleAr: withSuffixAr("عطر يومي منعش وخفيف"),
        titleEn: withPrefixEn("fresh everyday cologne perfume"),
        searchKeyEn: withPrefixEn("fresh perfume"),
        searchKeyAr: withSuffixAr("عطر يومي منعش"),
        specialty: "marketplace",
      },
    ];
  }

  // Generic default sub-query (never repeats raw colloquial Arabic)
  const safeAr = cleanArabicMsa || arLow || cleanEnglish;
  const safeEn = cleanEnglish || safeAr;
  return [
    {
      titleAr: safeAr,
      titleEn: safeEn,
      searchKeyEn: safeEn,
      searchKeyAr: safeAr,
      specialty: "general",
    },
  ];
}

export async function normalizeShoppingQuery(
  rawQuery: string,
  options?: {
    analyzedLinkTitle?: string;
    analyzedLinkCategory?: string;
    aiClient?: GoogleGenAI | null;
    signal?: AbortSignal;
  }
): Promise<NormalizedSearchQuery> {
  const sourceText = (options?.analyzedLinkTitle || rawQuery || "")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/(?:بدون|من\s*غير|باستثناء|عدا|ماعدا|استبعد|تجنب|without|exclude|excluding|except|avoid|skip)\s+[^،,.\n;!?؟]{1,60}/giu, " ")
    .replace(/(?:أقل\s*من|اقل\s*من|تحت|بسعر|ميزانية|بحدود|لا\s*يتجاوز|under|below|less\s*than|max|budget)\s*[\d,.]+\s*(?:ريال|ر\.س|درهم|دولار|جنيه|sar|aed|usd|eur|gbp|egp|\$|€|£)?/giu, " ")
    .replace(/^(?:أبي|ابي|أبغى|ابغى|أريد|اريد|ابحث\s*(?:لي\s*)?عن|دور\s*لي\s*على|هات|اعطني|أعطني|عطني|بديل\s*(?:أرخص\s*)?(?:لـ|ل)?|بدائل\s*(?:أرخص\s*)?(?:لـ|ل)?|i\s+want|looking\s+for|find\s+(?:me\s+)?(?:cheaper\s+)?(?:alternatives?\s+(?:to|for)\s+)?)\s+/giu, "")
    .replace(/\s+/g, " ")
    .trim();

  const hasAr = hasArabicChars(sourceText);
  const msaAr = hasAr ? normalizeArabicColloquialToMsa(sourceText) : "";
  const det = translateArabicToEnglishDeterministic(sourceText);
  let cleanEnglish = det.english;
  let cleanArabicMsa = msaAr || sourceText;
  let isBroadGeneric = detectBroadGenericQuery(sourceText, cleanEnglish || sourceText);
  let subQueries = buildDeterministicSubQueries(
    cleanEnglish || sourceText,
    cleanArabicMsa,
    isBroadGeneric
  );

  // Fast optional AI enrichment ONLY when query had untranslated Arabic words (uncommon dialect/product)
  if (hasAr && (det.hadUntranslatedArabic || !cleanEnglish) && options?.aiClient && !options?.signal?.aborted) {
    try {
      const prompt = `Convert this Arabic shopping search query into clean Modern Standard Arabic, clean English retail keywords, and 4 diverse product sub-styles (if broad).
Query: "${sourceText.slice(0, 120)}"
Return ONLY compact JSON:
{"msaAr":"clean MSA Arabic","en":"clean English 2-5 words","broad":true,"sub":[{"ar":"Arabic title","en":"english 2-4 words"}]}`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1800);
      const onParentAbort = () => controller.abort();
      options.signal?.addEventListener("abort", onParentAbort, { once: true });

      try {
        const resp = await Promise.race([
          options.aiClient.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            },
          }),
          new Promise<never>((_, reject) => {
            controller.signal.addEventListener("abort", () => reject(new Error("Normalizer timeout")), {
              once: true,
            });
          }),
        ]);

        const txt = (resp.text || "").trim().replace(/^```json\s*|\s*```$/g, "");
        const firstB = txt.indexOf("{");
        const lastB = txt.lastIndexOf("}");
        if (firstB !== -1 && lastB > firstB) {
          const parsed = JSON.parse(txt.slice(firstB, lastB + 1));
          if (typeof parsed.en === "string" && parsed.en.trim() && !hasArabicChars(parsed.en)) {
            cleanEnglish = parsed.en.trim().slice(0, 80);
          }
          if (typeof parsed.msaAr === "string" && parsed.msaAr.trim()) {
            cleanArabicMsa = parsed.msaAr.trim().slice(0, 100);
          }
          if (typeof parsed.broad === "boolean") {
            isBroadGeneric = parsed.broad;
          }
          if (Array.isArray(parsed.sub) && parsed.sub.length > 0 && subQueries.length <= 1) {
            const aiSubs: StoreSubQuery[] = [];
            for (const s of parsed.sub.slice(0, 6)) {
              const en = typeof s?.en === "string" ? s.en.trim() : "";
              const ar = typeof s?.ar === "string" ? s.ar.trim() : "";
              if (en && !hasArabicChars(en) && ar) {
                aiSubs.push({
                  titleAr: ar.slice(0, 90),
                  titleEn: en.slice(0, 70),
                  searchKeyEn: en.slice(0, 60),
                  searchKeyAr: ar.slice(0, 70),
                  specialty: "general",
                });
              }
            }
            if (aiSubs.length > 0) {
              subQueries = aiSubs;
            }
          }
        }
      } finally {
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", onParentAbort);
      }
    } catch {
      // Silent fast fallback to deterministic normalization
    }
  }

  return {
    rawQuery: sourceText,
    cleanArabicMsa: cleanArabicMsa || sourceText,
    cleanEnglish: cleanEnglish || sourceText,
    hasArabic: hasAr,
    isBroadGeneric,
    subQueries,
  };
}

// Stores whose search endpoint supports Arabic cleanly when user language is Arabic
// (all other global / English-path / European stores receive English keywords!)
const ARABIC_SEARCH_CAPABLE_DOMAINS = new Set([
  "amazon.sa",
  "amazon.ae",
  "amazon.eg",
  "noon.com",
  "jarir.com",
  "extra.com",
  "namshi.com",
  "6thstreet.com",
  "sunandsandsports.com",
  "sssports.com",
  "centrepointstores.com",
  "maxfashion.com",
  "homecentre.com",
  "faces.sa",
  "faces.ae",
  "niceonesa.com",
  "goldenscent.com",
  "nahdionline.com",
  "saco.sa",
  "almanea.sa",
  "panda.sa",
  "danube.sa",
  "btech.com",
  "carrefourksa.com",
  "carrefouruae.com",
  "carrefourqatar.com",
  "carrefouregypt.com",
  "luluhypermarket.com",
  "vogacloset.com",
  "stylishop.com",
  "shein.com",
  "jumia.com.eg",
]);

const ARABIC_COUNTRY_CODES = new Set(["SA", "AE", "KW", "QA", "BH", "OM", "EG", "JO", "MA"]);

/**
 * Determines whether a store's search URL expects Arabic or English keywords.
 */
export function getStoreSearchLanguageMode(
  domain: string,
  countryCode: string = "US",
  uiLanguage: string = "English"
): "ar" | "en" {
  const d = (domain || "").toLowerCase().replace(/^www\./, "").trim();
  const cc = (countryCode || "US").toUpperCase();
  const isArabicUi = uiLanguage === "العربية";

  if (!isArabicUi) return "en";

  if (ARABIC_SEARCH_CAPABLE_DOMAINS.has(d)) {
    return "ar";
  }

  // Regional stores that support Arabic only in GCC/MENA storefronts
  if (
    ARABIC_COUNTRY_CODES.has(cc) &&
    (d === "ikea.com" ||
      d === "hm.com" ||
      d === "mango.com" ||
      d === "zara.com" ||
      d === "sephora.me" ||
      d === "bloomingdales.sa" ||
      d === "bloomingdales.ae" ||
      d === "footlocker.com.sa" ||
      d === "footlocker.ae" ||
      d === "footlocker.com.kw" ||
      d === "charleskeith.sa" ||
      d === "charleskeith.ae")
  ) {
    return "ar";
  }

  return "en";
}

/**
 * Adapts a search keyword string to match the target store's language capability:
 * - For English/Global stores: guarantees a clean English search string (never raw Arabic).
 * - For Arabic-capable stores: normalizes colloquial Arabic into clean MSA Arabic
 *   (while preserving specific English brand/model queries like "Nike Air Force 1").
 */
export function adaptSearchKeyForStoreLanguage(
  rawKey: string,
  domain: string,
  countryCode: string = "US",
  uiLanguage: string = "English",
  englishFallback?: string
): string {
  const key = (rawKey || "").replace(/\s+/g, " ").trim();
  const mode = getStoreSearchLanguageMode(domain, countryCode, uiLanguage);

  if (mode === "ar") {
    if (hasArabicChars(key)) {
      return normalizeArabicColloquialToMsa(key) || key;
    }
    return key || (englishFallback || "").trim();
  }

  // Store expects English / Latin keywords (never send Arabic script to foreign stores!)
  if (!hasArabicChars(key)) {
    return key || (englishFallback || "").trim();
  }

  const det = translateArabicToEnglishDeterministic(key);
  if (det.english && !det.hadUntranslatedArabic) {
    return det.english;
  }

  if (englishFallback && !hasArabicChars(englishFallback)) {
    return englishFallback.trim();
  }

  return det.english || "popular products";
}
