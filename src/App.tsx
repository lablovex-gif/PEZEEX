/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, memo } from "react";
import { 
  ShoppingBag, 
  Menu, 
  Search, 
  Mail, 
  Phone, 
  Info, 
  Languages, 
  ExternalLink,
  Loader2,
  ChevronLeft,
  Instagram,
  MousePointerClick,
  History,
  Trash2,
  ShoppingCart,
  Store,
  Tag,
  Sparkles,
  Share2,
  Moon, 
  Sun, 
  Pin, 
  Heart,
  ShieldAlert,
  ShieldCheck,
  FileText,
  Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetTrigger,
  SheetClose
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getProductAlternativesStream, ProductAlternative, ProductsResponse } from "./services/geminiService";
import { motion, AnimatePresence } from "motion/react";
import { installTranslations } from "./lib/installTranslations";
import { LegalDocumentType, legalMenuTranslations } from "./lib/legalContent";
import { LegalPage } from "./components/LegalPage";
import { InfoPage } from "./components/InfoPage";
import { bindWebMcpUiHandlers, registerWebMcpTools } from "./lib/webmcp";

const RedditIcon = ({ size = 24 }: { size?: number }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="none"
  >
    <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/>
  </svg>
);

const loadingMessages: Record<string, string[]> = {
  "العربية": [
    "جاري البحث عن أفضل البدائل...",
    "نجهّز أفضل الخيارات...",
    "لحظات وستجد ما يناسبك...",
    "نبحث بين مختلف المتاجر...",
    "الذكاء الاصطناعي يحلل النتائج...",
    "نبحث عن أفضل العروض والخصومات..."
  ],
  "English": [
    "Searching for the best alternatives...",
    "Preparing the best options...",
    "Just a moment, finding what suits you...",
    "Searching across various stores...",
    "AI is analyzing the results...",
    "Searching for the best deals and discounts..."
  ],
  "हिन्दी": [
    "सर्वोत्तम विकल्पों की खोज की जा रही है...",
    "सर्वोत्तम विकल्प तैयार किए जा रहे हैं...",
    "बस एक क्षण, आपके लिए सही विकल्प ढूंढ रहे हैं...",
    "विभिन्न स्टोरों में खोज की जा रही है...",
    "एआई परिणामों का विश्लेषण कर रहा है...",
    "सर्वोत्तम सौदों और छूटों की खोज की जा रही है..."
  ],
  "中文 (普通话)": [
    "正在寻找最佳替代品...",
    "正在准备最佳选择...",
    "请稍等，正在为您寻找合适的商品...",
    "正在各大商店中搜寻...",
    "人工智能正在分析结果...",
    "正在寻找最佳优惠和折扣..."
  ],
  "Español": [
    "Buscando las mejores alternativas...",
    "Preparando las mejores opciones...",
    "Solo un momento, encontrando lo que mejor se adapte a ti...",
    "Buscando en varias tiendas...",
    "La IA está analizando los resultados...",
    "Buscando las mejores ofertas y descuentos..."
  ],
  "Français": [
    "Recherche des meilleures alternatives...",
    "Préparation des meilleures options...",
    "Un instant, nous trouvons ce qui vous convient...",
    "Recherche dans différents magasins...",
    "L'IA analyse les résultats...",
    "Recherche des meilleures offres et réductions..."
  ],
  "Português": [
    "Procurando as melhores alternativas...",
    "Preparando as melhores opções...",
    "Só um momento, encontrando o que melhor se adapta a você...",
    "Pesquisando em várias lojas...",
    "A IA está analisando os resultados...",
    "Procurando as melhores ofertas e descontos..."
  ],
  "Deutsch": [
    "Suche nach den besten Alternativen...",
    "Die besten Optionen werden vorbereitet...",
    "Einen Moment, wir finden das Richtige für Sie...",
    "Suche in verschiedenen Geschäften...",
    "KI analysiert die Ergebnisse...",
    "Suche nach den besten Angeboten und Rabatten..."
  ],
  "日本語": [
    "最適な代替品を検索中...",
    "最適な選択肢を準備中...",
    "少々お待ちください。あなたにぴったりのものをお探ししています...",
    "さまざまな店舗から検索中...",
    "AIが結果を分析中...",
    "最高のセールや割引を検索中..."
  ],
  "Русский": [
    "Поиск лучших альтернатив...",
    "Подготовка лучших вариантов...",
    "Один момент, подбираем подходящее для вас...",
    "Ищем по разным магазинам...",
    "ИИ анализирует результаты...",
    "Ищем лучшие предложения и скидки..."
  ],
  "اردو": [
    "بہترین متبادل تلاش کیے جا رہے ہیں...",
    "بہترین اختیارات تیار کیے جا رہے ہیں...",
    "بس ایک لمحہ، آپ کے لیے موزوں ترین چیز تلاش کر رہے ہیں...",
    "مختلف اسٹورز میں تلاش کیا جا رہا ہے...",
    "مصنوعی ذہانت نتائج کا تجزیہ کر رہی ہے...",
    "بہترین ڈیلز اور ڈسکاؤنٹس تلاش کیے جا رہے ہیں..."
  ],
  "Türkçe": [
    "En iyi alternatifler aranıyor...",
    "En iyi seçenekler hazırlanıyor...",
    "Birazdan size en uygun olanı bulacağız...",
    "Çeşitli mağazalarda aranıyor...",
    "Yapay zeka sonuçları analiz ediyor...",
    "En iyi kampanya ve indirimler aranıyor..."
  ],
  "Italiano": [
    "Ricerca delle migliori alternative...",
    "Preparazione delle migliori opzioni...",
    "Un attimo, stiamo trovando quello che fa per te...",
    "Ricerca in vari negozi...",
    "L'IA sta analizzando i risultati...",
    "Ricerca delle migliori offerte e sconti..."
  ],
  "한국어": [
    "최고의 대안을 찾는 중...",
    "최상의 옵션을 준비하는 중...",
    "잠시만 기다려 주세요. 귀하에게 맞는 최적의 제품을 찾는 중입니다...",
    "다양한 매장에서 검색 중...",
    "AI가 결과를 분석하는 중...",
    "최고의 딜과 할인 혜택을 찾는 중..."
  ],
  "فارسی": [
    "در حال جستجو برای بهترین جایگزین‌ها...",
    "آماده‌سازی بهترین گزینه‌ها...",
    "لحظاتی دیگر، آنچه مناسب شماست را پیدا می‌کنیم...",
    "در حال جستجو در میان فروشگاه‌های مختلف...",
    "هوش مصنوعی در حال تحلیل نتایج است...",
    "در حال جستجو برای بهترین پیشنهادها و تخفیف‌ها..."
  ],
  "Nederlands": [
    "Zoeken naar de beste alternatieven...",
    "De beste opties voorbereiden...",
    "Een ogenblik geduld, we zoeken wat het beste bij u past...",
    "Zoeken in verschillende winkels...",
    "AI analyseert de resultaten...",
    "Zoeken naar de beste deals en kortingen..."
  ],
  "Polski": [
    "Szukanie najlepszych alternatyw...",
    "Przygotowywanie najlepszych opcji...",
    "Chwileczkę, znajdujemy to, co najbardziej Ci odpowiada...",
    "Przeszukiwanie różnych sklepów...",
    "Sztuczna inteligencja analizuje wyniki...",
    "Szukanie najlepszych okazji i rabatów..."
  ],
  "Srpski": [
    "Traženje najboljih alternativa...",
    "Priprema najboljih opcija...",
    "Samo trenutak, pronalazimo ono što vam najbolje odgovara...",
    "Pretraga kroz različite prodavnice...",
    "Veštačka inteligencija analizira rezultate...",
    "Traženje najboljih ponuda i popusta..."
  ],
  "Svenska": [
    "Söker efter de bästa alternativen...",
    "Förbereder de bästa alternativen för dig...",
    "Ett ögonblick, vi hittar det som passar dig bäst...",
    "Söker i olika butiker...",
    "AI analyserar resultaten...",
    "Söker efter de bästa erbjudandena och rabatterna..."
  ],
  "Čeština": [
    "Hledání nejlepších alternativ...",
    "Příprava nejlepších možností pro vás...",
    "Chvilku strpení, hledáme to nejvhodnější pro vás...",
    "Vyhledávání v různých obchodech...",
    "Umělá inteligence analyzuje výsledky...",
    "Hledání nejlepších nabídek a slev..."
  ],
  "Dansk": [
    "Søger efter de bedste alternativer...",
    "Forbereder de bedste muligheder til dig...",
    "Et øjeblik, vi finder det der passer dig bedst...",
    "Søger på tværs af forskellige butikker...",
    "AI analyserer resultaterne...",
    "Søger efter de bedste tilbud og rabatter..."
  ],
  "Norsk": [
    "Søker etter de beste alternativene...",
    "Klargjør de beste alternativene for deg...",
    "Et øyeblikk, vi finner det som passer deg best...",
    "Søker i ulike butikker...",
    "AI analyserer resultatene...",
    "Søker etter de beste tilbudene og rabattene..."
  ],
  "Suomi": [
    "Etsitään parhaita vaihtoehtoja...",
    "Valmistellaan parhaita vaihtoehtoja sinulle...",
    "Hetkinen, etsimme sinulle parhaiten sopivia tuotteita...",
    "Etsitään eri kaupoista...",
    "Tekoäly analysoi tuloksia...",
    "Etsitään parhaita tarjouksia ja alennuksia..."
  ],
  "Ελληνικά": [
    "Αναζήτηση των καλύτερων εναλλακτικών...",
    "Προετοιμασία των καλύτερων επιλογών για εσάς...",
    "Μια στιγμή, βρίσκουμε ό,τι σας ταιριάζει καλύτερα...",
    "Αναζήτηση σε διάφορα καταστήματα...",
    "Η τεχνητή νοημοσύνη αναλύει τα αποτελέσματα...",
    "Αναζήτηση για τις καλύτερες προσφορές και εκπτώσεις..."
  ],
  "Magyar": [
    "A legjobb alternatívák keresése...",
    "A legjobb lehetőségek előkészítése az Ön számára...",
    "Egy pillanat, megkeressük a legmegfelelőbb ajánlatokat...",
    "Keresés a különböző üzletekben...",
    "A mesterséges intelligencia elemzi az eredményeket...",
    "A legjobb ajánlatok és kedvezmények felkutatása..."
  ],
  "Română": [
    "Căutăm cele mai bune alternative...",
    "Pregătim cele mai bune opțiuni pentru dvs...",
    "Un moment, găsim ce vi se potrivește cel mai bine...",
    "Căutare în diverse magazine...",
    "Inteligența artificială analizează rezultatele...",
    "Căutăm cele mai bune oferte și reduceri..."
  ],
  "Українська": [
    "Пошук найкращих альтернатив...",
    "Підготовка найкращих варіантів для вас...",
    "Зачекайте хвилинку, ми підбираємо те, що вам найкраще підходить...",
    "Пошук у різних магазинах...",
    "Штучний інтелект аналізує результати...",
    "Пошук найкращих пропозицій та знижок..."
  ],
  "Български": [
    "Търсене на най-добрите алтернативи...",
    "Подготовка на най-добрите опции за вас...",
    "Един момент, намираме най-подходящото за вас...",
    "Търсене в различни магазини...",
    "Изкуственият интелект анализира резултатите...",
    "Търсене на най-добрите оферти и отстъпки..."
  ],
  "Hrvatski": [
    "Traženje najboljih alternativa...",
    "Priprema najboljih opcija za vas...",
    "Samo trenutak, pronalazimo ono što vam najbolje odgovara...",
    "Pretraživanje raznih trgovina...",
    "Umjetna inteligencija analizira rezultate...",
    "Traženje najboljih ponuda i popusta..."
  ],
  "Slovenčina": [
    "Hľadanie najlepších alternatív...",
    "Príprava najlepších možností pre vás...",
    "Chvíľočku, hľadáme to najvhodnejšie pre vás...",
    "Vyhľadávanie v rôznych obchodoch...",
    "Umelá inteligencia analyzuje výsledky...",
    "Hľadanie najlepších ponúk a zliav..."
  ],
  "Lietuvių": [
    "Ieškoma geriausių alternatyvų...",
    "Ruošiamos geriausios parinktys jums...",
    "Akimirką, ieškome to, kas jums tinka labiausiai...",
    "Paieška įvairiose parduotuvėse...",
    "Dirbtinis intelektas analizuoja rezultatus...",
    "Ieškoma geriausių pasiūlymų ir nuolaidų..."
  ],
  "Slovenščina": [
    "Iskanje najboljših alternativ...",
    "Priprava najboljših možnosti za vas...",
    "Trenutek, iščemo tisto, kar vam najbolj ustreza...",
    "Iskanje po različnih trgovinah...",
    "Umetna inteligenca analizira rezultate...",
    "Iskanje najboljših ponudb in popustov..."
  ],
  "Latviešu": [
    "Labāko alternatīvu meklēšana...",
    "Labāko iespēju sagatavošana jums...",
    "Mirklīti, mēs atrodam to, kas jums der vislabāk...",
    "Meklēšana dažādos veikalos...",
    "Mākslīgais intelekts analizē rezultātus...",
    "Labāko piedāvājumu un atlaižu meklēšana..."
  ],
  "Eesti": [
    "Parimate alternatiivide otsimine...",
    "Teile parimate valikute ettevalmistamine...",
    "Üks hetk, leiame teile kõige sobivamad variandid...",
    "Otsing erinevates poodides...",
    "Tehisintellekt analüüsib tulemusi...",
    "Parimate pakkumiste ja allahindluste otsimine..."
  ],
  "Shqip": [
    "Po kërkohen alternativat më të mira...",
    "Po përgatiten opsionet më të mira për ju...",
    "Një moment, po gjejmë atë që ju përshtatet më së miri...",
    "Kërkim nëpër dyqane të ndryshme...",
    "Inteligjenca artificiale po analizon rezultatet...",
    "Po kërkohen ofertat dhe zbritjet më të mira..."
  ],
  "Bosanski": [
    "Traženje najboljih alternativa...",
    "Priprema najboljih opcija za vas...",
    "Samo trenutak, pronalazimo ono što vam najbolje odgovara...",
    "Pretraživanje raznih trgovina...",
    "Vještačka inteligencija analizira rezultate...",
    "Traženje najboljih ponuda i popusta..."
  ],
  "Íslenska": [
    "Leitum að bestu valkostunum...",
    "Undirbúum bestu valkostina fyrir þig...",
    "Augnablik, finnum það sem hentar þér best...",
    "Leitað í ýmsum verslunum...",
    "Gervigreind greinir niðurstöðurnar...",
    "Leitum að bestu tilboðunum og afsláttunum..."
  ]
};

const translations: any = {
  "العربية": {
    searchHistory: "سجل البحث", clearHistory: "مسح السجل", emptyHistory: "السجل فارغ",
    dashboard: "لوحة التحكم",
    dir: "rtl",
    welcome: "كيف يمكنني مساعدتك اليوم؟",
    description: "أدخل اسم أي منتج أو شارك رابطه، وسأجد لك أفضل البدائل خلال ثوانٍ معدودة.",
    placeholder: "اكتب اسم المنتج أو الصق رابطاً هنا...",
    search: "ابحث",
    searching: "جاري البحث عن أفضل البدائل...",
    generatingResponse: "جاري توليد الرد...",
    install: "تثبيت الموقع",
    installDesc: "أضف الموقع إلى شاشتك الرئيسية للتوفير عند التسوق",
    menu: "القائمة",
    contact: "طرق التواصل",
    shareWebsite: "مشاركة الموقع",
    changeLang: "تغيير اللغة",
    about: "تعريف بالموقع",
    back: "العودة للقائمة الرئيسية",
    support: "الدعم",
    chooseLang: "اختر اللغة",
    aboutTitle: "عن pezeex",
    aboutContent: "لا تدفع أكثر مما ينبغي. يساعدك Pezeex باستخدام الذكاء الاصطناعي في العثور على بدائل مشابهة وأقل سعرًا للمنتجات التي تعجبك، لتوفّر أموالك مع كل عملية شراء.",
    instagram: "انستقرام", reddit: "ريديت",
    email: "البريد الإلكتروني",
    similarity: "تشابه",
    viewProduct: "عرض المنتج",
    aiDisclaimer: "قد يخطئ الذكاء الاصطناعي أحياناً، يرجى التحقق من الأسعار والشحن قبل الشراء",
    aiSuggestions: "pezeex",
    noResults: "لم نجد بدائل لهذا المنتج حالياً، جرب البحث عن شيء آخر.",
    temuOffers: "عروض تيمو المميزة",
    copied: "تم نسخ كلمة البحث! الصقها في الموقع",
    checkPrice: "تحقق من السعر في بلدك",
    iosInstall: "للتثبيت على iPhone",
    iosStep1: "اضغط على زر المشاركة",
    iosStep2: "اختر 'إضافة إلى الصفحة الرئيسية'",
    iosSafariTip: "ملاحظة: إذا لم تجد الخيار، يرجى فتح الموقع عبر متصفح سفاري (Safari).",
    introTitle: "وفّر آلاف الدولارات سنوياً مع pezeex!",
    introDesc: "لا تدفع أكثر مما ينبغي. يساعدك Pezeex باستخدام الذكاء الاصطناعي في العثور على بدائل مشابهة وأقل سعرًا للمنتجات التي تعجبك، لتوفّر أموالك مع كل عملية شراء.",
    introOk: "حسناً، فهمت",
    introDontShow: "لا تظهر هذه الرسالة مرة أخرى",
    limitReachedTitle: "تنبيه حد البحث اليومي",
    limitReached: "لقد وصلت إلى الحد المسموح به لعمليات البحث (25 عملية بحث). يرجى المحاولة لاحقاً.",
    limitResetNote: "يتجدد الرصيد تلقائياً كل يوم جديد.",
    dailyLimitRemaining: "عملية بحث متبقية اليوم",
    dailyLimitExceededShort: "تم استنفاد الحد المسموح به اليوم (25 بحثاً)"
  },
  "English": {
    searchHistory: "Search History", clearHistory: "Clear History", emptyHistory: "History is empty",
    dashboard: "Dashboard",
    dir: "ltr",
    welcome: "How can I help you today?",
    description: "Enter any product name or share its link, and I will find the best alternatives for you in just a few seconds.",
    placeholder: "Type product name or paste a link here...",
    search: "Search",
    searching: "Searching for the best alternatives...",
    generatingResponse: "Generating response...",
    install: "Install App",
    installDesc: "Add to home screen to save money when shopping",
    menu: "Menu",
    contact: "Contact Us",
    shareWebsite: "Share Website",
    changeLang: "Change Language",
    about: "About Us",
    back: "Back to Main Menu",
    support: "Support",
    chooseLang: "Choose Language",
    aboutTitle: "About pezeex",
    aboutContent: "Don't pay more than you should. Pezeex uses AI to help you find similar, lower-priced alternatives to the products you love, saving you money on every purchase.",
    instagram: "Instagram", reddit: "Reddit",
    email: "Email",
    similarity: "Similarity",
    viewProduct: "View Product",
    aiDisclaimer: "AI may make mistakes, please verify prices and links before purchasing.",
    aiSuggestions: "pezeex",
    noResults: "No alternatives found for this product, try searching for something else.",
    checkPrice: "Check local price",
    iosInstall: "Install on iPhone",
    iosStep1: "Tap the Share button",
    iosStep2: "Select 'Add to Home Screen'",
    iosSafariTip: "Note: If you don't see this option, please open the website in the Safari browser.",
    introTitle: "Save Thousands of Dollars Annually with pezeex!",
    introDesc: "Don't pay more than you should. Pezeex uses AI to help you find similar, lower-priced alternatives to the products you love, saving you money on every purchase.",
    introOk: "Okay, I got it",
    introDontShow: "Do not show this message again",
    limitReachedTitle: "Daily Search Limit Reached",
    limitReached: "You have reached the allowed daily search limit (25 searches). Please try again later.",
    limitResetNote: "Your search quota renews automatically every new day.",
    dailyLimitRemaining: "searches left today",
    dailyLimitExceededShort: "Daily limit reached (25 searches)"
  },
  "हिन्दी": {
    searchHistory: "खोज इतिहास", clearHistory: "इतिहास मिटाएं", emptyHistory: "इतिहास खाली है",
    dashboard: "डैशबोर्ड",
    dir: "ltr",
    welcome: "आज मैं आपकी क्या मदद कर सकता हूँ?",
    description: "किसी भी उत्पाद का नाम दर्ज करें या उसका लिंक साझा करें, और मैं कुछ ही सेकंड में आपके लिए सर्वोत्तम विकल्प खोज लूंगा।",
    placeholder: "उत्पाद का नाम यहाँ लिखें...",
    search: "खोजें",
    searching: "सर्वोत्तम विकल्पों की खोज की जा रही है...",
    generatingResponse: "जवाब तैयार किया जा रहा है...",
    menu: "मेनू",
    contact: "संपर्क करें",
    shareWebsite: "वेबसाइट साझा करें",
    changeLang: "भाषा बदलें",
    about: "हमारे बारे में",
    back: "मुख्य मेनू पर वापस जाएँ",
    support: "समर्थन",
    chooseLang: "भाषा चुनें",
    aboutTitle: "pezeex के बारे में",
    aboutContent: "जितना होना चाहिए उससे अधिक भुगतान न करें। Pezeex AI की मदद से आपके पसंदीदा उत्पादों के समान और कम कीमत वाले विकल्प खोजने में आपकी सहायता करता है, जिससे हर खरीदारी पर आपके पैसे बचते हैं।",
    instagram: "इंस्टाग्राम", reddit: "रेडिट",
    email: "ईमेल",
    similarity: "समानता",
    viewProduct: "उत्पाद देखें",
    aiDisclaimer: "AI गलतियाँ कर सकता है, कृपया खरीदने से पहले कीमतों और लिंक की पुष्टि करें।",
    aiSuggestions: "pezeex स्मार्ट सुझाव",
    noResults: "इस उत्पाद के लिए कोई विकल्प नहीं मिला, कुछ और खोजने का प्रयास करें।",
    install: "ऐप इंस्टॉल करें",
    installDesc: "खरीदारी करते समय पैसे बचाने के लिए होम स्क्रीन पर जोड़ें",
    introTitle: "pezeex के साथ सालाना हजारों डॉलर बचाएं!",
    introDesc: "जितना होना चाहिए उससे अधिक भुगतान न करें। Pezeex AI की मदद से आपके पसंदीदा उत्पादों के समान और कम कीमत वाले विकल्प खोजने में आपकी सहायता करता है, जिससे हर खरीदारी पर आपके पैसे बचते हैं।",
    introOk: "ठीक है, मैं समझ गया",
    introDontShow: "यह संदेश दोबारा न दिखाएं"
  },
  "中文 (普通话)": {
    dir: "ltr",
    welcome: "今天我能为您提供什么帮助？",
    description: "输入任何产品名称或分享其链接，我将在几秒钟内为您找到最佳替代品。",
    placeholder: "在此输入产品名称...",
    search: "搜索",
    searching: "正在寻找最佳替代品...",
    generatingResponse: "正在生成回复...",
    menu: "菜单",
    contact: "联系我们",
    shareWebsite: "分享网站",
    changeLang: "更改语言",
    about: "关于我们",
    support: "支持",
    chooseLang: "选择语言",
    aboutTitle: "关于 pezeex",
    aboutContent: "无需支付过高价格。Pezeex 利用人工智能帮您找到心仪商品的相似平价替代品，让您的每一次购物都能省钱。",
    instagram: "Instagram", reddit: "Reddit",
    email: "电子邮件",
    similarity: "相似度",
    viewProduct: "查看产品",
    aiDisclaimer: "AI 可能会犯错，请在购买前核实价格和链接。",
    aiSuggestions: "pezeex",
    noResults: "未找到该产品的替代品，请尝试搜索其他内容。",
    install: "安装应用",
    installDesc: "添加到主屏幕，在购物时节省资金",
    introTitle: "使用 pezeex 每年节省数千美元！",
    introDesc: "无需支付过高价格。Pezeex 利用人工智能帮您找到心仪商品的相似平价替代品，让您的每一次购物都能省钱。",
    introOk: "好的，我知道了",
    introDontShow: "不再显示此消息"
  },
  "Español": {
    searchHistory: "Historial de búsqueda", clearHistory: "Borrar historial", emptyHistory: "El historial está vacío",
    dashboard: "Panel de control",
    dir: "ltr",
    welcome: "¿Cómo puedo ayudarte hoy?",
    description: "Introduce el nombre de cualquier producto o comparte su enlace, y encontraré las mejores alternativas para ti en solo unos segundos.",
    placeholder: "Escribe el nombre del producto aquí...",
    search: "Buscar",
    searching: "Buscando las mejores alternativas...",
    generatingResponse: "Generando respuesta...",
    menu: "Menú",
    contact: "Contáctanos",
    shareWebsite: "Compartir sitio web",
    changeLang: "Cambiar idioma",
    about: "Sobre nosotros",
    support: "Soporte",
    chooseLang: "Elegir idioma",
    aboutTitle: "Sobre pezeex",
    aboutContent: "No pagues de más. Pezeex utiliza IA para ayudarte a encontrar alternativas similares y a menor precio de los productos que te gustan, ahorrándote dinero en cada compra.",
    instagram: "Instagram", reddit: "Reddit",
    email: "Correo electrónico",
    similarity: "Similitud",
    viewProduct: "Ver producto",
    aiDisclaimer: "La IA puede cometer errores, verifica los precios y enlaces antes de comprar.",
    aiSuggestions: "pezeex",
    noResults: "No se encontraron alternativas para este producto, intenta buscar otra cosa.",
    install: "Instalar aplicación",
    installDesc: "Añadir a la pantalla de inicio para ahorrar al comprar",
    introTitle: "¡Ahorre miles de dólares anualmente con pezeex!",
    introDesc: "No pagues de más. Pezeex utiliza IA para ayudarte a encontrar alternativas similares y a menor precio de los productos que te gustan, ahorrándote dinero en cada compra.",
    introOk: "De acuerdo, lo entiendo",
    introDontShow: "No volver a mostrar este mensaje"
  },
  "Français": {
    searchHistory: "Historique de recherche", clearHistory: "Effacer l'historique", emptyHistory: "L'historique est vide",
    dashboard: "Tableau de bord",
    dir: "ltr",
    welcome: "Comment puis-je vous aider aujourd'hui ?",
    description: "Entrez le nom d'un produit ou partagez son lien, et je trouverai les meilleures alternatives pour vous en quelques secondes.",
    placeholder: "Tapez le nom du produit ici...",
    search: "Rechercher",
    searching: "Recherche des meilleures alternatives...",
    generatingResponse: "Génération de la réponse...",
    menu: "Menu",
    contact: "Contactez-nous",
    shareWebsite: "Partager le site",
    changeLang: "Changer de langue",
    about: "À propos de nous",
    support: "Support",
    chooseLang: "Choisir la langue",
    aboutTitle: "À propos de pezeex",
    aboutContent: "Ne payez pas plus que nécessaire. Pezeex utilise l'IA pour vous aider à trouver des alternatives similaires et moins chères aux produits que vous aimez, vous faisant économiser sur chaque achat.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-mail",
    similarity: "Similitude",
    viewProduct: "Voir le produit",
    aiDisclaimer: "L'IA peut faire des erreurs, veuillez vérifier les prix et les liens avant d'acheter.",
    aiSuggestions: "pezeex",
    noResults: "Aucune alternative trouvée pour ce produit, essayez de rechercher autre chose.",
    temuOffers: "Offres spéciales Temu",
    install: "Installer l'application",
    installDesc: "Ajouter à l'écran d'accueil pour économiser lors de vos achats",
    introTitle: "Économisez des milliers de dollars par an avec pezeex !",
    introDesc: "Ne payez pas plus que nécessaire. Pezeex utilise l'IA pour vous aider à trouver des alternatives similaires et moins chères aux produits que vous aimez, vous faisant économiser sur chaque achat.",
    introOk: "D'accord, j'ai compris",
    introDontShow: "Ne plus afficher ce message"
  },
  "Português": {
    searchHistory: "Histórico de pesquisa", clearHistory: "Limpar histórico", emptyHistory: "O histórico está vazio",
    dashboard: "Painel de controle",
    dir: "ltr",
    welcome: "Como posso ajudar você hoje?",
    description: "Digite o nome de qualquer produto ou compartilhe o link, e encontrarei as melhores alternativas para você em apenas alguns segundos.",
    placeholder: "Digite o nome do produto aqui...",
    search: "Buscar",
    searching: "Procurando as melhores alternativas...",
    generatingResponse: "Gerando resposta...",
    menu: "Menu",
    contact: "Contate-nos",
    shareWebsite: "Compartilhar site",
    changeLang: "Alterar idioma",
    about: "Sobre nós",
    support: "Suporte",
    chooseLang: "Escolher idioma",
    aboutTitle: "Sobre o pezeex",
    aboutContent: "Não pague mais do que deveria. O Pezeex usa IA para ajudar você a encontrar alternativas semelhantes e mais baratas para os produtos que você adora, economizando dinheiro em cada compra.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-mail",
    similarity: "Semelhança",
    viewProduct: "Ver produto",
    aiDisclaimer: "A IA pode cometer erros, verifique preços e links antes de comprar.",
    aiSuggestions: "pezeex",
    noResults: "Nenhuma alternativa encontrada para este produto, tente pesquisar outra coisa.",
    temuOffers: "Ofertas especiais Temu",
    install: "Instalar aplicativo",
    installDesc: "Adicione à tela inicial para economizar ao fazer compras",
    introTitle: "Economize milhares de dólares anualmente com o pezeex!",
    introDesc: "Não pague mais do que deveria. O Pezeex usa IA para ajudar você a encontrar alternativas semelhantes e mais baratas para os produtos que você adora, economizando dinheiro em cada compra.",
    introOk: "Ok, entendi",
    introDontShow: "Não mostrar esta mensagem novamente"
  },
  "Deutsch": {
    searchHistory: "Suchverlauf", clearHistory: "Verlauf löschen", emptyHistory: "Verlauf ist leer",
    dashboard: "Dashboard",
    dir: "ltr",
    welcome: "Wie kann ich Ihnen heute helfen?",
    description: "Geben Sie einen Produktnamen ein oder teilen Sie den Link, und ich finde in nur wenigen Sekunden die besten Alternativen für Sie.",
    placeholder: "Produktnamen hier eingeben...",
    search: "Suche",
    searching: "Suche nach den besten Alternativen...",
    generatingResponse: "Antwort wird generiert...",
    menu: "Menü",
    contact: "Kontaktieren Sie uns",
    shareWebsite: "Webseite teilen",
    changeLang: "Sprache ändern",
    about: "Über uns",
    support: "Unterstützung",
    chooseLang: "Sprache wählen",
    aboutTitle: "Über pezeex",
    aboutContent: "Zahlen Sie nicht mehr als nötig. Pezeex hilft Ihnen mithilfe von KI, ähnliche und günstigere Alternativen zu Ihren Lieblingsprodukten zu finden, damit Sie bei jedem Einkauf Geld sparen.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-Mail",
    similarity: "Ähnlichkeit",
    viewProduct: "Produkt ansehen",
    aiDisclaimer: "KI kann Fehler machen, bitte prüfen Sie Preise und Links vor dem Kauf.",
    aiSuggestions: "pezeex",
    noResults: "Keine Alternativen für dieses Produkt gefunden, versuchen Sie es mit einer anderen Suche.",
    temuOffers: "Temu Sonderangebote",
    install: "App installieren",
    installDesc: "Zum Startbildschirm hinzufügen, um beim Einkaufen Geld zu sparen",
    introTitle: "Sparen Sie jährlich Tausende von Dollar mit pezeex!",
    introDesc: "Zahlen Sie nicht mehr als nötig. Pezeex hilft Ihnen mithilfe von KI, ähnliche und günstigere Alternativen zu Ihren Lieblingsprodukten zu finden, damit Sie bei jedem Einkauf Geld sparen.",
    introOk: "Okay, ich habe verstanden",
    introDontShow: "Diese Nachricht nicht mehr anzeigen"
  },
  "日本語": {
    searchHistory: "検索履歴", clearHistory: "履歴をクリア", emptyHistory: "履歴は空です",
    dashboard: "ダッシュボード",
    dir: "ltr",
    welcome: "今日はどのようなお手伝いができますか？",
    description: "商品の名前を入力するかリンクを共有してください。わずか数秒で最適な代替品をお探しします。",
    placeholder: "製品名をここに入力...",
    search: "検索",
    searching: "最適な代替品を検索中...",
    generatingResponse: "応答を生成中...",
    menu: "メニュー",
    contact: "お問い合わせ",
    shareWebsite: "ウェブサイトを共有",
    changeLang: "言語を変更",
    about: "私たちについて",
    support: "サポート",
    chooseLang: "言語を選択",
    aboutTitle: "pezeexについて",
    aboutContent: "余計なお金を払う必要はありません。PezeexはAIを活用して、お気に入りの商品に似たより手頃な代替品を見つけ、購入のたびに節約をサポートします。",
    instagram: "Instagram", reddit: "Reddit",
    email: "メール",
    similarity: "類似度",
    viewProduct: "製品を見る",
    aiDisclaimer: "AIは間違いを犯す可能性があります。購入前に価格とリンクを確認してください。",
    aiSuggestions: "pezeex",
    noResults: "この製品の代替品は見つかりませんでした。別のキーワードで検索してください。",
    install: "アプリをインストール",
    installDesc: "ホーム画面に追加して、ショッピング中にお得に節約",
    introTitle: "pezeexで年間数千ドルを節約しましょう！",
    introDesc: "余計なお金を払う必要はありません。PezeexはAIを活用して、お気に入りの商品に似たより手頃な代替品を見つけ、購入のたびに節約をサポートします。",
    introOk: "はい、わかりました",
    introDontShow: "このメッセージを再度表示しない"
  },
  "Русский": {
    searchHistory: "История поиска", clearHistory: "Очистить историю", emptyHistory: "История пуста",
    dashboard: "Панель управления",
    dir: "ltr",
    welcome: "Чем я могу помочь вам сегодня?",
    description: "Введите название любого товара или поделитесь ссылкой, и я найду для вас лучшие альтернативы всего за несколько секунд.",
    placeholder: "Введите название товара здесь...",
    search: "Поиск",
    searching: "Поиск лучших альтернатив...",
    generatingResponse: "Создание ответа...",
    menu: "Меню",
    contact: "Связаться с нами",
    shareWebsite: "Поделиться сайтом",
    changeLang: "Изменить язык",
    about: "О нас",
    support: "Поддержка",
    chooseLang: "Выберите язык",
    aboutTitle: "О pezeex",
    aboutContent: "Не переплачивайте. Pezeex с помощью искусственного интеллекта помогает находить похожие и более доступные альтернативы понравившимся товарам, экономя ваши деньги с каждой покупкой.",
    instagram: "Instagram", reddit: "Reddit",
    email: "Электронная почта",
    similarity: "Сходство",
    viewProduct: "Посмотреть товар",
    aiDisclaimer: "ИИ может совершать ошибки, пожалуйста, проверяйте цены и ссылки перед покупкой.",
    aiSuggestions: "pezeex",
    noResults: "Альтернатив для этого товара не найдено, попробуйте поискать что-то другое.",
    temuOffers: "Специальные предложения Temu",
    install: "Установить приложение",
    installDesc: "Добавьте на главный экран, чтобы экономить при покупках",
    introTitle: "Экономьте тысячи долларов в год с pezeex!",
    introDesc: "Не переплачивайте. Pezeex с помощью искусственного интеллекта помогает находить похожие и более доступные альтернативы понравившимся товарам, экономя ваши деньги с каждой покупкой.",
    introOk: "Хорошо, понятно",
    introDontShow: "Больше не показывать это сообщение"
  },
  "اردو": {
    searchHistory: "تلاش کی تاریخ", clearHistory: "تاریخ صاف کریں", emptyHistory: "تاریخ خالی ہے",
    dashboard: "ڈیش بورڈ",
    dir: "rtl",
    welcome: "آج میں آپ کی کیا مدد کر سکتا ہوں؟",
    description: "کسی بھی پروڈکٹ کا نام درج کریں یا اس کا لنک شیئر کریں، اور میں چند ہی سیکنڈز میں آپ کے لیے بہترین متبادل تلاش کر لوں گا۔",
    placeholder: "پروڈکٹ کا نام یہاں لکھیں...",
    search: "تلاش کریں",
    searching: "بہترین متبادل تلاش کیے جا رہے ہیں...",
    generatingResponse: "جواب تیار کیا جا رہا ہے...",
    menu: "مینو",
    contact: "ہم سے رابطہ کریں",
    shareWebsite: "ویب سائٹ شیئر کریں",
    changeLang: "زبان تبدیل کریں",
    about: "ہمارے بارے میں",
    support: "سپورٹ",
    chooseLang: "زبان منتخب کریں",
    aboutTitle: "pezeex کے بارے میں",
    aboutContent: "ضرورت سے زیادہ قیمت ادا نہ کریں۔ Pezeex مصنوعی ذہانت (AI) کی مدد سے آپ کی پسندیدہ مصنوعات کے سستے اور ملتے جلتے متبادل تلاش کرنے میں مدد کرتا ہے، تاکہ ہر خریداری پر آپ کے پیسے بچ سکیں۔",
    instagram: "انسٹاگرام", reddit: "ریڈٹ",
    email: "ای میل",
    similarity: "مشابہت",
    viewProduct: "پروڈکٹ دیکھیں",
    aiDisclaimer: "AI غلطیاں کر سکتا ہے، براہ کرم خریدنے سے پہلے قیمتوں اور لنکس کی تصدیق کریں۔",
    aiSuggestions: "pezeex",
    noResults: "اس پروڈکٹ کے لیے کوئی متبادل نہیں ملا، کچھ اور تلاش کرنے کی کوشش کریں۔",
    install: "ایپ انسٹال کریں",
    installDesc: "خریداری کے دوران پیسے بچانے کے لیے ہوم اسکرین پر شامل کریں",
    introTitle: "pezeex کے ساتھ سالانہ ہزاروں ڈالر بچائیں!",
    introDesc: "ضرورت سے زیادہ قیمت ادا نہ کریں۔ Pezeex مصنوعی ذہانت (AI) کی مدد سے آپ کی پسندیدہ مصنوعات کے سستے اور ملتے جلتے متبادل تلاش کرنے میں مدد کرتا ہے، تاکہ ہر خریداری پر آپ کے پیسے بچ سکیں۔",
    introOk: "ٹھیک ہے، میں سمجھ گیا",
    introDontShow: "یہ پیغام دوبارہ نہ دکھائیں"
  },
  "Türkçe": {
    searchHistory: "Arama Geçmişi", clearHistory: "Geçmişi Temizle", emptyHistory: "Geçmiş boş",
    dashboard: "Kontrol Paneli",
    dir: "ltr",
    welcome: "Bugün size nasıl yardımcı olabilirim?",
    description: "Herhangi bir ürünün adını girin veya bağlantısını paylaşın, sizin için en iyi alternatifleri sadece birkaç saniye içinde bulayım.",
    placeholder: "Ürün adını buraya yazın...",
    search: "Ara",
    searching: "En iyi alternatifler aranıyor...",
    generatingResponse: "Yanıt oluşturuluyor...",
    menu: "Menü",
    contact: "Bize Ulaşın",
    shareWebsite: "Web Sitesini Paylaş",
    changeLang: "Dili Değiştir",
    about: "Hakkımızda",
    support: "Destek",
    chooseLang: "Dil Seçin",
    aboutTitle: "pezeex Hakkında",
    aboutContent: "Gereğinden fazla ödemeyin. Pezeex, yapay zeka kullanarak beğendiğiniz ürünlere benzer ve daha uygun fiyatlı alternatifler bulmanıza yardımcı olur, böylece her alışverişte tasarruf edersiniz.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-posta",
    similarity: "Benzerlik",
    viewProduct: "Ürünü Görüntüle",
    aiDisclaimer: "Yapay zeka hata yapabilir, lütfen satın almadan önce fiyatları ve bağlantıları doğrulayın.",
    aiSuggestions: "pezeex",
    noResults: "Bu ürün için alternatif bulunamadı, başka bir şey aramayı deneyin.",
    temuOffers: "Temu Özel Teklifleri",
    install: "Uygulamayı Yükle",
    installDesc: "Alışveriş yaparken tasarruf etmek için ana ekrana ekleyin",
    introTitle: "pezeex ile her yıl binlerce dolar tasarruf edin!",
    introDesc: "Gereğinden fazla ödemeyin. Pezeex, yapay zeka kullanarak beğendiğiniz ürünlere benzer ve daha uygun fiyatlı alternatifler bulmanıza yardımcı olur, böylece her alışverişte tasarruf edersiniz.",
    introOk: "Tamam, anladım",
    introDontShow: "Bu mesajı tekrar gösterme"
  },
  "Italiano": {
    searchHistory: "Cronologia ricerche", clearHistory: "Cancella cronologia", emptyHistory: "La cronologia è vuota",
    dashboard: "Pannello di controllo",
    dir: "ltr",
    welcome: "Come posso aiutarti oggi?",
    description: "Inserisci il nome di qualsiasi prodotto o condividi il suo link e troverò le migliori alternative per te in pochi secondi.",
    placeholder: "Digita il nome del prodotto qui...",
    search: "Cerca",
    searching: "Ricerca delle migliori alternative...",
    generatingResponse: "Generazione della risposta...",
    menu: "Menu",
    contact: "Contattaci",
    shareWebsite: "Condividi sito",
    changeLang: "Cambia lingua",
    about: "Chi siamo",
    support: "Supporto",
    chooseLang: "Scegli la lingua",
    aboutTitle: "Informazioni su pezeex",
    aboutContent: "Non pagare più del dovuto. Pezeex utilizza l'IA per aiutarti a trovare alternative simili e più economiche ai prodotti che ami, facendoti risparmiare su ogni acquisto.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-mail",
    similarity: "Somiglianza",
    viewProduct: "Visualizza prodotto",
    aiDisclaimer: "L'IA può commettere errori, verifica prezzi e link prima dell'acquisto.",
    aiSuggestions: "pezeex",
    noResults: "Nessuna alternativa trovata per questo prodotto, prova a cercare qualcos'altro.",
    temuOffers: "Offerte speciali Temu",
    install: "Installa app",
    installDesc: "Aggiungi alla schermata iniziale per risparmiare sugli acquisti",
    introTitle: "Risparmia migliaia di dollari all'anno con pezeex!",
    introDesc: "Non pagare più del dovuto. Pezeex utilizza l'IA per aiutarti a trovare alternative simili e più economiche ai prodotti che ami, facendoti risparmiare su ogni acquisto.",
    introOk: "Ok, ho capito",
    introDontShow: "Non mostrare più questo messaggio"
  },
  "한국어": {
    searchHistory: "검색 기록", clearHistory: "기록 지우기", emptyHistory: "기록이 비어 있습니다",
    dashboard: "대시보드",
    dir: "ltr",
    welcome: "오늘은 무엇을 도와드릴까요?",
    description: "상품 이름을 입력하거나 링크를 공유하시면 단 몇 초 만에 최적의 대체 상품을 찾아드립니다.",
    placeholder: "여기에 제품 이름 입력...",
    search: "검색",
    searching: "최고의 대안을 찾는 중...",
    generatingResponse: "답변을 생성하는 중...",
    menu: "메뉴",
    contact: "문의하기",
    shareWebsite: "웹사이트 공유",
    changeLang: "언어 변경",
    about: "소개",
    support: "지원",
    chooseLang: "언어 선택",
    aboutTitle: "pezeex 소개",
    aboutContent: "필요 이상으로 비싸게 사지 마세요. Pezeex는 AI를 활용하여 마음에 드는 상품의 유사하고 더 저렴한 대체 상품을 찾아드려 매 구매마다 돈을 절약할 수 있도록 돕습니다.",
    instagram: "인스타그램", reddit: "레딧",
    email: "이메일",
    similarity: "유사도",
    viewProduct: "제품 보기",
    aiDisclaimer: "AI는 실수를 할 수 있습니다. 구매 전 가격과 링크를 확인하세요.",
    aiSuggestions: "pezeex",
    noResults: "이 제품에 대한 대안을 찾을 수 없습니다. 다른 것을 검색해 보세요.",
    temuOffers: "Temu 특별 혜택",
    install: "앱 설치",
    installDesc: "쇼핑 시 돈을 절약하려면 홈 화면에 추가하세요",
    introTitle: "pezeex와 함께 매년 수천 달러를 절약하세요!",
    introDesc: "필요 이상으로 비싸게 사지 마세요. Pezeex는 AI를 활용하여 마음에 드는 상품의 유사하고 더 저렴한 대체 상품을 찾아드려 매 구매마다 돈을 절약할 수 있도록 돕습니다.",
    introOk: "네, 알겠습니다",
    introDontShow: "이 메시지 다시 보지 않기"
  },
  "فارسی": {
    searchHistory: "تاریخچه جستجو", clearHistory: "پاک کردن تاریخچه", emptyHistory: "تاریخچه خالی است",
    dashboard: "داشبورد",
    dir: "rtl",
    welcome: "چطور می‌توانم امروز به شما کمک کنم؟",
    description: "نام هر محصولی را وارد کنید یا لینک آن را به اشتراک بگذارید تا تنها در چند ثانیه بهترین جایگزین‌ها را برای شما پیدا کنم.",
    placeholder: "نام محصول را اینجا بنویسید...",
    search: "جستجو",
    searching: "در حال جستجو برای بهترین جایگزین‌ها...",
    generatingResponse: "در حال تولید پاسخ...",
    menu: "منو",
    contact: "تماس با ما",
    shareWebsite: "اشتراک‌گذاری وب‌سایت",
    changeLang: "تغییر زبان",
    about: "درباره ما",
    back: "بازگشت به منوی اصلی",
    support: "پشتیبانی",
    chooseLang: "انتخاب زبان",
    aboutTitle: "درباره pezeex",
    aboutContent: "بیشتر از آنچه لازم است پرداخت نکنید. Pezeex با بهره‌گیری از هوش مصنوعی به شما کمک می‌کند تا جایگزین‌های مشابه و ارزان‌تری برای محصولات مورد علاقه‌تان پیدا کنید و با هر خرید در هزینه‌هایتان صرفه‌جویی کنید.",
    instagram: "اینستاگرام", reddit: "ردیت",
    email: "ایمیل",
    similarity: "شباهت",
    viewProduct: "مشاهده محصول",
    aiDisclaimer: "هوش مصنوعی ممکن است اشتباه کند، لطفاً قبل از خرید قیمت‌ها и لینک‌ها را بررسی کنید.",
    aiSuggestions: "پیشنهادات هوشمند pezeex",
    noResults: "هیچ جایگزینی برای این محصول یافت نشد، جستجوی دیگری را امتحان کنید.",
    temuOffers: "پیشنهادات ویژه Temu",
    install: "نصب برنامه",
    installDesc: "برای صرفه‌جویی هنگام خرید، به صفحه اصلی اضافه کنید",
    introTitle: "با pezeex سالانه هزاران دلار پس‌انداز کنید!",
    introDesc: "بیشتر از آنچه لازم است پرداخت نکنید. Pezeex با بهره‌گیری از هوش مصنوعی به شما کمک می‌کند تا جایگزین‌های مشابه و ارزان‌تری برای محصولات مورد علاقه‌تان پیدا کنید و با هر خرید در هزینه‌هایتان صرفه‌جویی کنید.",
    introOk: "بسیار خب، متوجه شدم",
    introDontShow: "این پیام را دوباره نشان نده"
  },
  "Nederlands": {
    searchHistory: "Zoekgeschiedenis", clearHistory: "Geschiedenis wissen", emptyHistory: "Geschiedenis is leeg",
    dashboard: "Dashboard",
    dir: "ltr",
    welcome: "Hoe kan ik u vandaag helpen?",
    description: "Voer de naam van een product in of deel de link, en ik vind binnen enkele seconden de beste alternatieven voor je.",
    placeholder: "Typ productnaam of plak hier een link...",
    search: "Zoeken",
    searching: "Zoeken naar de beste alternatieven...",
    generatingResponse: "Antwoord genereren...",
    install: "App installeren",
    installDesc: "Toevoegen aan startscherm om te besparen tijdens het winkelen",
    menu: "Menu",
    contact: "Contact",
    shareWebsite: "Website delen",
    changeLang: "Taal wijzigen",
    about: "Over ons",
    back: "Terug naar hoofdmenu",
    support: "Ondersteuning",
    chooseLang: "Kies een taal",
    aboutTitle: "Over pezeex",
    aboutContent: "Betaal niet meer dan nodig is. Pezeex gebruikt AI om vergelijkbare en goedkopere alternatieven te vinden voor de producten die u leuk vindt, zodat u bij elke aankoop geld bespaart.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-mail",
    similarity: "Overeenkomst",
    viewProduct: "Product bekijken",
    aiDisclaimer: "AI kan fouten maken, controleer prijzen en links voor aankoop.",
    aiSuggestions: "pezeex",
    noResults: "Geen alternatieven gevonden voor dit product, probeer iets anders te zoeken.",
    temuOffers: "Speciale Temu-aanbiedingen",
    copied: "Zoekterm gekopieerd! Plak het in de winkel",
    checkPrice: "Lokale prijs controleren",
    iosInstall: "Installeren op iPhone",
    iosStep1: "Tik op de knop Delen",
    iosStep2: "Selecteer 'Zet op beginscherm'",
    iosSafariTip: "Opmerking: als u deze optie niet ziet, open de website dan in Safari.",
    introTitle: "Bespaar jaarlijks duizenden dollars met pezeex!",
    introDesc: "Betaal niet meer dan nodig is. Pezeex gebruikt AI om vergelijkbare en goedkopere alternatieven te vinden voor de producten die u leuk vindt, zodat u bij elke aankoop geld bespaart.",
    introOk: "Begrepen",
    introDontShow: "Dit bericht niet meer weergeven"
  },
  "Polski": {
    searchHistory: "Historia wyszukiwania", clearHistory: "Wyczyść historię", emptyHistory: "Historia jest pusta",
    dashboard: "Panel",
    dir: "ltr",
    welcome: "W czym mogę Ci dzisiaj pomóc?",
    description: "Wpisz nazwę dowolnego produktu lub udostępnij link, a w zaledwie kilka sekund znajdę dla Ciebie najlepsze alternatywy.",
    placeholder: "Wpisz nazwę produktu lub wklej link...",
    search: "Szukaj",
    searching: "Szukanie najlepszych alternatyw...",
    generatingResponse: "Generowanie odpowiedzi...",
    install: "Zainstaluj aplikację",
    installDesc: "Dodaj do ekranu głównego, aby oszczędzać podczas zakupów",
    menu: "Menu",
    contact: "Kontakt",
    shareWebsite: "Udostępnij stronę",
    changeLang: "Zmień język",
    about: "O nas",
    back: "Wróć do menu głównego",
    support: "Wsparcie",
    chooseLang: "Wybierz język",
    aboutTitle: "O pezeex",
    aboutContent: "Nie przepłacaj. Pezeex wykorzystuje sztuczną inteligencję, aby pomóc Ci znaleźć podobne i tańsze alternatywy dla produktów, które lubisz, oszczędzając Twoje pieniądze przy każdym zakupie.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-mail",
    similarity: "Podobieństwo",
    viewProduct: "Zobacz produkt",
    aiDisclaimer: "AI może popełniać błędy, sprawdź ceny i linki przed zakupem.",
    aiSuggestions: "pezeex",
    noResults: "Nie znaleziono alternatyw dla tego produktu, spróbuj wyszukać coś innego.",
    temuOffers: "Oferty specjalne Temu",
    copied: "Skopiowano wyszukiwane hasło! Wklej je w sklepie",
    checkPrice: "Sprawdź cenę lokalną",
    iosInstall: "Zainstaluj na iPhone",
    iosStep1: "Stuknij przycisk Udostępnij",
    iosStep2: "Wybierz 'Do ekranu początkowego'",
    iosSafariTip: "Uwaga: jeśli nie widzisz tej opcji, otwórz stronę w przeglądarce Safari.",
    introTitle: "Oszczędzaj tysiące dolarów rocznie z pezeex!",
    introDesc: "Nie przepłacaj. Pezeex wykorzystuje sztuczną inteligencję, aby pomóc Ci znaleźć podobne i tańsze alternatywy dla produktów, które lubisz, oszczędzając Twoje pieniądze przy każdym zakupie.",
    introOk: "Rozumiem",
    introDontShow: "Nie pokazuj tego komunikatu ponownie"
  },
  "Srpski": {
    searchHistory: "Istorija pretrage", clearHistory: "Obriši istoriju", emptyHistory: "Istorija je prazna",
    dashboard: "Kontrolna tabla",
    dir: "ltr",
    welcome: "Kako vam mogu pomoći danas?",
    description: "Unesite naziv bilo kog proizvoda ili podelite link, a ja ću za samo nekoliko sekundi pronaći najbolje alternative za vas.",
    placeholder: "Unesite naziv proizvoda ili nalepite link...",
    search: "Pretraži",
    searching: "Traženje najboljih alternativa...",
    generatingResponse: "Generisanje odgovora...",
    install: "Instalirajte aplikaciju",
    installDesc: "Dodajte na početni ekran da biste uštedeli pri kupovini",
    menu: "Meni",
    contact: "Kontaktirajte nas",
    shareWebsite: "Podelite sajt",
    changeLang: "Promenite jezik",
    about: "O nama",
    back: "Nazad na glavni meni",
    support: "Podrška",
    chooseLang: "Izaberite jezik",
    aboutTitle: "O pezeex-u",
    aboutContent: "Nemojte plaćati više nego što morate. Pezeex koristi veštačku inteligenciju da vam pomogne da pronađete slične i povoljnije alternative za proizvode koje volite, štedeći vaš novac pri svakoj kupovini.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-pošta",
    similarity: "Sličnost",
    viewProduct: "Pogledaj proizvod",
    aiDisclaimer: "AI može napraviti greške, proverite cene i linkove pre kupovine.",
    aiSuggestions: "pezeex",
    noResults: "Nisu pronađene alternative za ovaj proizvod, pokušajte sa drugom pretragom.",
    temuOffers: "Temu specijalne ponude",
    copied: "Pojam za pretragu je kopiran! Nalepite ga u prodavnicu",
    checkPrice: "Proveri lokalnu cenu",
    iosInstall: "Instalirajte na iPhone",
    iosStep1: "Dodirnite dugme Podeli",
    iosStep2: "Izaberite 'Dodaj na početni ekran'",
    iosSafariTip: "Napomena: Ako ne vidite ovu opciju, otvorite sajt u Safari pregledaču.",
    introTitle: "Uštedite hiljade dolara godišnje uz pezeex!",
    introDesc: "Nemojte plaćati više nego što morate. Pezeex koristi veštačku inteligenciju da vam pomogne da pronađete slične i povoljnije alternative za proizvode koje volite, štedeći vaš novac pri svakoj kupovini.",
    introOk: "U redu, razumem",
    introDontShow: "Ne prikazuj više ovu poruku"
  },
  "Svenska": {
    searchHistory: "Sökhistorik", clearHistory: "Rensa historik", emptyHistory: "Historiken är tom",
    dashboard: "Översikt",
    dir: "ltr",
    welcome: "Hur kan jag hjälpa dig idag?",
    description: "Ange valfritt produktnamn eller dela en länk, så hittar jag de bästa alternativen för dig på bara några sekunder.",
    placeholder: "Skriv produktnamn eller klistra in länk här...",
    search: "Sök",
    searching: "Söker efter de bästa alternativen...",
    generatingResponse: "Genererar svar...",
    install: "Installera appen",
    installDesc: "Lägg till på hemskärmen för att spara pengar när du handlar",
    menu: "Meny",
    contact: "Kontakta oss",
    shareWebsite: "Dela webbplats",
    changeLang: "Ändra språk",
    about: "Om oss",
    back: "Tillbaka till huvudmenyn",
    support: "Support",
    chooseLang: "Välj språk",
    aboutTitle: "Om pezeex",
    aboutContent: "Betala inte mer än du behöver. Pezeex använder AI för att hjälpa dig hitta liknande och billigare alternativ till produkterna du gillar, så att du sparar pengar vid varje köp.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-post",
    similarity: "Likhet",
    viewProduct: "Visa produkt",
    aiDisclaimer: "AI kan göra misstag, kontrollera priser och länkar innan köp.",
    aiSuggestions: "pezeex",
    noResults: "Inga alternativ hittades för denna produkt, prova att söka efter något annat.",
    temuOffers: "Speciella Temu-erbjudanden",
    copied: "Sökord kopierat! Klistra in det i butiken",
    checkPrice: "Kontrollera lokalt pris",
    iosInstall: "Installera på iPhone",
    iosStep1: "Tryck på Dela-knappen",
    iosStep2: "Välj 'Lägg till på hemskärmen'",
    iosSafariTip: "Obs: Om du inte ser detta alternativ, öppna webbplatsen i Safari.",
    introTitle: "Spara tusentals dollar årligen med pezeex!",
    introDesc: "Betala inte mer än du behöver. Pezeex använder AI för att hjälpa dig hitta liknande och billigare alternativ till produkterna du gillar, så att du sparar pengar vid varje köp.",
    introOk: "Jag förstår",
    introDontShow: "Visa inte det här meddelandet igen"
  },
  "Čeština": {
    searchHistory: "Historie vyhledávání", clearHistory: "Vymazat historii", emptyHistory: "Historie je prázdná",
    dashboard: "Přehled",
    dir: "ltr",
    welcome: "Jak vám mohu dnes pomoci?",
    description: "Zadejte název jakéhokoli produktu nebo sdílejte odkaz a já pro vás během několika sekund najdu ty nejlepší alternativy.",
    placeholder: "Zadejte název produktu nebo sem vložte odkaz...",
    search: "Hledat",
    searching: "Hledání nejlepších alternativ...",
    generatingResponse: "Generování odpovědi...",
    install: "Instalovat aplikaci",
    installDesc: "Přidejte na plochu a ušetřete při nakupování",
    menu: "Nabídka",
    contact: "Kontaktujte nás",
    shareWebsite: "Sdílet web",
    changeLang: "Změnit jazyk",
    about: "O nás",
    back: "Zpět do hlavní nabídky",
    support: "Podpora",
    chooseLang: "Vyberte jazyk",
    aboutTitle: "O pezeex",
    aboutContent: "Neplaťte více, než musíte. Pezeex využívá umělou inteligenci, aby vám pomohl najít podobné a levnější alternativy k produktům, které máte rádi, a šetřil vaše peníze při každém nákupu.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-mail",
    similarity: "Podobnost",
    viewProduct: "Zobrazit produkt",
    aiDisclaimer: "AI může dělat chyby, před nákupem zkontrolujte ceny a odkazy.",
    aiSuggestions: "pezeex",
    noResults: "Pro tento produkt nebyly nalezeny žádné alternativy, zkuste vyhledat něco jiného.",
    temuOffers: "Speciální nabídky Temu",
    copied: "Hledaný výraz byl zkopírován! Vložte jej do obchodu",
    checkPrice: "Zkontrolovat místní cenu",
    iosInstall: "Instalovat na iPhone",
    iosStep1: "Klepněte na tlačítko Sdílet",
    iosStep2: "Vyberte 'Přidat na plochu'",
    iosSafariTip: "Poznámka: Pokud tuto možnost nevidíte, otevřete web v prohlížeči Safari.",
    introTitle: "Ušetřete tisíce dolarů ročně s pezeex!",
    introDesc: "Neplaťte více, než musíte. Pezeex využívá umělou inteligenci, aby vám pomohl najít podobné a levnější alternativy k produktům, které máte rádi, a šetřil vaše peníze při každém nákupu.",
    introOk: "Rozumím",
    introDontShow: "Tuto zprávu již nezobrazovat"
  },
  "Dansk": {
    searchHistory: "Søgehistorik", clearHistory: "Ryd historik", emptyHistory: "Historikken er tom",
    dashboard: "Oversigt",
    dir: "ltr",
    welcome: "Hvordan kan jeg hjælpe dig i dag?",
    description: "Indtast et produktnavn eller del dets link, så finder jeg de bedste alternativer til dig på få sekunder.",
    placeholder: "Skriv produktnavn eller indsæt link her...",
    search: "Søg",
    searching: "Søger efter de bedste alternativer...",
    generatingResponse: "Genererer svar...",
    install: "Installer app",
    installDesc: "Føj til hjemmeskærm for at spare penge når du handler",
    menu: "Menu",
    contact: "Kontakt os",
    shareWebsite: "Del website",
    changeLang: "Skift sprog",
    about: "Om os",
    back: "Tilbage til hovedmenuen",
    support: "Support",
    chooseLang: "Vælg sprog",
    aboutTitle: "Om pezeex",
    aboutContent: "Betal ikke mere end højst nødvendigt. Pezeex bruger AI til at hjælpe dig med at finde lignende og billigere alternativer til de produkter, du elsker, så du sparer penge ved hvert køb.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-mail",
    similarity: "Lighed",
    viewProduct: "Se produkt",
    aiDisclaimer: "AI kan lave fejl, tjek priser og links før køb.",
    aiSuggestions: "pezeex",
    noResults: "Ingen alternativer fundet for dette produkt, prøv at søge efter noget andet.",
    temuOffers: "Særlige Temu-tilbud",
    copied: "Søgeterm kopieret! Indsæt det i butikken",
    checkPrice: "Tjek lokal pris",
    iosInstall: "Installer på iPhone",
    iosStep1: "Tryk på knappen Del",
    iosStep2: "Vælg 'Føj til hjemmeskærm'",
    iosSafariTip: "Bemærk: Hvis du ikke ser denne mulighed, skal du åbne websitet i Safari.",
    introTitle: "Spar tusindvis af dollars årligt med pezeex!",
    introDesc: "Betal ikke mere end højst nødvendigt. Pezeex bruger AI til at hjælpe dig med at finde lignende og billigere alternativer til de produkter, du elsker, så du sparer penge ved hvert køb.",
    introOk: "Forstået",
    introDontShow: "Vis ikke denne besked igen"
  },
  "Norsk": {
    searchHistory: "Søkehistorikk", clearHistory: "Tøm historikk", emptyHistory: "Historikken er tom",
    dashboard: "Oversikt",
    dir: "ltr",
    welcome: "Hvordan kan jeg hjelpe deg i dag?",
    description: "Skriv inn et hvilket som helst produktnavn eller del en lenke, så finner jeg de beste alternativene for deg på bare noen få sekunder.",
    placeholder: "Skriv produktnavn eller lim inn lenke her...",
    search: "Søk",
    searching: "Søker etter de beste alternativene...",
    generatingResponse: "Genererer svar...",
    install: "Installer appen",
    installDesc: "Legg til på startskjermen for å spare penger når du handler",
    menu: "Meny",
    contact: "Kontakt oss",
    shareWebsite: "Del nettsted",
    changeLang: "Bytt språk",
    about: "Om oss",
    back: "Tilbake til hovedmenyen",
    support: "Brukerstøtte",
    chooseLang: "Velg språk",
    aboutTitle: "Om pezeex",
    aboutContent: "Ikke betal mer enn du må. Pezeex bruker kunstig intelligens til å hjelpe deg med å finne lignende og rimeligere alternativer til produktene du liker, slik at du sparer penger på hvert kjøp.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-post",
    similarity: "Likhet",
    viewProduct: "Vis produkt",
    aiDisclaimer: "AI kan gjøre feil, sjekk priser og lenker før kjøp.",
    aiSuggestions: "pezeex",
    noResults: "Ingen alternativer funnet for dette produktet, prøv et annet søk.",
    temuOffers: "Spesielle Temu-tilbud",
    copied: "Søkeord kopiert! Lim det inn i butikken",
    checkPrice: "Sjekk lokal pris",
    iosInstall: "Installer på iPhone",
    iosStep1: "Trykk på Del-knappen",
    iosStep2: "Velg 'Legg til på Hjem-skjerm'",
    iosSafariTip: "Merk: Hvis du ikke ser dette alternativet, åpne nettstedet i Safari.",
    introTitle: "Spar tusenvis av dollar årlig med pezeex!",
    introDesc: "Ikke betal mer enn du må. Pezeex bruker kunstig intelligens til å hjelpe deg med å finne lignende og rimeligere alternativer til produktene du liker, slik at du sparer penger på hvert kjøp.",
    introOk: "Forstått",
    introDontShow: "Ikke vis denne meldingen igjen"
  },
  "Suomi": {
    searchHistory: "Hakuhistoria", clearHistory: "Tyhjennä historia", emptyHistory: "Historia on tyhjä",
    dashboard: "Hallintapaneeli",
    dir: "ltr",
    welcome: "Kuinka voin auttaa sinua tänään?",
    description: "Kirjoita minkä tahansa tuotteen nimi tai jaa linkki, niin etsin sinulle parhaat vaihtoehdot vain muutamassa sekunnissa.",
    placeholder: "Kirjoita tuotteen nimi tai liitä linkki tähän...",
    search: "Hae",
    searching: "Etsitään parhaita vaihtoehtoja...",
    generatingResponse: "Luodaan vastausta...",
    install: "Asenna sovellus",
    installDesc: "Lisää aloitusnäyttöön säästääksesi ostoksissa",
    menu: "Valikko",
    contact: "Ota yhteyttä",
    shareWebsite: "Jaa sivusto",
    changeLang: "Vaihda kieli",
    about: "Tietoja meistä",
    back: "Takaisin päävalikkoon",
    support: "Tuki",
    chooseLang: "Valitse kieli",
    aboutTitle: "Tietoja pezeexistä",
    aboutContent: "Älä maksa liikaa. Pezeex auttaa tekoälyn avulla löytämään samankaltaisia ja edullisempia vaihtoehtoja suosikkituotteillesi, säästäen rahaa jokaisella ostoksella.",
    instagram: "Instagram", reddit: "Reddit",
    email: "Sähköposti",
    similarity: "Samankaltaisuus",
    viewProduct: "Näytä tuote",
    aiDisclaimer: "Tekoäly voi tehdä virheitä, tarkista hinnat ja linkit ennen ostamista.",
    aiSuggestions: "pezeex",
    noResults: "Tälle tuotteelle ei löytynyt vaihtoehtoja, kokeile toista hakua.",
    temuOffers: "Temu-erikoistarjoukset",
    copied: "Hakusana kopioitu! Liitä se kauppaan",
    checkPrice: "Tarkista paikallinen hinta",
    iosInstall: "Asenna iPhoneen",
    iosStep1: "Napauta Jaa-painiketta",
    iosStep2: "Valitse 'Lisää Koti-valikkoon'",
    iosSafariTip: "Huomautus: Jos et näe tätä vaihtoehtoa, avaa verkkosivusto Safarissa.",
    introTitle: "Säästä tuhansia dollareita vuosittain pezeexin avulla!",
    introDesc: "Älä maksa liikaa. Pezeex auttaa tekoälyn avulla löytämään samankaltaisia ja edullisempia vaihtoehtoja suosikkituotteillesi, säästäen rahaa jokaisella ostoksella.",
    introOk: "Ymmärretty",
    introDontShow: "Älä näytä tätä viestiä uudelleen"
  },
  "Ελληνικά": {
    searchHistory: "Ιστορικό αναζήτησης", clearHistory: "Εκκαθάριση ιστορικού", emptyHistory: "Το ιστορικό είναι άδειο",
    dashboard: "Πίνακας ελέγχου",
    dir: "ltr",
    welcome: "Πώς μπορώ να σας βοηθήσω σήμερα;",
    description: "Εισαγάγετε το όνομα οποιουδήποτε προϊόντος ή μοιραστείτε τον σύνδεσμό του και θα βρω τις καλύτερες εναλλακτικές για εσάς σε λίγα μόλις δευτερόλεπτα.",
    placeholder: "Πληκτρολογήστε όνομα προϊόντος ή επικολλήστε σύνδεσμο εδώ...",
    search: "Αναζήτηση",
    searching: "Αναζήτηση των καλύτερων εναλλακτικών...",
    generatingResponse: "Δημιουργία απάντησης...",
    install: "Εγκατάσταση εφαρμογής",
    installDesc: "Προσθήκη στην αρχική οθόνη για εξοικονόμηση χρημάτων στις αγορές σας",
    menu: "Μενού",
    contact: "Επικοινωνία",
    shareWebsite: "Κοινοποίηση ιστότοπου",
    changeLang: "Αλλαγή γλώσσας",
    about: "Σχετικά με εμάς",
    back: "Επιστροφή στο κύριο μενού",
    support: "Υποστήριξη",
    chooseLang: "Επιλέξτε γλώσσα",
    aboutTitle: "Σχετικά με το pezeex",
    aboutContent: "Μην πληρώνετε περισσότερα από όσο πρέπει. Το Pezeex χρησιμοποιεί τεχνητή νοημοσύνη για να σας βοηθήσει να βρείτε παρόμοιες και πιο οικονομικές εναλλακτικές για τα προϊόντα που σας αρέσουν, εξοικονομώντας χρήματα σε κάθε αγορά.",
    instagram: "Instagram", reddit: "Reddit",
    email: "Email",
    similarity: "Ομοιότητα",
    viewProduct: "Προβολή προϊόντος",
    aiDisclaimer: "Η τεχνητή νοημοσύνη μπορεί να κάνει λάθη, ελέγξτε τις τιμές και τους συνδέσμους πριν από την αγορά.",
    aiSuggestions: "pezeex",
    noResults: "Δεν βρέθηκαν εναλλακτικές για αυτό το προϊόν, δοκιμάστε άλλη αναζήτηση.",
    temuOffers: "Ειδικές προσφορές Temu",
    copied: "Ο όρος αναζήτησης αντιγράφηκε! Επικολλήστε τον στο κατάστημα",
    checkPrice: "Έλεγχος τοπικής τιμής",
    iosInstall: "Εγκατάσταση σε iPhone",
    iosStep1: "Πατήστε το κουμπί Κοινή χρήση",
    iosStep2: "Επιλέξτε 'Προσθήκη στην οθόνη αφετηρίας'",
    iosSafariTip: "Σημείωση: Εάν δεν βλέπετε αυτήν την επιλογή, ανοίξτε τον ιστότοπο στο Safari.",
    introTitle: "Εξοικονομήστε χιλιάδες δολάρια ετησίως με το pezeex!",
    introDesc: "Μην πληρώνετε περισσότερα από όσο πρέπει. Το Pezeex χρησιμοποιεί τεχνητή νοημοσύνη για να σας βοηθήσει να βρείτε παρόμοιες και πιο οικονομικές εναλλακτικές για τα προϊόντα που σας αρέσουν, εξοικονομώντας χρήματα σε κάθε αγορά.",
    introOk: "Κατάλαβα",
    introDontShow: "Να μην εμφανιστεί ξανά αυτό το μήνυμα"
  },
  "Magyar": {
    searchHistory: "Keresési előzmények", clearHistory: "Előzmények törlése", emptyHistory: "Az előzmények üresek",
    dashboard: "Vezérlőpult",
    dir: "ltr",
    welcome: "Miben segíthetek ma?",
    description: "Adja meg bármely termék nevét vagy ossza meg a linkjét, és mindössze néhány másodperc alatt megkeresem az Ön számára legjobb alternatívákat.",
    placeholder: "Írja be a termék nevét vagy illessze be a linket ide...",
    search: "Keresés",
    searching: "A legjobb alternatívák keresése...",
    generatingResponse: "Válasz generálása...",
    install: "Alkalmazás telepítése",
    installDesc: "Hozzáadás a kezdőképernyőhöz a pénzmegtakarításhoz vásárláskor",
    menu: "Menü",
    contact: "Kapcsolatfelvétel",
    shareWebsite: "Weboldal megosztása",
    changeLang: "Nyelv módosítása",
    about: "Rólunk",
    back: "Vissza a főmenübe",
    support: "Támogatás",
    chooseLang: "Nyelv kiválasztása",
    aboutTitle: "A pezeex-ről",
    aboutContent: "Ne fizessen többet a kelleténél. A Pezeex mesterséges intelligencia segítségével segít hasonló és olcsóbb alternatívákat találni a kívánt termékekhez, pénzt spórolva minden vásárlásnál.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-mail",
    similarity: "Hasonlóság",
    viewProduct: "Termék megtekintése",
    aiDisclaimer: "A mesterséges intelligencia hibázhat, vásárlás előtt ellenőrizze az árakat és a linkeket.",
    aiSuggestions: "pezeex",
    noResults: "Nem található alternatíva ehhez a termékhez, próbáljon más keresést.",
    temuOffers: "Különleges Temu ajánlatok",
    copied: "Keresési kifejezés másolva! Illessze be az üzletbe",
    checkPrice: "Helyi ár ellenőrzése",
    iosInstall: "Telepítés iPhone-ra",
    iosStep1: "Koppintson a Megosztás gombra",
    iosStep2: "Válassza a 'Főképernyőhöz adás' lehetőséget",
    iosSafariTip: "Megjegyzés: Ha nem látja ezt az opciót, nyissa meg a weboldalt Safariban.",
    introTitle: "Takarítson meg évente több ezer dollárt a pezeex-szel!",
    introDesc: "Ne fizessen többet a kelleténél. A Pezeex mesterséges intelligencia segítségével segít hasonló és olcsóbb alternatívákat találni a kívánt termékekhez, pénzt spórolva minden vásárlásnál.",
    introOk: "Megértettem",
    introDontShow: "Ne jelenítse meg újra ezt az üzenetet"
  },
  "Română": {
    searchHistory: "Istoricul căutărilor", clearHistory: "Ștergeți istoricul", emptyHistory: "Istoricul este gol",
    dashboard: "Panou de control",
    dir: "ltr",
    welcome: "Cu ce vă pot ajuta astăzi?",
    description: "Introduceți numele oricărui produs sau distribuiți linkul acestuia și voi găsi cele mai bune alternative pentru dumneavoastră în doar câteva secunde.",
    placeholder: "Scrieți numele produsului sau introduceți linkul aici...",
    search: "Caută",
    searching: "Căutăm cele mai bune alternative...",
    generatingResponse: "Se generează răspunsul...",
    install: "Instalează aplicația",
    installDesc: "Adăugați pe ecranul principal pentru a economisi bani la cumpărături",
    menu: "Meniu",
    contact: "Contactați-ne",
    shareWebsite: "Distribuiți site-ul",
    changeLang: "Schimbă limba",
    about: "Despre noi",
    back: "Înapoi la meniul principal",
    support: "Asistență",
    chooseLang: "Alegeți limba",
    aboutTitle: "Despre pezeex",
    aboutContent: "Nu plătiți mai mult decât trebuie. Pezeex utilizează inteligența artificială pentru a vă ajuta să găsiți alternative similare și mai ieftine la produsele dorite, economisind bani la fiecare achiziție.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-mail",
    similarity: "Similaritate",
    viewProduct: "Vezi produsul",
    aiDisclaimer: "Inteligența artificială poate face greșeli, verificați prețurile și linkurile înainte de cumpărare.",
    aiSuggestions: "pezeex",
    noResults: "Nu s-au găsit alternative pentru acest produs, încercați o altă căutare.",
    temuOffers: "Oferte speciale Temu",
    copied: "Termenul de căutare a fost copiat! Inserați-l în magazin",
    checkPrice: "Verifică prețul local",
    iosInstall: "Instalare pe iPhone",
    iosStep1: "Atingeți butonul Partajare",
    iosStep2: "Selectați 'Adăugare la ecranul principal'",
    iosSafariTip: "Notă: Dacă nu vedeți această opțiune, deschideți site-ul în Safari.",
    introTitle: "Economisiți mii de dolari anual cu pezeex!",
    introDesc: "Nu plătiți mai mult decât trebuie. Pezeex utilizează inteligența artificială pentru a vă ajuta să găsiți alternative similare și mai ieftine la produsele dorite, economisind bani la fiecare achiziție.",
    introOk: "Am înțeles",
    introDontShow: "Nu mai afișa acest mesaj"
  },
  "Українська": {
    searchHistory: "Історія пошуку", clearHistory: "Очистити історію", emptyHistory: "Історія порожня",
    dashboard: "Панель керування",
    dir: "ltr",
    welcome: "Чим я можу вам допомогти сьогодні?",
    description: "Введіть назву будь-якого товару або надішліть посилання, і я знайду для вас найкращі альтернативи всього за кілька секунд.",
    placeholder: "Введіть назву товару або вставте посилання тут...",
    search: "Шукати",
    searching: "Пошук найкращих альтернатив...",
    generatingResponse: "Створення відповіді...",
    install: "Встановити додаток",
    installDesc: "Додайте на головний екран, щоб заощаджувати під час покупок",
    menu: "Меню",
    contact: "Зв'язатися з нами",
    shareWebsite: "Поділитися сайтом",
    changeLang: "Змінити мову",
    about: "Про нас",
    back: "Назад до головного меню",
    support: "Підтримка",
    chooseLang: "Виберіть мову",
    aboutTitle: "Про pezeex",
    aboutContent: "Не переплачуйте. Pezeex за допомогою штучного інтелекту допомагає знаходити схожі та дешевші альтернативи товарам, які вам подобаються, заощаджуючи ваші кошти з кожною покупкою.",
    instagram: "Instagram", reddit: "Reddit",
    email: "Електронна пошта",
    similarity: "Схожість",
    viewProduct: "Переглянути товар",
    aiDisclaimer: "ШІ може помилятися, перевіряйте ціни та посилання перед покупкою.",
    aiSuggestions: "pezeex",
    noResults: "Альтернатив для цього товару не знайдено, спробуйте інший пошук.",
    temuOffers: "Спеціальні пропозиції Temu",
    copied: "Пошуковий запит скопійовано! Вставте його в магазині",
    checkPrice: "Перевірити місцеву ціну",
    iosInstall: "Встановити на iPhone",
    iosStep1: "Натисніть кнопку «Поділитися»",
    iosStep2: "Виберіть «На початковий екран»",
    iosSafariTip: "Примітка: Якщо ви не бачите цього пункту, відкрийте сайт у Safari.",
    introTitle: "Заощаджуйте тисячі доларів щороку з pezeex!",
    introDesc: "Не переплачуйте. Pezeex за допомогою штучного інтелекту допомагає знаходити схожі та дешевші альтернативи товарам, які вам подобаються, заощаджуючи ваші кошти з кожною покупкою.",
    introOk: "Зрозуміло",
    introDontShow: "Більше не показувати це повідомлення"
  },
  "Български": {
    searchHistory: "История на търсенето", clearHistory: "Изчистване на историята", emptyHistory: "Историята е празна",
    dashboard: "Табло",
    dir: "ltr",
    welcome: "С какво мога да ви помогна днес?",
    description: "Въведете името на продукт или споделете линк и аз ще намеря най-добрите алтернативи за вас само за няколко секунди.",
    placeholder: "Въведете име на продукт или поставете линк тук...",
    search: "Търсене",
    searching: "Търсене на най-добрите алтернативи...",
    generatingResponse: "Генериране на отговор...",
    install: "Инсталиране на приложението",
    installDesc: "Добавете към началния екран, за да пестите при пазаруване",
    menu: "Меню",
    contact: "Свържете се с нас",
    shareWebsite: "Споделете уебсайта",
    changeLang: "Смяна на езика",
    about: "За нас",
    back: "Назад към главното меню",
    support: "Поддръжка",
    chooseLang: "Изберете език",
    aboutTitle: "За pezeex",
    aboutContent: "Не плащайте повече, отколкото трябва. Pezeex използва изкуствен интелект, за да ви помогне да намерите сходни и по-изгодни алтернативи на любимите си продукти, спестявайки ви пари при всяка покупка.",
    instagram: "Instagram", reddit: "Reddit",
    email: "Имейл",
    similarity: "Прилика",
    viewProduct: "Виж продукта",
    aiDisclaimer: "Изкуственият интелект може да прави грешки, проверете цените и връзките преди покупка.",
    aiSuggestions: "pezeex",
    noResults: "Не са намерени алтернативи за този продукт, опитайте друго търсене.",
    temuOffers: "Специални оферти от Temu",
    copied: "Търсената фраза е копирана! Поставете я в магазина",
    checkPrice: "Провери местната цена",
    iosInstall: "Инсталиране на iPhone",
    iosStep1: "Докоснете бутона за споделяне",
    iosStep2: "Изберете 'Към началния екран'",
    iosSafariTip: "Забележка: Ако не виждате тази опция, отворете уебсайта в Safari.",
    introTitle: "Спестявайте хиляди долари годишно с pezeex!",
    introDesc: "Не плащайте повече, отколкото трябва. Pezeex използва изкуствен интелект, за да ви помогне да намерите сходни и по-изгодни алтернативи на любимите си продукти, спестявайки ви пари при всяка покупка.",
    introOk: "Разбрах",
    introDontShow: "Не показвай това съобщение отново"
  },
  "Hrvatski": {
    searchHistory: "Povijest pretraživanja", clearHistory: "Izbriši povijest", emptyHistory: "Povijest je prazna",
    dashboard: "Nadzorna ploča",
    dir: "ltr",
    welcome: "Kako vam mogu pomoći danas?",
    description: "Unesite naziv bilo kojeg proizvoda ili podijelite poveznicu, a ja ću za samo nekoliko sekundi pronaći najbolje alternative za vas.",
    placeholder: "Upišite naziv proizvoda ili zalijepite poveznicu...",
    search: "Traži",
    searching: "Traženje najboljih alternativa...",
    generatingResponse: "Generiranje odgovora...",
    install: "Instalirajte aplikaciju",
    installDesc: "Dodajte na početni zaslon za uštedu pri kupnji",
    menu: "Izbornik",
    contact: "Kontaktirajte nas",
    shareWebsite: "Podijelite web stranicu",
    changeLang: "Promijeni jezik",
    about: "O nama",
    back: "Natrag na glavni izbornik",
    support: "Podrška",
    chooseLang: "Odaberite jezik",
    aboutTitle: "O pezeex-u",
    aboutContent: "Nemojte plaćati više nego što trebate. Pezeex koristi umjetnu inteligenciju kako bi vam pomogao pronaći slične i povoljnije alternative za proizvode koje volite, štedeći vaš novac pri svakoj kupnji.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-pošta",
    similarity: "Sličnost",
    viewProduct: "Pogledaj proizvod",
    aiDisclaimer: "AI može pogriješiti, provjerite cijene i poveznice prije kupnje.",
    aiSuggestions: "pezeex",
    noResults: "Nisu pronađene alternative za ovaj proizvod, pokušajte s drugom pretragom.",
    temuOffers: "Posebne ponude na Temu",
    copied: "Pojam za pretraživanje kopiran! Zalijepite ga u trgovinu",
    checkPrice: "Provjeri lokalnu cijenu",
    iosInstall: "Instalirajte na iPhone",
    iosStep1: "Dodirnite gumb Dijeli",
    iosStep2: "Odaberite 'Dodaj na početni zaslon'",
    iosSafariTip: "Napomena: Ako ne vidite ovu opciju, otvorite web stranicu u Safariju.",
    introTitle: "Uštedite tisuće dolara godišnje uz pezeex!",
    introDesc: "Nemojte plaćati više nego što trebate. Pezeex koristi umjetnu inteligenciju kako bi vam pomogao pronaći slične i povoljnije alternative za proizvode koje volite, štedeći vaš novac pri svakoj kupnji.",
    introOk: "Razumijem",
    introDontShow: "Ne prikazuj više ovu poruku"
  },
  "Slovenčina": {
    searchHistory: "História vyhľadávania", clearHistory: "Vymazať históriu", emptyHistory: "História je prázdna",
    dashboard: "Prehľad",
    dir: "ltr",
    welcome: "Ako vám môžem dnes pomôcť?",
    description: "Zadajte názov ľubovoľného produktu alebo zdieľajte odkaz a ja pre vás v priebehu niekoľkých sekúnd nájdem tie najlepšie alternatívy.",
    placeholder: "Zadajte názov produktu alebo sem vložte odkaz...",
    search: "Hľadať",
    searching: "Hľadanie najlepších alternatív...",
    generatingResponse: "Generovanie odpovede...",
    install: "Inštalovať aplikáciu",
    installDesc: "Pridajte na plochu a ušetrite pri nakupovaní",
    menu: "Ponuka",
    contact: "Kontaktujte nás",
    shareWebsite: "Zdieľať web",
    changeLang: "Zmeniť jazyk",
    about: "O nás",
    back: "Späť do hlavnej ponuky",
    support: "Podpora",
    chooseLang: "Vyberte jazyk",
    aboutTitle: "O pezeex",
    aboutContent: "Neplaťte viac, ako je nutné. Pezeex využíva umelú inteligenciu, aby vám pomohol nájsť podobné a lacnejšie alternatívy k produktom, ktoré máte radi, a šetril vám peniaze pri každom nákupe.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-mail",
    similarity: "Podobnosť",
    viewProduct: "Zobraziť produkt",
    aiDisclaimer: "AI môže robiť chyby, pred nákupom skontrolujte ceny a odkazy.",
    aiSuggestions: "pezeex",
    noResults: "Pre tento produkt sa nenašli žiadne alternatívy, skúste iné vyhľadávanie.",
    temuOffers: "Špeciálne ponuky Temu",
    copied: "Hľadaný výraz bol skopírovaný! Vložte ho do obchodu",
    checkPrice: "Skontrolovať miestnu cenu",
    iosInstall: "Inštalovať na iPhone",
    iosStep1: "Klepnite na tlačidlo Zdieľať",
    iosStep2: "Vyberte 'Pridať na plochu'",
    iosSafariTip: "Poznámka: Ak túto možnosť nevidíte, otvorte web v prehliadači Safari.",
    introTitle: "Ušetrite tisíce dolárov ročne s pezeex!",
    introDesc: "Neplaťte viac, ako je nutné. Pezeex využíva umelú inteligenciu, aby vám pomohol nájsť podobné a lacnejšie alternatívy k produktom, ktoré máte radi, a šetril vám peniaze pri každom nákupe.",
    introOk: "Rozumiem",
    introDontShow: "Túto správu už nezobrazovať"
  },
  "Lietuvių": {
    searchHistory: "Paieškos istorija", clearHistory: "Išvalyti istoriją", emptyHistory: "Istorija tuščia",
    dashboard: "Valdymo skydas",
    dir: "ltr",
    welcome: "Kaip galiu jums šiandien padėti?",
    description: "Įveskite bet kurio produkto pavadinimą arba pasidalykite nuoroda, o aš vos per kelias sekundes rasiu jums geriausias alternatyvas.",
    placeholder: "Įveskite produkto pavadinimą arba įklijuokite nuorodą...",
    search: "Ieškoti",
    searching: "Ieškoma geriausių alternatyvų...",
    generatingResponse: "Generuojamas atsakymas...",
    install: "Įdiegti programėlę",
    installDesc: "Pridėkite prie pradžios ekrano, kad sutaupytumėte pirkdami",
    menu: "Meniu",
    contact: "Susisiekite su mumis",
    shareWebsite: "Bendrinti svetainę",
    changeLang: "Keisti kalbą",
    about: "Apie mus",
    back: "Grįžti į pagrindinį meniu",
    support: "Pagalba",
    chooseLang: "Pasirinkite kalbą",
    aboutTitle: "Apie pezeex",
    aboutContent: "Nemokėkite daugiau nei reikia. „Pezeex“ naudoja dirbtinį intelektą, kad padėtų rasti panašias ir pigesnes jūsų mėgstamų prekių alternatyvas, taupydamas jūsų pinigus su kiekvienu pirkiniu.",
    instagram: "Instagram", reddit: "Reddit",
    email: "El. paštas",
    similarity: "Panašumas",
    viewProduct: "Žiūrėti produktą",
    aiDisclaimer: "DI gali daryti klaidų, prieš pirkdami patikrinkite kainas ir nuorodas.",
    aiSuggestions: "pezeex",
    noResults: "Šiam produktui alternatyvų nerasta, pabandykite kitą paiešką.",
    temuOffers: "Specialūs Temu pasiūlymai",
    copied: "Paieškos frazė nukopijuota! Įklijuokite ją parduotuvėje",
    checkPrice: "Tikrinti vietinę kainą",
    iosInstall: "Įdiegti iPhone telefone",
    iosStep1: "Bakstelėkite mygtuką Bendrinti",
    iosStep2: "Pasirinkite „Pridėti prie pradžios ekrano“",
    iosSafariTip: "Pastaba: jei nematote šios parinkties, atidarykite svetainę „Safari“ naršyklėje.",
    introTitle: "Sutaupykite tūkstančius dolerių kasmet su pezeex!",
    introDesc: "Nemokėkite daugiau nei reikia. „Pezeex“ naudoja dirbtinį intelektą, kad padėtų rasti panašias ir pigesnes jūsų mėgstamų prekių alternatyvas, taupydamas jūsų pinigus su kiekvienu pirkiniu.",
    introOk: "Supratau",
    introDontShow: "Daugiau nerodyti šio pranešimo"
  },
  "Slovenščina": {
    searchHistory: "Zgodovina iskanja", clearHistory: "Počisti zgodovino", emptyHistory: "Zgodovina je prazna",
    dashboard: "Nadzorna plošča",
    dir: "ltr",
    welcome: "Kako vam lahko danes pomagam?",
    description: "Vnesite ime katerega koli izdelka ali delite povezavo in v le nekaj sekundah bom za vas poiskal najboljše alternative.",
    placeholder: "Vnesite ime izdelka ali prilepite povezavo tukaj...",
    search: "Išči",
    searching: "Iskanje najboljših alternativ...",
    generatingResponse: "Ustvarjanje odgovora...",
    install: "Namesti aplikacijo",
    installDesc: "Dodajte na začetni zaslon za prihranek pri nakupovanju",
    menu: "Meni",
    contact: "Kontaktirajte nas",
    shareWebsite: "Deli spletno mesto",
    changeLang: "Spremeni jezik",
    about: "O nas",
    back: "Nazaj v glavni meni",
    support: "Podpora",
    chooseLang: "Izberite jezik",
    aboutTitle: "O pezeex",
    aboutContent: "Ne plačujte več, kot je treba. Pezeex z uporabo umetne inteligence pomaga najti podobne in ugodnejše alternative za izdelke, ki so vam všeč, ter vam prihrani denar pri vsakem nakupu.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-pošta",
    similarity: "Podobnost",
    viewProduct: "Ogled izdelka",
    aiDisclaimer: "Umetna inteligenca lahko dela napake, pred nakupom preverite cene in povezave.",
    aiSuggestions: "pezeex",
    noResults: "Za ta izdelek nismo našli alternativ, poskusite z drugim iskanjem.",
    temuOffers: "Posebne ponudbe Temu",
    copied: "Iskalni izraz je kopiran! Prilepite ga v trgovino",
    checkPrice: "Preveri lokalno ceno",
    iosInstall: "Namestite na iPhone",
    iosStep1: "Tapnite gumb Deli",
    iosStep2: "Izberite 'Dodaj na začetni zaslon'",
    iosSafariTip: "Opomba: Če te možnosti ne vidite, odprite spletno mesto v brskalniku Safari.",
    introTitle: "Prihranite na tisoče dolarjev letno s pezeex!",
    introDesc: "Ne plačujte več, kot je treba. Pezeex z uporabo umetne inteligence pomaga najti podobne in ugodnejše alternative za izdelke, ki so vam všeč, ter vam prihrani denar pri vsakem nakupu.",
    introOk: "Razumem",
    introDontShow: "Tega sporočila ne prikazuj več"
  },
  "Latviešu": {
    searchHistory: "Meklēšanas vēsture", clearHistory: "Notīrīt vēsturi", emptyHistory: "Vēsture ir tukša",
    dashboard: "Informācijas panelis",
    dir: "ltr",
    welcome: "Kā es varu jums šodien palīdzēt?",
    description: "Ievadiet jebkura produkta nosaukumu vai kopīgojiet saiti, un es dažu sekunžu laikā atradīšu jums labākās alternatīvas.",
    placeholder: "Ierakstiet produkta nosaukumu vai ielīmējiet saiti šeit...",
    search: "Meklēt",
    searching: "Labāko alternatīvu meklēšana...",
    generatingResponse: "Atbildes ģenerēšana...",
    install: "Instalēt lietotni",
    installDesc: "Pievienojiet sākuma ekrānam, lai ietaupītu iepērkoties",
    menu: "Izvēlne",
    contact: "Sazinieties ar mums",
    shareWebsite: "Kopīgot vietni",
    changeLang: "Mainīt valodu",
    about: "Par mums",
    back: "Atpakaļ uz galveno izvēlni",
    support: "Atbalsts",
    chooseLang: "Izvēlieties valodu",
    aboutTitle: "Par pezeex",
    aboutContent: "Nemaksājiet vairāk nekā nepieciešams. Pezeex izmanto mākslīgo intelektu, lai palīdzētu atrast līdzīgas un izdevīgākas alternatīvas iecienītajām precēm, ietaupot jūsu naudu katrā pirkumā.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-pasts",
    similarity: "Līdzība",
    viewProduct: "Skatīt produktu",
    aiDisclaimer: "MI var pieļaut kļūdas, pirms pirkuma pārbaudiet cenas un saites.",
    aiSuggestions: "pezeex",
    noResults: "Šim produktam alternatīvas netika atrastas, mēģiniet citu meklēšanu.",
    temuOffers: "Īpašie Temu piedāvājumi",
    copied: "Meklēšanas frāze nokopēta! Ielīmējiet to veikalā",
    checkPrice: "Pārbaudīt vietējo cenu",
    iosInstall: "Instalēt iPhone tālrunī",
    iosStep1: "Pieskarieties pogai Kopīgot",
    iosStep2: "Atlasiet 'Pievienot sākuma ekrānam'",
    iosSafariTip: "Piezīme: Ja neredzat šo opciju, atveriet vietni pārlūkprogrammā Safari.",
    introTitle: "Ietaupiet tūkstošiem dolāru gadā ar pezeex!",
    introDesc: "Nemaksājiet vairāk nekā nepieciešams. Pezeex izmanto mākslīgo intelektu, lai palīdzētu atrast līdzīgas un izdevīgākas alternatīvas iecienītajām precēm, ietaupot jūsu naudu katrā pirkumā.",
    introOk: "Sapratu",
    introDontShow: "Vairs nerādīt šo ziņojumu"
  },
  "Eesti": {
    searchHistory: "Otsinguajalugu", clearHistory: "Kustuta ajalugu", emptyHistory: "Ajalugu on tühi",
    dashboard: "Töölaud",
    dir: "ltr",
    welcome: "Kuidas ma saan teid täna aidata?",
    description: "Sisestage mis tahes toote nimi või jagage linki ja ma leian teile parimad alternatiivid vaid mõne sekundiga.",
    placeholder: "Kirjutage toote nimi või kleepige link siia...",
    search: "Otsi",
    searching: "Parimate alternatiivide otsimine...",
    generatingResponse: "Vastuse genereerimine...",
    install: "Installi rakendus",
    installDesc: "Lisa avakuvale, et ostlemisel säästa",
    menu: "Menüü",
    contact: "Võta ühendust",
    shareWebsite: "Jaga veebilehte",
    changeLang: "Muuda keelt",
    about: "Meist",
    back: "Tagasi peamenüüsse",
    support: "Tugi",
    chooseLang: "Vali keel",
    aboutTitle: "pezeexi kohta",
    aboutContent: "Ära maksa rohkem kui vaja. Pezeex kasutab tehisintellekti, et aidata leida sarnaseid ja soodsamaid alternatiive lemmiktoodetele, säästes raha igalt ostult.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-post",
    similarity: "Sarnasus",
    viewProduct: "Vaata toodet",
    aiDisclaimer: "Tehisintellekt võib teha vigu, kontrollige hindu ja linke enne ostmist.",
    aiSuggestions: "pezeex",
    noResults: "Sellele tootele ei leitud alternatiive, proovige teist otsingut.",
    temuOffers: "Erilised Temu pakkumised",
    copied: "Otsingusõna kopeeritud! Kleepige see e-poodi",
    checkPrice: "Kontrolli kohalikku hinda",
    iosInstall: "Installi iPhone'i",
    iosStep1: "Puuduta nuppu Jaga",
    iosStep2: "Vali 'Lisa avakuvale'",
    iosSafariTip: "Märkus: Kui te seda valikut ei näe, avage veebisait Safaris.",
    introTitle: "Säästke igal aastal tuhandeid dollareid pezeexiga!",
    introDesc: "Ära maksa rohkem kui vaja. Pezeex kasutab tehisintellekti, et aidata leida sarnaseid ja soodsamaid alternatiive lemmiktoodetele, säästes raha igalt ostult.",
    introOk: "Sain aru",
    introDontShow: "Ära seda teadet enam näita"
  },
  "Shqip": {
    searchHistory: "Historiku i kërkimit", clearHistory: "Pastro historikun", emptyHistory: "Historiku është bosh",
    dashboard: "Paneli",
    dir: "ltr",
    welcome: "Si mund t'ju ndihmoj sot?",
    description: "Shkruani emrin e çdo produkti ose ndani një lidhje dhe unë do të gjej alternativat më të mira për ju brenda pak sekondash.",
    placeholder: "Shkruani emrin e produktit ose ngjitni lidhjen këtu...",
    search: "Kërko",
    searching: "Po kërkohen alternativat më të mira...",
    generatingResponse: "Po gjenerohet përgjigjja...",
    install: "Instalo aplikacionin",
    installDesc: "Shto në ekranin kryesor për të kursyer gjatë blerjeve",
    menu: "Menyja",
    contact: "Na kontaktoni",
    shareWebsite: "Shpërndaj faqen",
    changeLang: "Ndrysho gjuhën",
    about: "Rreth nesh",
    back: "Kthehu te menyja kryesore",
    support: "Ndihmë",
    chooseLang: "Zgjidhni gjuhën",
    aboutTitle: "Rreth pezeex",
    aboutContent: "Mos paguani më shumë sesa duhet. Pezeex përdor inteligjencën artificiale për t'ju ndihmuar të gjeni alternativa të ngjashme dhe më të lira për produktet që ju pëlqejnë, duke kursyer para me çdo blerje.",
    instagram: "Instagram", reddit: "Reddit",
    email: "Email",
    similarity: "Ngjashmëria",
    viewProduct: "Shiko produktin",
    aiDisclaimer: "IA mund të bëjë gabime, kontrolloni çmimet dhe lidhjet para blerjes.",
    aiSuggestions: "pezeex",
    noResults: "Nuk u gjetën alternativa për këtë produkt, provoni një kërkim tjetër.",
    temuOffers: "Oferta speciale të Temu",
    copied: "Termi i kërkimit u kopjua! Ngjiteni në dyqan",
    checkPrice: "Kontrollo çmimin lokal",
    iosInstall: "Instalo në iPhone",
    iosStep1: "Trokitni butonin Shpërndaj",
    iosStep2: "Zgjidhni 'Shto në ekranin kryesor'",
    iosSafariTip: "Shënim: Nëse nuk e shihni këtë opsion, hapni faqen në Safari.",
    introTitle: "Kurseni mijëra dollarë çdo vit me pezeex!",
    introDesc: "Mos paguani më shumë sesa duhet. Pezeex përdor inteligjencën artificiale për t'ju ndihmuar të gjeni alternativa të ngjashme dhe më të lira për produktet që ju pëlqejnë, duke kursyer para me çdo blerje.",
    introOk: "E kuptova",
    introDontShow: "Mos e shfaq më këtë mesazh"
  },
  "Bosanski": {
    searchHistory: "Historija pretrage", clearHistory: "Obriši historiju", emptyHistory: "Historija je prazna",
    dashboard: "Kontrolna tabla",
    dir: "ltr",
    welcome: "Kako vam mogu pomoći danas?",
    description: "Unesite naziv bilo kojeg proizvoda ili podijelite link, a ja ću za samo nekoliko sekundi pronaći najbolje alternative za vas.",
    placeholder: "Unesite naziv proizvoda ili zalijepite link ovdje...",
    search: "Pretraži",
    searching: "Traženje najboljih alternativa...",
    generatingResponse: "Generisanje odgovora...",
    install: "Instalirajte aplikaciju",
    installDesc: "Dodajte na početni ekran za uštedu pri kupovini",
    menu: "Meni",
    contact: "Kontaktirajte nas",
    shareWebsite: "Podijelite web stranicu",
    changeLang: "Promijeni jezik",
    about: "O nama",
    back: "Nazad na glavni meni",
    support: "Podrška",
    chooseLang: "Odaberite jezik",
    aboutTitle: "O pezeex-u",
    aboutContent: "Nemojte plaćati više nego što trebate. Pezeex koristi vještačku inteligenciju da vam pomogne pronaći slične i povoljnije alternative za proizvode koje volite, štedeći vaš novac pri svakoj kupovini.",
    instagram: "Instagram", reddit: "Reddit",
    email: "E-pošta",
    similarity: "Sličnost",
    viewProduct: "Pogledaj proizvod",
    aiDisclaimer: "AI može napraviti greške, provjerite cijene i linkove prije kupovine.",
    aiSuggestions: "pezeex",
    noResults: "Nisu pronađene alternative za ovaj proizvod, pokušajte s drugom pretragom.",
    temuOffers: "Posebne ponude na Temu",
    copied: "Pojam za pretragu je kopiran! Zalijepite ga u trgovinu",
    checkPrice: "Provjeri lokalnu cijenu",
    iosInstall: "Instalirajte na iPhone",
    iosStep1: "Dodirnite dugme Podijeli",
    iosStep2: "Odaberite 'Dodaj na početni ekran'",
    iosSafariTip: "Napomena: Ako ne vidite ovu opciju, otvorite stranicu u Safari pregledniku.",
    introTitle: "Uštedite hiljade dolara godišnje uz pezeex!",
    introDesc: "Nemojte plaćati više nego što trebate. Pezeex koristi vještačku inteligenciju da vam pomogne pronaći slične i povoljnije alternative za proizvode koje volite, štedeći vaš novac pri svakoj kupovini.",
    introOk: "Razumijem",
    introDontShow: "Ne prikazuj više ovu poruku"
  },
  "Íslenska": {
    searchHistory: "Leitarsaga", clearHistory: "Hreinsa sögu", emptyHistory: "Sagan er tóm",
    dashboard: "Stjórnborð",
    dir: "ltr",
    welcome: "Hvernig get ég aðstoðað þig í dag?",
    description: "Sláðu inn nafn á hvaða vöru sem er eða deildu hlekk, og ég finn bestu valkostina fyrir þig á örfáum sekúndum.",
    placeholder: "Sláðu inn vöruheiti eða límdu hlekk hér...",
    search: "Leita",
    searching: "Leita að bestu valkostunum...",
    generatingResponse: "Býr til svar...",
    install: "Setja upp forritið",
    installDesc: "Bættu við á heimaskjáinn til að spara við innkaup",
    menu: "Valmynd",
    contact: "Hafðu samband",
    shareWebsite: "Deila vefsíðu",
    changeLang: "Breyta tungumáli",
    about: "Um okkur",
    back: "Aftur í aðalvalmynd",
    support: "Aðstoð",
    chooseLang: "Veldu tungumál",
    aboutTitle: "Um pezeex",
    aboutContent: "Ekki borga meira en nauðsynlegt er. Pezeex notar gervigreind til að hjálpa þér að finna svipaða og ódýrari valkosti við vörurnar sem þér líkar, og sparar þér peninga við öll kaup.",
    instagram: "Instagram", reddit: "Reddit",
    email: "Netfang",
    similarity: "Líkt",
    viewProduct: "Skoða vöru",
    aiDisclaimer: "Gervigreind getur gert mistök, vinsamlegast athugaðu verð og hlekki fyrir kaup.",
    aiSuggestions: "pezeex",
    noResults: "Engir valkostir fundust fyrir þessa vöru, prófaðu aðra leit.",
    temuOffers: "Sértilboð á Temu",
    copied: "Leitarorð afritað! Límdu það í verslunina",
    checkPrice: "Athuga staðbundið verð",
    iosInstall: "Setja upp á iPhone",
    iosStep1: "Ýttu á Deila hnappinn",
    iosStep2: "Veldu 'Bæta við heimaskjá'",
    iosSafariTip: "Athugið: Ef þú sérð ekki þennan valkost skaltu opna síðuna í Safari.",
    introTitle: "Sparaðu þúsundir dollara árlega með pezeex!",
    introDesc: "Ekki borga meira en nauðsynlegt er. Pezeex notar gervigreind til að hjálpa þér að finna svipaða og ódýrari valkosti við vörurnar sem þér líkar, og sparar þér peninga við öll kaup.",
    introOk: "Skilið",
    introDontShow: "Ekki sýna þessi skilaboð aftur"
  }
};

const Logo = ({ className }: { className?: string }) => (
  <svg viewBox="-20 -20 340 340" className={`text-foreground shrink-0 ${className}`} xmlns="http://www.w3.org/2000/svg">
    <defs>
      <mask id="tag-cut-logo">
        <rect x="-50" y="-50" width="400" height="400" fill="white" />
        <g transform="translate(170, 230) rotate(-10)">
          <path d="M 0 -40 L 35 -5 L 35 55 L -35 55 L -35 -5 Z" fill="black" stroke="black" strokeWidth="32" strokeLinejoin="round" />
        </g>
      </mask>
      <mask id="tag-hole-text-logo">
        <rect x="-100" y="-100" width="200" height="200" fill="white" />
        <circle cx="0" cy="-24" r="7" fill="black" />
        <text x="0" y="24" fontSize="58" fontFamily="sans-serif" fontWeight="900" fill="black" textAnchor="middle" dominantBaseline="central">$</text>
      </mask>
    </defs>
    <g mask="url(#tag-cut-logo)">
      <line x1="166" y1="166" x2="250" y2="250" stroke="currentColor" strokeWidth="36" strokeLinecap="round" />
      <circle cx="110" cy="110" r="80" fill="none" stroke="currentColor" strokeWidth="22" />
      <g fill="none" stroke="currentColor" strokeWidth="6">
        <circle cx="110" cy="110" r="52" />
        <line x1="110" y1="58" x2="110" y2="162" />
        <line x1="58" y1="110" x2="162" y2="110" />
        <ellipse cx="110" cy="110" rx="26" ry="52" />
        <ellipse cx="110" cy="110" rx="52" ry="26" />
      </g>
    </g>
    <path d="M 166 206 Q 190 190 205 205" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    <g transform="translate(170, 230) rotate(-10)">
      <path d="M 0 -40 L 35 -5 L 35 55 L -35 55 L -35 -5 Z" fill="currentColor" stroke="currentColor" strokeWidth="12" strokeLinejoin="round" mask="url(#tag-hole-text-logo)" />
    </g>
  </svg>
);

const BLOCKED_CLIENT_STORES = new Set([
  'search', 'google', 'google search', 'google shopping', 'bing', 'yahoo',
  'duckduckgo', 'yandex', 'baidu', 'web', 'web search', 'internet', 'online',
  'store', 'shop', 'marketplace', 'various', 'other', 'unknown', 'n/a', 'none',
  'any', 'local', 'pezeex', 'بحث', 'جوجل', 'قوقل', 'غوغل', 'محرك بحث',
  'بحث جوجل', 'بحث الويب', 'الويب', 'الإنترنت', 'الانترنت', 'متجر', 'متاجر',
  'متاجر أخرى', 'متاجر متنوعة', 'أخرى', 'غير محدد', 'متنوع'
]);

const isPrivateOrInternalHostClient = (hostname: string): boolean => {
  const h = (hostname || '').toLowerCase().trim().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  if (!h || h.length > 253) return true;
  if (
    h === 'localhost' ||
    h === 'metadata' ||
    h === 'metadata.google.internal' ||
    h === '::1' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h.endsWith('.lan') ||
    h.endsWith('.home') ||
    h.endsWith('.arpa') ||
    h.endsWith('.corp') ||
    h.endsWith('.intranet')
  ) {
    return true;
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(':')) {
    return true;
  }
  if (/^\d+$/.test(h) || /^0x[0-9a-f]+$/i.test(h)) {
    return true;
  }
  const labels = h.split('.');
  if (labels.every((lbl) => /^(?:\d+|0x[0-9a-f]+)$/i.test(lbl))) {
    return true;
  }
  return false;
};

const isValidStoreDomainClient = (domain: string): boolean => {
  const d = (domain || '').toLowerCase().trim();
  if (!d || d.length > 120 || isPrivateOrInternalHostClient(d)) return false;
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(d);
};

const sanitizeExternalHref = (rawUrl?: string): string => {
  if (!rawUrl || typeof rawUrl !== 'string' || /[\u0000-\u001F\u007F]/.test(rawUrl)) return '';
  let clean = rawUrl.trim().replace(/^[\s<\[\(]+|[\s>\]\)]+$/g, '');
  const match = clean.match(/(https?:\/\/[^\s\)]+)/i);
  if (match) {
    clean = match[1];
  } else if (!/^https?:\/\//i.test(clean) && clean.includes('.')) {
    clean = 'https://' + clean;
  }
  if (clean.startsWith('http://')) {
    clean = 'https://' + clean.slice(7);
  }
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:') return '';
    if (parsed.username || parsed.password) return '';
    if (parsed.port && parsed.port !== '443') return '';
    if (isPrivateOrInternalHostClient(parsed.hostname)) return '';
    return parsed.toString();
  } catch {
    return '';
  }
};

const isNonStoreResult = (store?: string, domain?: string, url?: string): boolean => {
  const s = (store || '').toLowerCase().trim();
  if (!s || s.length < 2 || BLOCKED_CLIENT_STORES.has(s)) return true;
  if (s.includes('google search') || s.includes('web search') || s.includes('بحث جوجل') || s.includes('محرك بحث')) {
    return true;
  }
  const d = (domain || '').toLowerCase().trim();
  if (d) {
    if (!isValidStoreDomainClient(d)) return true;
    if (d.includes('google.') || d.includes('bing.com') || d.includes('yahoo.com') || d.includes('duckduckgo.com') || d === 'search.com') {
      return true;
    }
  }
  const u = (url || '').toLowerCase();
  if (u && (u.includes('google.com/search') || u.includes('google.com/shopping') || u.includes('bing.com/search') || u.includes('search.yahoo.com') || u.includes('duckduckgo.com/'))) {
    return true;
  }
  return false;
};

const getLocalLogo = (store: string) => {
  const s = (store || '').toLowerCase().trim();
  
  if (s.includes('amazon') || s.includes('أمازون') || s.includes('امازون')) return 'amazon';
  if (s.includes('noon') || s.includes('نون')) return 'noon';
  if (s.includes('aliexpress') || s.includes('علي اكسبرس') || s.includes('علي إكسبريس')) return 'aliexpress';
  if (s.includes('jarir') || s.includes('جرير')) return 'jarir';
  if (s.includes('extra') || s.includes('إكسترا') || s.includes('اكسترا')) return 'extra';
  if (s.includes('ebay') || s.includes('إيباي') || s.includes('ايباي')) return 'ebay';
  if (s.includes('temu') || s.includes('تيمو')) return 'temu';
  if (s.includes('shein') || s.includes('شي ان') || s.includes('شي إن')) return 'shein';
  if (s.includes('alibaba') || s.includes('علي بابا')) return 'alibaba';
  if (s.includes('banggood') || s.includes('بانجوود') || s.includes('بانجود')) return 'banggood';
  if (s.includes('walmart') || s.includes('وول مارت') || s.includes('والمارت')) return 'walmart';
  if (s.includes('bestbuy') || s.includes('best buy') || s.includes('بست باي') || s.includes('بيست باي')) return 'bestbuy';
  if (s.includes('apple') || s.includes('آبل') || s.includes('ابل')) return 'apple';
  if (s.includes('samsung') || s.includes('سامسونج') || s.includes('سامسونغ')) return 'samsung';
  if (s.includes('anker') || s.includes('أنكر') || s.includes('انكر')) return 'anker';
  if (s.includes('carrefour') || s.includes('كارفور')) return 'carrefour';
  if (s.includes('lulu') || s.includes('لولو')) return 'lulu';
  if (s.includes('zaful') || s.includes('زافول')) return 'zaful';
  if (s.includes('geekbuying') || s.includes('جيك باينج') || s.includes('جيكباينج')) return 'geekbuying';
  if (s.includes('tvc-mall') || s.includes('tvcmall')) return 'tvcmall';
  if (s.includes('gshopper')) return 'gshopper';
  if (s.includes('lightinthebox')) return 'lightinthebox';
  if (s.includes('miniinthebox')) return 'miniinthebox';
  if (s.includes('myprotein') || s.includes('ماي بروتين')) return 'myprotein';
  if (s.includes('asos') || s.includes('اسوس') || s.includes('أسوس')) return 'asos';
  if (s.includes('newegg') || s.includes('نيوايج') || s.includes('نيو إيغ')) return 'newegg';
  if (s.includes('bhphoto') || s.includes('b&h') || s.includes('بي آند إتش')) return 'bhphotovideo';
  if (s.includes('ikea') || s.includes('ايكيا') || s.includes('إيكيا')) return 'ikea';
  if (s.includes('namshi') || s.includes('نمشي')) return 'namshi';
  if (s.includes('sivvi') || s.includes('سيفي')) return 'sivvi';
  if (s.includes('niceone') || s.includes('nice one') || s.includes('نايس ون')) return 'niceone';
  if (s.includes('target') || s.includes('تارجت') || s.includes('تارغت')) return 'target';
  if (s.includes('iherb') || s.includes('آي هيرب') || s.includes('اي هيرب')) return 'iherb';
  if (s.includes('sephora') || s.includes('سيفورا')) return 'sephora';
  if (s.includes('trendyol') || s.includes('ترينديول')) return 'trendyol';
  if (s.includes('nike') || s.includes('نايك') || s.includes('نايكي')) return 'nike';
  if (s.includes('adidas') || s.includes('أديداس') || s.includes('اديداس')) return 'adidas';
  if (s.includes('decathlon') || s.includes('ديكاتلون')) return 'decathlon';
  if (s.includes('centrepoint') || s.includes('سنتربوينت')) return 'centrepoint';
  if (s.includes('virgin') || s.includes('فيرجن')) return 'virginmegastore';
  if (s.includes('xcite') || s.includes('اكسايت') || s.includes('إكسايت')) return 'xcite';
  if (s.includes('goldenscent') || s.includes('قولدن سنت') || s.includes('جولدن سنت')) return 'goldenscent';
  if (s.includes('styli') || s.includes('ستايلي')) return 'styli';
  if (s.includes('ounass') || s.includes('أناس') || s.includes('اوناس')) return 'ounass';
  if (s.includes('farfetch') || s.includes('فارفيتش')) return 'farfetch';
  if (s.includes('etsy') || s.includes('اتسي') || s.includes('إتسي')) return 'etsy';
  if (s.includes('costco') || s.includes('كوستكو')) return 'costco';
  if (s.includes('homedepot') || s.includes('home depot') || s.includes('هوم ديبوت')) return 'homedepot';
  if (s.includes('xiaomi') || s.includes('شاومي')) return 'xiaomi';
  if (s.includes('sony') || s.includes('سوني')) return 'sony';
  if (s.includes('lenovo') || s.includes('لينوفو')) return 'lenovo';
  if (s.includes('dell') || s.includes('ديل')) return 'dell';
  if (s.includes('logitech') || s.includes('لوجيتيك')) return 'logitech';
  if (s.includes('jumia') || s.includes('جوميا')) return 'jumia';
  if (s.includes('nahdi') || s.includes('النهدي')) return 'nahdi';
  if (s.includes('saco') || s.includes('ساكو')) return 'saco';
  if (s.includes('almanea') || s.includes('المنيع')) return 'almanea';
  if (s.includes('panda') || s.includes('بنده')) return 'panda';
  if (s.includes('danube') || s.includes('الدانوب')) return 'danube';
  if (s.includes('zara') || s.includes('زارا')) return 'zara';
  if (s.includes('mango') || s.includes('مانجو')) return 'mango';
  if (s.includes('the outnet') || s.includes('theoutnet')) return 'theoutnet';
  if (s.includes('yoox')) return 'yoox';
  if (s.includes('luisaviaroma')) return 'luisaviaroma';
  if (s.includes('24s')) return '24s';
  if (s.includes('harrods') || s.includes('هارودز')) return 'harrods';
  if (s.includes('harvey nichols') || s.includes('harveynichols')) return 'harveynichols';
  if (s.includes('saks')) return 'saksfifthavenue';
  if (s.includes('revolve')) return 'revolve';
  if (s.includes('end clothing') || s.includes('endclothing')) return 'endclothing';
  if (s.includes('foot locker') || s.includes('footlocker')) return 'footlocker';
  if (s.includes('jd sports') || s.includes('jdsports')) return 'jdsports';
  if (s.includes('stockx')) return 'stockx';
  if (s.includes('space nk') || s.includes('spacenk')) return 'spacenk';
  if (s.includes('beauty bay') || s.includes('beautybay')) return 'beautybay';
  if (s.includes('strawberrynet')) return 'strawberrynet';
  if (s.includes('vitacost')) return 'vitacost';
  if (s.includes('garmin') || s.includes('جارمين')) return 'garmin';
  if (s.includes('dji')) return 'dji';
  if (s.includes('gopro')) return 'gopro';
  if (s.includes('sennheiser')) return 'sennheiser';
  if (s.includes('marshall') || s.includes('مارشال')) return 'marshall';
  if (s.includes('corsair')) return 'corsair';
  if (s.includes('steelseries')) return 'steelseries';
  if (s.includes('ugreen')) return 'ugreen';
  if (s.includes('asus') || s.includes('أسوس')) return 'asus';
  if (s.includes('acer') || s.includes('أيسر')) return 'acer';
  if (s.includes('tomtop')) return 'tomtop';
  if (s.includes('tissot') || s.includes('تيسو')) return 'tissot';
  if (s.includes('citizen') || s.includes('سيتيزن')) return 'citizen';
  if (s.includes('casio') || s.includes('كاسيو')) return 'casio';
  if (s.includes('charles') || s.includes('تشارلز')) return 'charleskeith';
  if (s.includes('coach') || s.includes('كوتش')) return 'coach';
  if (s.includes('michael kors') || s.includes('michaelkors') || s.includes('مايكل كورس')) return 'michaelkors';
  if (s === 'h&m' || s === 'hm' || s.includes('h&m') || s.includes('اتش اند ام') || s.includes('إتش آند إم')) return 'hm';
  if (s.includes('bloomingdale') || s.includes('بلومينغديلز')) return 'bloomingdales';
  
  // Just clean standard domains as fallback
  const clean = s.replace(/[^a-z0-9]/g, '');
  if (clean.length > 2) return clean;
  
  return 'default';
};

const StoreLogo = memo(({ 
  store, 
  domain: propDomain, 
  logoUrl: propLogoUrl, 
  inline, 
  fullFrame, 
  className 
}: { 
  store: string; 
  domain?: string; 
  logoUrl?: string; 
  inline?: boolean; 
  fullFrame?: boolean; 
  className?: string; 
}) => {
  const [errorStage, setErrorStage] = useState(0);

  useEffect(() => {
    setErrorStage(0);
  }, [store, propDomain, propLogoUrl]);
  
  const name = getLocalLogo(store);
  const isSquare = ['aliexpress', 'temu', 'myprotein', 'banggood', 'asos', 'noon', 'amazon'].includes(name);

  // Inferred or provided domain
  let domain = propDomain;
  if (!domain || domain.trim() === '') {
    if (name !== 'default') {
      const domainMap: Record<string, string> = {
        amazon: 'amazon.com',
        noon: 'noon.com',
        aliexpress: 'aliexpress.com',
        jarir: 'jarir.com',
        extra: 'extra.com',
        ebay: 'ebay.com',
        temu: 'temu.com',
        shein: 'shein.com',
        alibaba: 'alibaba.com',
        banggood: 'banggood.com',
        walmart: 'walmart.com',
        bestbuy: 'bestbuy.com',
        apple: 'apple.com',
        samsung: 'samsung.com',
        anker: 'anker.com',
        carrefour: 'carrefour.fr',
        lulu: 'luluhypermarket.com',
        geekbuying: 'geekbuying.com',
        newegg: 'newegg.com',
        bhphotovideo: 'bhphotovideo.com',
        asos: 'asos.com',
        myprotein: 'myprotein.com',
        zaful: 'zaful.com',
        tvcmall: 'tvcmall.com',
        gshopper: 'gshopper.com',
        lightinthebox: 'lightinthebox.com',
        miniinthebox: 'miniinthebox.com',
        ikea: 'ikea.com',
        namshi: 'namshi.com',
        sivvi: 'sivvi.com',
        niceone: 'niceonesa.com',
        target: 'target.com',
        iherb: 'iherb.com',
        sephora: 'sephora.com',
        trendyol: 'trendyol.com',
        nike: 'nike.com',
        adidas: 'adidas.com',
        decathlon: 'decathlon.com',
        centrepoint: 'centrepointstores.com',
        virginmegastore: 'virginmegastore.sa',
        xcite: 'xcite.com',
        goldenscent: 'goldenscent.com',
        styli: 'stylishop.com',
        ounass: 'ounass.com',
        farfetch: 'farfetch.com',
        etsy: 'etsy.com',
        costco: 'costco.com',
        homedepot: 'homedepot.com',
        xiaomi: 'mi.com',
        sony: 'sony.com',
        lenovo: 'lenovo.com',
        dell: 'dell.com',
        logitech: 'logitech.com',
        jumia: 'jumia.com.eg',
        nahdi: 'nahdionline.com',
        saco: 'saco.sa',
        almanea: 'almanea.sa',
        panda: 'panda.sa',
        danube: 'danube.sa',
        zara: 'zara.com',
        mango: 'mango.com',
        theoutnet: 'theoutnet.com',
        yoox: 'yoox.com',
        luisaviaroma: 'luisaviaroma.com',
        '24s': '24s.com',
        harrods: 'harrods.com',
        harveynichols: 'harveynichols.com',
        saksfifthavenue: 'saksfifthavenue.com',
        revolve: 'revolve.com',
        endclothing: 'endclothing.com',
        footlocker: 'footlocker.com',
        jdsports: 'jdsports.co.uk',
        stockx: 'stockx.com',
        spacenk: 'spacenk.com',
        beautybay: 'beautybay.com',
        strawberrynet: 'strawberrynet.com',
        vitacost: 'vitacost.com',
        garmin: 'garmin.com',
        dji: 'dji.com',
        gopro: 'gopro.com',
        sennheiser: 'sennheiser-hearing.com',
        marshall: 'marshall.com',
        corsair: 'corsair.com',
        steelseries: 'steelseries.com',
        ugreen: 'ugreen.com',
        asus: 'asus.com',
        acer: 'acer.com',
        tomtop: 'tomtop.com',
        tissot: 'tissotwatches.com',
        citizen: 'citizenwatch.com',
        casio: 'casio.com',
        charleskeith: 'charleskeith.com',
        coach: 'coach.com',
        michaelkors: 'michaelkors.com',
        hm: 'hm.com',
        bloomingdales: 'bloomingdales.com',
        johnlewis: 'johnlewis.com',
        currys: 'currys.co.uk',
        argos: 'argos.co.uk',
        otto: 'otto.de',
        mediamarkt: 'mediamarkt.de',
        mediaworld: 'mediaworld.it',
        galaxus: 'galaxus.ch',
        digitec: 'digitec.ch',
        zalando: 'zalando.de',
        bol: 'bol.com',
        coolblue: 'coolblue.nl',
        allegro: 'allegro.pl',
        cdiscount: 'cdiscount.com',
        fnac: 'fnac.com',
        darty: 'darty.com',
        boulanger: 'boulanger.com',
        pccomponentes: 'pccomponentes.com',
        elcorteingles: 'elcorteingles.es',
        lowes: 'lowes.com',
        macys: 'macys.com',
        nordstrom: 'nordstrom.com',
        wayfair: 'wayfair.com',
        canadiantire: 'canadiantire.ca',
        mercadolibre: 'mercadolibre.com.mx',
        mercadolivre: 'mercadolivre.com.br',
        magazineluiza: 'magazineluiza.com.br',
        magalu: 'magazineluiza.com.br'
      };
      domain = domainMap[name] || `${name}.com`;
    } else {
      const cleanStore = store.toLowerCase().replace(/[^a-z0-9]/g, '');
      domain = cleanStore.length > 2 ? `${cleanStore}.com` : undefined;
    }
  }

  const validDomain = domain && isValidStoreDomainClient(domain) ? domain.toLowerCase().trim() : '';

  const candidates: string[] = [];
  if (validDomain) {
    const encodedDomain = encodeURIComponent(validDomain);
    candidates.push(`https://www.google.com/s2/favicons?domain=${encodedDomain}&sz=128`);
    candidates.push(`https://icons.duckduckgo.com/ip3/${encodedDomain}.ico`);
  }

  const imgSrc = candidates[errorStage] || '';

  if (!imgSrc) {
    if (inline) return <Store size={12} className={className} />;
    if (fullFrame) {
      return (
        <div className={`w-full h-full flex flex-col items-center justify-center text-muted-foreground opacity-85 ${className || ''}`}>
          <div className="w-11 h-11 rounded-full bg-muted/70 flex items-center justify-center mb-1 font-bold text-xs uppercase tracking-wider text-foreground/80">
            {store ? store.slice(0, 2) : <Store size={18} />}
          </div>
          <span className="text-[11px] font-semibold truncate max-w-[96px]">{store}</span>
        </div>
      );
    }
    return null;
  }

  if (inline) {
    return (
      <img 
        src={imgSrc}
        alt={store} 
        className={`w-3.5 h-3.5 object-contain ${className || ''} dark:bg-white/90 dark:p-0.5 dark:rounded`}
        onError={() => setErrorStage(prev => prev + 1)} 
        loading="lazy"
      />
    );
  }

  if (fullFrame) {
    return (
      <div className={`w-full h-full flex items-center justify-center p-3 dark:bg-white/95 dark:rounded-lg ${className || ''}`}>
        <img 
          src={imgSrc}
          alt={store} 
          className="w-16 h-16 sm:w-20 sm:h-20 object-contain opacity-95 transition-transform duration-300 group-hover:scale-105 drop-shadow-xs rounded-lg"
          onError={() => setErrorStage(prev => prev + 1)} 
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div className={`shrink-0 flex items-center justify-center w-8 h-8 dark:bg-white/95 dark:p-1 dark:rounded-md ${isSquare ? 'rounded-md overflow-hidden' : ''}`}>
      <img 
        src={imgSrc}
        alt={store} 
        className="w-full h-full object-contain transition-transform duration-300"
        onError={() => setErrorStage(prev => prev + 1)} 
        loading="lazy"
      />
    </div>
  );
});

const BROWSER_LANG_MAP: Record<string, string> = {
  ar: "العربية",
  en: "English",
  hi: "हिन्दी",
  zh: "中文 (普通话)",
  es: "Español",
  fr: "Français",
  pt: "Português",
  de: "Deutsch",
  nl: "Nederlands",
  pl: "Polski",
  sr: "Srpski",
  sv: "Svenska",
  cs: "Čeština",
  da: "Dansk",
  no: "Norsk",
  nb: "Norsk",
  nn: "Norsk",
  fi: "Suomi",
  el: "Ελληνικά",
  hu: "Magyar",
  ro: "Română",
  uk: "Українська",
  bg: "Български",
  hr: "Hrvatski",
  sk: "Slovenčina",
  lt: "Lietuvių",
  sl: "Slovenščina",
  lv: "Latviešu",
  et: "Eesti",
  sq: "Shqip",
  bs: "Bosanski",
  is: "Íslenska",
  ja: "日本語",
  ru: "Русский",
  ur: "اردو",
  tr: "Türkçe",
  it: "Italiano",
  ko: "한국어",
  fa: "فارسی",
};

function getInitialLanguage(): string {
  if (typeof window === "undefined") return "English";
  try {
    const saved = localStorage.getItem("pezeex_language");
    if (saved && translations[saved]) return saved;
  } catch (e) {
    // Ignore error
  }

  try {
    const navLangs = navigator.languages && navigator.languages.length > 0 
      ? navigator.languages 
      : [navigator.language];

    for (const rawLang of navLangs) {
      if (!rawLang) continue;
      const code = rawLang.toLowerCase().split("-")[0].trim();
      if (BROWSER_LANG_MAP[code] && translations[BROWSER_LANG_MAP[code]]) {
        return BROWSER_LANG_MAP[code];
      }
    }
  } catch (e) {
    // Ignore error
  }

  const primaryLang = (navigator.language || "").toLowerCase();
  if (primaryLang.startsWith("ar")) {
    return "العربية";
  }
  return "English";
}

// Daily Search Limit Configuration (25 searches per day)
export const DAILY_SEARCH_LIMIT = 25;
const STORAGE_DAILY_SEARCH_KEY = "pezeex_daily_search_usage";

export function getTodayDateKey(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface ClientDailyUsage {
  date: string;
  count: number;
  remaining: number;
  isLimitReached: boolean;
}

export function getClientDailySearch(): ClientDailyUsage {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_DAILY_SEARCH_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.date === today && typeof parsed.count === "number") {
        const count = Math.max(0, parsed.count);
        return {
          date: today,
          count,
          remaining: Math.max(0, DAILY_SEARCH_LIMIT - count),
          isLimitReached: count >= DAILY_SEARCH_LIMIT,
        };
      }
    }
  } catch (e) {
    // Ignore parse errors
  }
  return {
    date: today,
    count: 0,
    remaining: DAILY_SEARCH_LIMIT,
    isLimitReached: false,
  };
}

export function incrementClientDailySearch(): ClientDailyUsage {
  const today = getTodayDateKey();
  const current = getClientDailySearch();
  const nextCount = current.count + 1;
  const usage: ClientDailyUsage = {
    date: today,
    count: nextCount,
    remaining: Math.max(0, DAILY_SEARCH_LIMIT - nextCount),
    isLimitReached: nextCount >= DAILY_SEARCH_LIMIT,
  };
  try {
    localStorage.setItem(STORAGE_DAILY_SEARCH_KEY, JSON.stringify({
      date: today,
      count: nextCount,
    }));
  } catch (e) {}
  return usage;
}

export function forceClientDailyLimitReached(): ClientDailyUsage {
  const today = getTodayDateKey();
  const usage: ClientDailyUsage = {
    date: today,
    count: DAILY_SEARCH_LIMIT,
    remaining: 0,
    isLimitReached: true,
  };
  try {
    localStorage.setItem(STORAGE_DAILY_SEARCH_KEY, JSON.stringify({
      date: today,
      count: DAILY_SEARCH_LIMIT,
    }));
  } catch (e) {}
  return usage;
}

export function getDailySearchesLeftText(count: number, lang: string): string {
  switch (lang) {
    case "العربية":
      return `متبقي ${count} عملية بحث اليوم`;
    case "English":
      return count === 1 ? `1 search left today` : `${count} searches left today`;
    case "Español":
      return count === 1 ? `1 búsqueda restante hoy` : `${count} búsquedas restantes hoy`;
    case "Français":
      return count === 1 ? `1 recherche restante aujourd'hui` : `${count} recherches restantes aujourd'hui`;
    case "Deutsch":
      return count === 1 ? `Heute noch 1 Suche übrig` : `Heute noch ${count} Suchen übrig`;
    case "Italiano":
      return count === 1 ? `Oggi rimane 1 ricerca` : `Oggi rimangono ${count} ricerche`;
    case "Português":
      return count === 1 ? `1 pesquisa restante hoje` : `${count} pesquisas restantes hoje`;
    case "Nederlands":
      return count === 1 ? `Vandaag nog 1 zoekopdracht over` : `Vandaag nog ${count} zoekopdrachten over`;
    case "Türkçe":
      return `Bugün ${count} arama hakkınız kaldı`;
    case "Русский":
      return `Сегодня осталось ${count} поисков`;
    case "Українська":
      return `Сьогодні залишилося ${count} пошуків`;
    case "Polski":
      return `Pozostało dziś ${count} wyszukiwań`;
    case "Čeština":
      return `Dnes zbývá ${count} vyhledávání`;
    case "Svenska":
      return `${count} sökningar kvar idag`;
    case "Dansk":
      return `${count} søgninger tilbage i dag`;
    case "Norsk":
      return `${count} søk igjen i dag`;
    case "Suomi":
      return `Tänään jäljellä ${count} hakua`;
    case "Ελληνικά":
      return `${count} αναζητήσεις απομένουν σήμερα`;
    case "Magyar":
      return `Ma még ${count} keresés maradt`;
    case "Română":
      return `${count} căutări rămase astăzi`;
    case "Български":
      return `Остават ${count} търсения за днес`;
    case "Hrvatski":
      return `Preostalo ${count} pretraga danas`;
    case "Slovenčina":
      return `Dnes zostáva ${count} vyhľadávaní`;
    case "Srpski":
      return `Preostalo ${count} pretraga danas`;
    case "Bosanski":
      return `Preostalo ${count} pretraga danas`;
    case "Slovenščina":
      return `Danes še ${count} iskanj`;
    case "Lietuvių":
      return `Šiandien liko ${count} paieškos`;
    case "Latviešu":
      return `Šodien atlikuši ${count} meklējumi`;
    case "Eesti":
      return `Täna on jäänud ${count} otsingut`;
    case "Shqip":
      return `${count} kërkime të mbetura sot`;
    case "Íslenska":
      return `${count} leitir eftir í dag`;
    case "हिन्दी":
      return `आज ${count} खोज शेष हैं`;
    case "اردو":
      return `آج ${count} تلاشیں باقی ہیں`;
    case "فارسی":
      return `امروز ${count} جستجو باقی مانده است`;
    case "中文 (普通话)":
      return `今日剩余 ${count} 次搜索`;
    case "日本語":
      return `本日の残り検索数: ${count}`;
    case "한국어":
      return `오늘 남은 검색 횟수: ${count}회`;
    default:
      return `${count} searches left today`;
  }
}


const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  // North & Latin America
  "America/New_York": "us",
  "America/Chicago": "us",
  "America/Denver": "us",
  "America/Los_Angeles": "us",
  "America/Phoenix": "us",
  "America/Anchorage": "us",
  "Pacific/Honolulu": "us",
  "America/Detroit": "us",
  "America/Indiana/Indianapolis": "us",
  "America/Toronto": "ca",
  "America/Vancouver": "ca",
  "America/Montreal": "ca",
  "America/Edmonton": "ca",
  "America/Winnipeg": "ca",
  "America/Halifax": "ca",
  "America/Mexico_City": "mx",
  "America/Cancun": "mx",
  "America/Monterrey": "mx",
  "America/Tijuana": "mx",
  "America/Sao_Paulo": "br",
  "America/Argentina/Buenos_Aires": "ar",
  "America/Buenos_Aires": "ar",
  "America/Santiago": "cl",
  "America/Bogota": "co",
  "America/Lima": "pe",
  // Europe
  "Europe/London": "gb",
  "Europe/Berlin": "de",
  "Europe/Paris": "fr",
  "Europe/Madrid": "es",
  "Europe/Rome": "it",
  "Europe/Amsterdam": "nl",
  "Europe/Warsaw": "pl",
  "Europe/Stockholm": "se",
  "Europe/Brussels": "be",
  "Europe/Vienna": "at",
  "Europe/Zurich": "ch",
  "Europe/Lisbon": "pt",
  "Europe/Dublin": "ie",
  "Europe/Copenhagen": "dk",
  "Europe/Oslo": "no",
  "Europe/Helsinki": "fi",
  "Europe/Prague": "cz",
  "Europe/Athens": "gr",
  "Europe/Budapest": "hu",
  "Europe/Bucharest": "ro",
  // Rest of World
  "Europe/Istanbul": "tr",
  "Asia/Istanbul": "tr",
  "Asia/Kolkata": "in",
  "Asia/Calcutta": "in",
  "Asia/Tokyo": "jp",
  "Australia/Sydney": "au",
  "Australia/Melbourne": "au",
  "Asia/Riyadh": "sa",
  "Asia/Dubai": "ae",
  "Africa/Cairo": "eg",
  "Asia/Kuwait": "kw",
  "Asia/Qatar": "qa",
  "Asia/Bahrain": "bh",
  "Asia/Muscat": "om",
  "Asia/Amman": "jo",
  "Asia/Beirut": "lb",
  "Asia/Baghdad": "iq",
  "Africa/Casablanca": "ma",
  "Africa/Algiers": "dz",
  "Africa/Tunis": "tn",
};

function inferCountryFromBrowser(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_TO_COUNTRY[tz]) {
      return TIMEZONE_TO_COUNTRY[tz];
    }
    const lang = (navigator.language || "").trim();
    const parts = lang.split("-");
    if (parts.length >= 2 && /^[a-zA-Z]{2}$/.test(parts[1])) {
      return parts[1].toLowerCase();
    }
  } catch {}
  return "us";
}

const MAX_SEARCH_CHARS = 1500;

type AppRoute = "home" | "about" | "contact" | "privacy" | "terms";

function getAppRouteFromPathname(pathname: string): AppRoute {
  const normalized = pathname.toLowerCase().replace(/\/+$/, "");
  if (normalized === "/about") return "about";
  if (normalized === "/contact") return "contact";
  if (normalized === "/privacy" || normalized === "/privacy-policy") {
    return "privacy";
  }
  if (normalized === "/terms" || normalized === "/terms-of-use") {
    return "terms";
  }
  return "home";
}

function getPathForRoute(route: AppRoute): string {
  switch (route) {
    case "about":
      return "/about";
    case "contact":
      return "/contact";
    case "privacy":
      return "/privacy-policy";
    case "terms":
      return "/terms-of-use";
    case "home":
    default:
      return "/";
  }
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState<AppRoute>(() =>
    getAppRouteFromPathname(window.location.pathname)
  );
  const activeLegalTab: LegalDocumentType | null =
    activeRoute === "privacy" || activeRoute === "terms" ? activeRoute : null;
  const [searchQuery, setSearchQuery] = useState(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("q");
      return q ? q.slice(0, MAX_SEARCH_CHARS) : "";
    } catch {
      return "";
    }
  });
  const [loading, setLoading] = useState(false);
  const [dailySearchUsage, setDailySearchUsage] = useState<ClientDailyUsage>(() => getClientDailySearch());
  const [showLimitDialog, setShowLimitDialog] = useState(false);
  const [searchProgress, setSearchProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);
  const [isConversationalRequest, setIsConversationalRequest] = useState(false);
  const [history, setHistory] = useState<{ type: "user" | "ai"; content: string | ProductAlternative[] | ProductsResponse }[]>([]);
  const [showLanguages, setShowLanguages] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [currentLang, setCurrentLang] = useState<string>(() => getInitialLanguage());
  const [userCountry, setUserCountry] = useState<string>(() => inferCountryFromBrowser());
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showIntroDialog, setShowIntroDialog] = useState(() => {
    if (getAppRouteFromPathname(window.location.pathname) !== "home") {
      return false;
    }
    return localStorage.getItem('hasDismissedIntro') !== 'true';
  });
  const [isIntroFromMenu, setIsIntroFromMenu] = useState(false);

  // PWA Install states
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallDialog, setShowInstallDialog] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [hasDismissedInstall, setHasDismissedInstall] = useState(() => {
    return localStorage.getItem('hasDismissedInstall') === 'true';
  });

  // Automatically update searchProgress when loading is active
  const isSearchFinishingRef = useRef(false);

  useEffect(() => {
    if (!loading) {
      setSearchProgress(0);
      isSearchFinishingRef.current = false;
      return;
    }

    setSearchProgress(0);
    isSearchFinishingRef.current = false;
    let animationFrameId: number;
    let currentProgress = 0;
    const startTime = Date.now();

    const updateProgress = () => {
      if (isSearchFinishingRef.current) {
        setSearchProgress(prev => {
          if (prev < 100) {
            // Speed up to 100% smoothly
            const next = prev + (100 - prev) * 0.18;
            return next > 99.4 ? 100 : next;
          }
          return 100;
        });
        if (loading) {
          animationFrameId = requestAnimationFrame(updateProgress);
        }
        return;
      }

      const elapsed = Date.now() - startTime;
      
      // Asymptotically approach 98%. Decelerating over time.
      // e^(-elapsed/8000) will decay smoothly, making progress approach 98% beautifully without stopping.
      const target = 98 * (1 - Math.exp(-elapsed / 8000));
      
      // Smooth linear interpolation (lerp) for micro-interactions
      currentProgress += (target - currentProgress) * 0.04;
      
      setSearchProgress(currentProgress);

      if (loading) {
        animationFrameId = requestAnimationFrame(updateProgress);
      }
    };

    animationFrameId = requestAnimationFrame(updateProgress);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [loading]);

  useEffect(() => {
    if (!loading) {
      setMessageIndex(0);
      return;
    }
    const interval = setInterval(() => {
      setMessageIndex(prev => (prev + 1) % 6);
    }, 3000);
    return () => clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDarkMode]);

  // Detect user country via IP (GeoJS primary + server proxy header fallback + browser timezone fallback)
  useEffect(() => {
    let active = true;
    const locCtrl = new AbortController();
    const locTimer = setTimeout(() => locCtrl.abort(), 4000);

    fetch('/api/location', { signal: locCtrl.signal })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (active && data && typeof data.country === 'string' && /^[a-zA-Z]{2}$/.test(data.country)) {
          setUserCountry(data.country.toLowerCase());
        }
      })
      .catch(() => {});

    fetch('https://get.geojs.io/v1/ip/country.json', { signal: locCtrl.signal })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (active && data && typeof data.country === 'string' && /^[a-zA-Z]{2}$/.test(data.country)) {
          setUserCountry(data.country.toLowerCase());
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      clearTimeout(locTimer);
      locCtrl.abort();
    };
  }, []);

  // PWA logic
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    
    // Check if device is iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  // Keep daily search usage in sync across tabs and day transitions (auto-reset on new day)
  useEffect(() => {
    const refreshDailyUsage = () => {
      setDailySearchUsage(getClientDailySearch());
    };

    window.addEventListener('focus', refreshDailyUsage);
    document.addEventListener('visibilitychange', refreshDailyUsage);
    const interval = setInterval(refreshDailyUsage, 30000); // Check every 30s to detect midnight rollover

    return () => {
      window.removeEventListener('focus', refreshDailyUsage);
      document.removeEventListener('visibilitychange', refreshDailyUsage);
      clearInterval(interval);
    };
  }, []);

  const legalLabels = legalMenuTranslations[currentLang] || legalMenuTranslations["English"];
  const t = { ...translations[currentLang], ...(installTranslations[currentLang] || {}), ...legalLabels };
  const activeMessages = loadingMessages[currentLang] || loadingMessages["English"];
  const displayMessage = activeMessages[messageIndex % activeMessages.length];

  const navigateToRoute = (route: AppRoute) => {
    const targetPath = getPathForRoute(route);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ route }, "", targetPath);
    }
    setActiveRoute(route);
    if (route !== "home") {
      setShowIntroDialog(false);
    }
  };

  const openLegalPage = (tab: LegalDocumentType) => {
    navigateToRoute(tab);
  };

  const closeLegalPage = () => {
    navigateToRoute("home");
  };

  // Keep browser history navigation in sync with app pages
  useEffect(() => {
    const handlePopState = () => {
      setActiveRoute(getAppRouteFromPathname(window.location.pathname));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Register and bind WebMCP tools for in-browser AI agents
  useEffect(() => {
    registerWebMcpTools();
    return bindWebMcpUiHandlers({
      onNavigate: (page) => {
        if (page === "privacy-policy") navigateToRoute("privacy");
        else if (page === "terms-of-use") navigateToRoute("terms");
        else navigateToRoute(page);
      },
      onSearchResults: (query, result) => {
        navigateToRoute("home");
        const safeQuery = typeof query === "string" ? query.slice(0, MAX_SEARCH_CHARS) : "";
        const safeAlternatives = (Array.isArray(result.alternatives) ? (result.alternatives as ProductAlternative[]) : [])
          .map((item): ProductAlternative | null => {
            if (!item || typeof item !== "object") return null;
            const safeExactUrl = sanitizeExternalHref(item.exactUrl || item.link);
            const safeAffiliateLink = sanitizeExternalHref(item.link || item.exactUrl);
            const preferredLink = safeAffiliateLink || safeExactUrl;
            if (!preferredLink || isNonStoreResult(item.store, item.storeDomain, safeExactUrl || preferredLink)) {
              return null;
            }
            return { ...item, exactUrl: safeExactUrl || preferredLink, link: preferredLink, isPromo: Boolean(item.isPromo) };
          })
          .filter((item): item is ProductAlternative => item !== null);
        setHistory([
          { type: "user", content: safeQuery },
          {
            type: "ai",
            content: {
              message: typeof result.message === "string" ? result.message.slice(0, 400) : undefined,
              alternatives: safeAlternatives,
            },
          },
        ]);
      },
    });
  }, []);

  // Update page title and canonical link when navigating between routes
  useEffect(() => {
    const routeTitles: Record<AppRoute, string> = {
      home: "Pezeex | AI Shopping Assistant for Cheaper Alternatives",
      about: "About Pezeex | AI Shopping Assistant",
      contact: "Contact Pezeex | Support & Inquiries",
      privacy: "Privacy Policy | Pezeex",
      terms: "Terms of Use | Pezeex",
    };
    document.title = routeTitles[activeRoute];
    const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalEl) {
      const path = getPathForRoute(activeRoute);
      canonicalEl.href = `https://pezeex.com${path}`;
    }
  }, [activeRoute]);

  // Sync document language and text direction attributes
  useEffect(() => {
    try {
      document.documentElement.lang = currentLang === "العربية" ? "ar" : (currentLang === "English" ? "en" : "auto");
      if (t?.dir) {
        document.documentElement.dir = t.dir;
      }
    } catch (e) {}
  }, [currentLang, t?.dir]);

  const handleShareWebsite = async () => {
    const url = window.location.href;
    const shareData = {
      title: 'pezeex',
      text: t.description,
      url: url,
    };
    if (navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.error('Error sharing', err);
      }
    } else if (navigator.share) {
      try {
        await navigator.share({ title: 'pezeex', url });
      } catch (err) {
        console.error('Error sharing', err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
      } catch (err) {
        console.error('Failed to copy', err);
      }
    }
  };

  const languages = [
    { name: "English", native: "English" },
    { name: "Hindi", native: "हिन्दी" },
    { name: "Mandarin", native: "中文 (普通话)" },
    { name: "Spanish", native: "Español" },
    { name: "French", native: "Français" },
    { name: "Portuguese", native: "Português" },
    { name: "German", native: "Deutsch" },
    { name: "Dutch", native: "Nederlands" },
    { name: "Polish", native: "Polski" },
    { name: "Serbian", native: "Srpski" },
    { name: "Swedish", native: "Svenska" },
    { name: "Czech", native: "Čeština" },
    { name: "Danish", native: "Dansk" },
    { name: "Norwegian", native: "Norsk" },
    { name: "Finnish", native: "Suomi" },
    { name: "Greek", native: "Ελληνικά" },
    { name: "Hungarian", native: "Magyar" },
    { name: "Romanian", native: "Română" },
    { name: "Ukrainian", native: "Українська" },
    { name: "Bulgarian", native: "Български" },
    { name: "Croatian", native: "Hrvatski" },
    { name: "Slovak", native: "Slovenčina" },
    { name: "Lithuanian", native: "Lietuvių" },
    { name: "Slovenian", native: "Slovenščina" },
    { name: "Latvian", native: "Latviešu" },
    { name: "Estonian", native: "Eesti" },
    { name: "Albanian", native: "Shqip" },
    { name: "Bosnian", native: "Bosanski" },
    { name: "Icelandic", native: "Íslenska" },
    { name: "Japanese", native: "日本語" },
    { name: "Russian", native: "Русский" },
    { name: "Urdu", native: "اردو" },
    { name: "Turkish", native: "Türkçe" },
    { name: "Italian", native: "Italiano" },
    { name: "Korean", native: "한국어" },
    { name: "Persian", native: "فارسی" },
    { name: "Arabic", native: "العربية" }
  ];

  const handleSearch = async (e?: any, queryOverride?: string) => {
    if (e) e.preventDefault();
    const queryToSearch = (queryOverride || searchQuery).slice(0, MAX_SEARCH_CHARS);
    if (!queryToSearch.trim() || loading) return;

    // Check client daily search limit (25 searches per day)
    const currentUsage = getClientDailySearch();
    if (currentUsage.isLimitReached) {
      setDailySearchUsage(currentUsage);
      setShowLimitDialog(true);
      return;
    }

    // Detect if this is likely a conversational intent rather than a product search
    const q = queryToSearch.trim().toLowerCase();
    const isConv = q.length < 3 || 
                  /^(كيف|ما|من|هل|متى|اين|ماذا|لماذا|ايش|بكم|وش|كم)\b/i.test(q) || 
                  q.endsWith("؟") || 
                  q.endsWith("?") || 
                  /^(who|what|where|when|why|how|can|is|are|do|does|hi|hello|hey)\b/i.test(q);
    const isUrl = /(?:https?:\/\/|www\.|[a-z0-9-]+\.[a-z]{2,}\/)/i.test(q);
    setIsConversationalRequest(!isUrl && isConv);

    const currentQuery = queryToSearch;
    setSearchQuery("");
    setLoading(true);

    // Track usage in browser
    const nextUsage = incrementClientDailySearch();
    setDailySearchUsage(nextUsage);
    
    // Set current search only (do not accumulate previous search sentences)
    setHistory([{ type: "user", content: currentQuery }]);

    try {
      const mapItem = (item: ProductAlternative): ProductAlternative | null => {
        const safeExactUrl = sanitizeExternalHref(item.exactUrl || item.link);
        const safeAffiliateLink = sanitizeExternalHref(item.link || item.exactUrl);
        const preferredLink = safeAffiliateLink || safeExactUrl;
        if (!preferredLink || isNonStoreResult(item.store, item.storeDomain, safeExactUrl || preferredLink)) {
          return null;
        }

        let searchTerm = item.searchKey || currentQuery || "product";

        // Remove URLs from search term just in case
        searchTerm = searchTerm.replace(/https?:\/\/[^\s]+/g, '');
        // Ensure searchTerm is clean. Remove any hallucinated Arabic text, parentheses, brackets, etc.
        searchTerm = searchTerm.replace(/[\u0600-\u06FF\(\)\[\]\{\}«»""]/g, ' ').replace(/\s+/g, ' ').trim();
        if (!searchTerm || searchTerm.length < 2) searchTerm = "gadget";
        // Limit string length to avoid wildly long searches which return 0 results
        if (searchTerm.length > 50) searchTerm = searchTerm.substring(0, 50).trim();

        return { ...item, exactUrl: safeExactUrl || preferredLink, link: preferredLink, isPromo: Boolean(item.isPromo) };
      };

      const buildMappedResponse = (resData: ProductsResponse | ProductAlternative[] | null): ProductsResponse | ProductAlternative[] => {
        if (resData && 'alternatives' in resData) {
          const mappedAlts = (resData.alternatives || [])
            .map(mapItem)
            .filter((item): item is ProductAlternative => item !== null && item.link !== "");
          return {
            alternatives: mappedAlts,
            message: typeof resData.message === "string" ? resData.message.slice(0, 400) : undefined
          } as ProductsResponse;
        }
        if (resData && Array.isArray(resData)) {
          return resData
            .map(mapItem)
            .filter((item): item is ProductAlternative => item !== null && item.link !== "");
        }
        return { alternatives: [], message: undefined };
      };

      const response = await getProductAlternativesStream(currentQuery, currentLang, (partial) => {
        const mappedPartial = buildMappedResponse(partial);
        setHistory([
          { type: "user", content: currentQuery },
          { type: "ai", content: mappedPartial }
        ]);
      }, userCountry);

      const mappedResponse = buildMappedResponse(response);

      // Complete progress smoothly without artificial blocking sleep
      isSearchFinishingRef.current = true;

      // Show current search and AI response
      setHistory([
        { type: "user", content: currentQuery },
        { type: "ai", content: mappedResponse }
      ]);
    } catch (error: any) {
      console.error("Search error:", error);
      isSearchFinishingRef.current = true;

      const isRateLimitHit = error?.status === 429 || 
        error?.message?.includes("25") || 
        error?.message?.includes("35") || 
        error?.message?.includes("الحد المسموح") || 
        error?.message?.toLowerCase()?.includes("rate limit");

      if (isRateLimitHit) {
        const lockedUsage = forceClientDailyLimitReached();
        setDailySearchUsage(lockedUsage);
        setShowLimitDialog(true);
      }
      
      let cleanErrMsg = error?.message || "";
      try {
        if (cleanErrMsg.startsWith("{") && cleanErrMsg.endsWith("}")) {
          const parsedErr = JSON.parse(cleanErrMsg);
          cleanErrMsg = parsedErr.details || parsedErr.error || parsedErr.message || "";
        }
      } catch {
        // keep cleanErrMsg
      }

      const isExplicitServiceNotice =
        /خدمة البحث غير متاحة|لم يتم العثور على متاجر مطابقة|temporarily unavailable|no matching stores were found/i.test(cleanErrMsg);

      const isTimeoutOrServerErr = !isExplicitServiceNotice && Boolean(
        error?.isTimeout ||
        error?.isServerError ||
        error?.name === "AbortError" ||
        (typeof error?.status === "number" && error.status >= 500) ||
        /timed?\s*out|unable to fetch|failed to fetch|network/i.test(cleanErrMsg)
      );

      let userNotice = isRateLimitHit
        ? (currentLang === "العربية"
            ? "لقد وصلت إلى الحد المسموح به لعمليات البحث (25 عملية بحث). يرجى المحاولة لاحقاً."
            : "You have reached the daily search limit of 25 searches. Please try again tomorrow.")
        : error?.isAuthRedirect && cleanErrMsg
          ? cleanErrMsg
          : isExplicitServiceNotice
            ? cleanErrMsg
            : isTimeoutOrServerErr
              ? (currentLang === "العربية"
                  ? "حدث تأخر مؤقت في استجابة الخادم، يرجى إعادة المحاولة."
                  : "Temporary server delay or connection issue. Please try again.")
              : (t.noResults || (currentLang === "العربية" ? "لم نتمكن من جلب البدائل حالياً. يرجى المحاولة مرة أخرى." : "Unable to fetch alternatives right now. Please try again."));

      if (!isRateLimitHit && !error?.isAuthRedirect && !isExplicitServiceNotice) {
        if (cleanErrMsg.toLowerCase().includes("api key") || cleanErrMsg.toLowerCase().includes("not configured")) {
          userNotice = currentLang === "العربية"
            ? "خدمة البحث غير متاحة مؤقتاً. يرجى المحاولة لاحقاً."
            : "Search service is temporarily unavailable. Please try again later.";
        } else if (!isTimeoutOrServerErr && cleanErrMsg && !cleanErrMsg.includes("404") && cleanErrMsg.length < 120) {
          userNotice = `${userNotice} (${cleanErrMsg})`;
        }
      }

      setHistory([
        { type: "user", content: currentQuery },
        { 
          type: "ai", 
          content: { 
            alternatives: [], 
            message: userNotice
          } as ProductsResponse 
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handlePinClick = async () => {
    if (deferredPrompt) {
      // Trigger the native install prompt
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      // Always show manual instructions if explicitly clicked and no native prompt available
      setShowInstallDialog(true);
    }
  };

  const handleDismissInstall = () => {
    setShowInstallDialog(false);
    setHasDismissedInstall(true);
    localStorage.setItem('hasDismissedInstall', 'true');
  };

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden" dir={t.dir}>
      {/* Header */}
      <header className="w-full h-12 sm:h-14 bg-background/95 backdrop-blur-md border-b border-border flex items-center justify-between px-4 sm:px-8 shrink-0 z-50 sticky top-0 transition-colors duration-300">
        {/* Start Section */}
        <div className="flex flex-1 items-center justify-start z-50">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-9 w-9 sm:h-10 sm:w-10 rounded-full text-foreground hover:bg-muted active:scale-90 transition-all duration-200"
            onClick={handlePinClick}
          >
            <Pin size={20} className="sm:w-6 sm:h-6" />
          </Button>
        </div>

        {/* Center Logo */}
        <div className="flex shrink-0 items-center justify-center z-50">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              if (activeRoute !== "home") {
                navigateToRoute("home");
              }
            }}
            className="text-foreground text-xl sm:text-2xl font-black tracking-[0.1em] sm:tracking-[0.15em] leading-none mb-[-2px] uppercase hover:opacity-80 transition-opacity"
          >
            Pezeex
          </a>
        </div>

        {/* End Section */}
        <div className="flex flex-1 items-center justify-end z-50">
          <Sheet onOpenChange={(open) => {
            if (!open) {
              setShowLanguages(false);
              setShowContact(false);
            }
          }}>
            <SheetTrigger render={<Button variant="ghost" size="icon" className="h-9 w-9 sm:h-10 sm:w-10 rounded-full text-foreground hover:bg-muted active:scale-90 transition-all duration-200" />}>
              <Menu size={20} className="sm:w-6 sm:h-6" />
            </SheetTrigger>
            
            <SheetContent side={t.dir === "rtl" ? "right" : "left"} className="w-[300px] sm:w-[350px] flex flex-col h-full p-0">
              <div className="p-6 pb-2">
                <SheetHeader className={t.dir === "rtl" ? "text-right" : "text-left"}>
                  <SheetTitle className="text-2xl font-bold text-primary">
                  {showLanguages ? t.chooseLang : showContact ? t.contact : t.menu}
                  </SheetTitle>
                </SheetHeader>
              </div>
              
              <div className="flex-1 overflow-hidden flex flex-col min-h-0">
                <AnimatePresence mode="wait">
                  {!showLanguages && !showContact ? (
                    <motion.div 
                      key="main-menu"
                      initial={{ opacity: 0, x: t.dir === "rtl" ? 20 : -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: t.dir === "rtl" ? -20 : 20 }}
                      className={`flex flex-col gap-2 p-6 pt-2 overflow-y-auto custom-scrollbar ${t.dir === "rtl" ? "text-right" : "text-left"}`}
                    >
                      <button 
                        onClick={() => setShowContact(true)}
                        className={`flex items-center gap-3 p-4 rounded-xl hover:bg-primary/5 transition-colors group ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}
                      >
                        {t.dir === "ltr" && <Phone className="text-emerald-500" size={22} />}
                        <span className="text-lg font-medium group-hover:text-primary">{t.contact}</span>
                        {t.dir === "rtl" && <Phone className="text-emerald-500" size={22} />}
                      </button>

                      <button 
                        onClick={handleShareWebsite}
                        className={`flex items-center gap-3 p-4 rounded-xl hover:bg-primary/5 transition-colors group ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}
                      >
                        {t.dir === "ltr" && <Share2 className="text-sky-500" size={22} />}
                        <span className="text-lg font-medium group-hover:text-primary">{t.shareWebsite}</span>
                        {t.dir === "rtl" && <Share2 className="text-sky-500" size={22} />}
                      </button>

                      <button 
                        onClick={() => setIsDarkMode(!isDarkMode)}
                        className={`flex items-center gap-3 p-4 rounded-xl hover:bg-primary/5 transition-colors group ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}
                      >
                        {t.dir === "ltr" && (isDarkMode ? <Sun className="text-amber-500" size={22} /> : <Moon className="text-indigo-400" size={22} />)}
                        <span className="text-lg font-medium group-hover:text-primary">
                          {isDarkMode ? (t.lightMode || (currentLang === "العربية" ? "الوضع النهاري" : "Light Mode")) : (t.darkMode || (currentLang === "العربية" ? "الوضع الليلي" : "Dark Mode"))}
                        </span>
                        {t.dir === "rtl" && (isDarkMode ? <Sun className="text-amber-500" size={22} /> : <Moon className="text-indigo-400" size={22} />)}
                      </button>

                      <button 
                        onClick={() => setShowLanguages(true)}
                        className={`flex items-center gap-3 p-4 rounded-xl hover:bg-primary/5 transition-colors group ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}
                      >
                        {t.dir === "ltr" && <Languages className="text-primary" size={22} />}
                        <div className={`flex flex-col ${t.dir === "rtl" ? "items-end" : "items-start"}`}>
                          <span className="text-lg font-medium group-hover:text-primary">{t.changeLang}</span>
                          <span className="text-xs text-muted-foreground">{currentLang}</span>
                        </div>
                        {t.dir === "rtl" && <Languages className="text-primary" size={22} />}
                      </button>

                      <SheetClose 
                        onClick={() => {
                          setIsIntroFromMenu(true);
                          setShowIntroDialog(true);
                        }}
                        className={`w-full flex items-center gap-3 p-4 rounded-xl hover:bg-primary/5 transition-colors group ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}
                      >
                        {t.dir === "ltr" && <Info className="text-blue-500" size={22} />}
                        <span className="text-lg font-medium group-hover:text-primary">{t.about}</span>
                        {t.dir === "rtl" && <Info className="text-blue-500" size={22} />}
                      </SheetClose>

                      <SheetClose 
                        onClick={() => openLegalPage("privacy")}
                        className={`w-full flex items-center gap-3 p-4 rounded-xl hover:bg-primary/5 transition-colors group ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}
                      >
                        {t.dir === "ltr" && <ShieldCheck className="text-emerald-600 dark:text-emerald-400" size={22} />}
                        <span className="text-lg font-medium group-hover:text-primary">{t.privacyPolicy}</span>
                        {t.dir === "rtl" && <ShieldCheck className="text-emerald-600 dark:text-emerald-400" size={22} />}
                      </SheetClose>

                      <SheetClose 
                        onClick={() => openLegalPage("terms")}
                        className={`w-full flex items-center gap-3 p-4 rounded-xl hover:bg-primary/5 transition-colors group ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}
                      >
                        {t.dir === "ltr" && <FileText className="text-muted-foreground" size={22} />}
                        <span className="text-lg font-medium group-hover:text-primary">{t.termsOfUse}</span>
                        {t.dir === "rtl" && <FileText className="text-muted-foreground" size={22} />}
                      </SheetClose>

                      <a 
                        href="https://paypal.me/AbdullahAlbukhari37"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className={`flex items-center gap-3 p-4 rounded-xl hover:bg-primary/5 transition-colors group ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}
                      >
                        {t.dir === "ltr" && <Heart className="text-red-500" size={22} />}
                        <span className="text-lg font-medium group-hover:text-primary">{t.support}</span>
                        {t.dir === "rtl" && <Heart className="text-red-500" size={22} />}
                      </a>
                    </motion.div>
                  ) : showLanguages ? (
                    <motion.div 
                      key="lang-menu"
                      initial={{ opacity: 0, x: t.dir === "rtl" ? -20 : 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: t.dir === "rtl" ? 20 : -20 }}
                      className="flex flex-col h-full overflow-hidden"
                    >
                      <div className="px-6 shrink-0">
                        <Button 
                          variant="ghost" 
                          className={`w-full gap-2 mb-4 text-primary ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}
                          onClick={() => setShowLanguages(false)}
                        >
                          {t.dir === "ltr" && <ChevronLeft size={18} className="rotate-180" />}
                          {t.back}
                          {t.dir === "rtl" && <ChevronLeft size={18} />}
                        </Button>
                      </div>
                      <div className="flex-1 px-6 overflow-y-auto custom-scrollbar">
                        <div className="flex flex-col gap-2 pb-10">
                          {languages.map((lang) => (
                            <button
                              key={lang.name}
                              onClick={() => {
                                setCurrentLang(lang.native);
                                try {
                                  localStorage.setItem("pezeex_language", lang.native);
                                } catch (e) {}
                                setShowLanguages(false);
                              }}
                              className={`flex items-center justify-between p-4 rounded-xl transition-all ${
                                currentLang === lang.native 
                                ? "bg-primary text-primary-foreground shadow-md" 
                                : "hover:bg-primary/5 text-foreground"
                              }`}
                            >
                              <span className="text-sm opacity-70">{lang.name}</span>
                              <span className="text-lg font-bold">{lang.native}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  ) : showContact ? (
                    <motion.div 
                      key="contact-menu"
                      initial={{ opacity: 0, x: t.dir === "rtl" ? -20 : 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: t.dir === "rtl" ? 20 : -20 }}
                      className="flex flex-col h-full overflow-hidden"
                    >
                      <div className="px-6 shrink-0">
                        <Button 
                          variant="ghost" 
                          className={`w-full gap-2 mb-4 text-primary ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}
                          onClick={() => setShowContact(false)}
                        >
                          {t.dir === "ltr" && <ChevronLeft size={18} className="rotate-180" />}
                          {t.back}
                          {t.dir === "rtl" && <ChevronLeft size={18} />}
                        </Button>
                      </div>
                      <div className="flex-1 px-6 overflow-y-auto custom-scrollbar">
                        <div className="flex flex-col gap-4 pb-10">
                          <a 
                            href="https://www.instagram.com/itti_fc4321?igsh=cHNuOGczbHc5OGd2&utm_source=qr" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className={`flex items-center gap-4 p-4 rounded-xl bg-primary/5 hover:bg-primary/10 transition-all group ${t.dir === "rtl" ? "flex-row-reverse" : "flex-row"}`}
                          >
                            <div className="w-12 h-12 rounded-full bg-pink-500/10 flex items-center justify-center text-pink-500 group-hover:scale-110 transition-transform">
                              <Instagram size={24} />
                            </div>
                            <div className={`flex flex-col ${t.dir === "rtl" ? "items-end" : "items-start"}`}>
                              <span className="text-sm text-muted-foreground">{t.instagram}</span>
                              <span className="text-base font-bold text-primary">@itti_fc4321</span>
                            </div>
                          </a>
                          <a 
                            href="mailto:contact@pezeex.com"
                            className={`flex items-center gap-4 p-4 rounded-xl bg-primary/5 hover:bg-primary/10 transition-all group ${t.dir === "rtl" ? "flex-row-reverse" : "flex-row"}`}
                          >
                            <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center text-red-500 group-hover:scale-110 transition-transform">
                              <Mail size={24} />
                            </div>
                            <div className={`flex flex-col ${t.dir === "rtl" ? "items-end" : "items-start"}`}>
                              <span className="text-sm text-muted-foreground">{t.email}</span>
                              <span className="text-base font-bold text-primary">contact@pezeex.com</span>
                            </div>
                          </a>
                          <a 
                            href="https://www.reddit.com/u/ExternalAd2358/?utm_source=share&utm_medium=ios_app&utm_name=ioscss&utm_content=1&utm_term=1" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className={`flex items-center gap-4 p-4 rounded-xl bg-primary/5 hover:bg-primary/10 transition-all group ${t.dir === "rtl" ? "flex-row-reverse" : "flex-row"}`}
                          >
                            <div className="w-12 h-12 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-500 group-hover:scale-110 transition-transform">
                              <RedditIcon size={24} />
                            </div>
                            <div className={`flex flex-col ${t.dir === "rtl" ? "items-end" : "items-start"}`}>
                              <span className="text-sm text-muted-foreground">{t.reddit}</span>
                              <span className="text-base font-bold text-primary">u/ExternalAd2358</span>
                            </div>
                          </a>
                        </div>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {activeLegalTab ? (
        <LegalPage
          activeTab={activeLegalTab}
          onSelectTab={openLegalPage}
          onBack={closeLegalPage}
        />
      ) : activeRoute === "about" || activeRoute === "contact" ? (
        <InfoPage
          page={activeRoute}
          onNavigate={navigateToRoute}
        />
      ) : (
      <>
      {/* Conversation Area */}
      <main className={`flex-1 w-full relative ${history.length > 0 ? "overflow-y-auto custom-scrollbar" : "overflow-hidden"}`}>
        <div className={`max-w-4xl mx-auto px-6 py-8 min-h-full flex flex-col ${history.length === 0 ? "justify-center" : "justify-start"}`}>
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center">
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-28 h-28 flex items-center justify-center text-foreground mb-6"
              >
                <svg viewBox="-20 -20 340 340" className="w-full h-full text-foreground drop-shadow-sm" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <defs>
                    <mask id="tag-cut-2">
                      <rect x="-50" y="-50" width="400" height="400" fill="white" />
                      <g transform="translate(170, 230) rotate(-10)">
                        <path d="M 0 -40 L 35 -5 L 35 55 L -35 55 L -35 -5 Z" fill="black" stroke="black" strokeWidth="32" strokeLinejoin="round" />
                      </g>
                    </mask>
                    <mask id="tag-hole-text-2">
                      <rect x="-100" y="-100" width="200" height="200" fill="white" />
                      <circle cx="0" cy="-24" r="7" fill="black" />
                      <text x="0" y="24" fontSize="58" fontFamily="sans-serif" fontWeight="900" fill="black" textAnchor="middle" dominantBaseline="central">$</text>
                    </mask>
                  </defs>
                  <g mask="url(#tag-cut-2)">
                    <line x1="166" y1="166" x2="250" y2="250" stroke="currentColor" strokeWidth="36" strokeLinecap="round" />
                    <circle cx="110" cy="110" r="80" fill="none" stroke="currentColor" strokeWidth="22" />
                    <g fill="none" stroke="currentColor" strokeWidth="6">
                      <circle cx="110" cy="110" r="52" />
                      <line x1="110" y1="58" x2="110" y2="162" />
                      <line x1="58" y1="110" x2="162" y2="110" />
                      <ellipse cx="110" cy="110" rx="26" ry="52" />
                      <ellipse cx="110" cy="110" rx="52" ry="26" />
                    </g>
                  </g>
                  <path d="M 166 206 Q 190 190 205 205" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                  <g transform="translate(170, 230) rotate(-10)">
                    <path d="M 0 -40 L 35 -5 L 35 55 L -35 55 L -35 -5 Z" fill="currentColor" stroke="currentColor" strokeWidth="12" strokeLinejoin="round" mask="url(#tag-hole-text-2)" />
                  </g>
                </svg>
              </motion.div>
              <h1 className="text-3xl sm:text-4xl font-extrabold mb-3 sm:mb-4 tracking-tight text-foreground">{t.welcome}</h1>
              <p className="text-muted-foreground text-lg sm:text-xl max-w-lg leading-relaxed">
                {t.description}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-8 justify-start h-full">
              <h1 className="sr-only">Pezeex — AI Shopping Assistant</h1>
              {history.map((msg, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex flex-col ${msg.type === "user" ? (t.dir === "rtl" ? "items-start" : "items-end") : (t.dir === "rtl" ? "items-end" : "items-start")}`}
                >
                  {msg.type === "user" ? (
                    <div className={`bg-primary text-primary-foreground px-6 py-3 rounded-2xl shadow-sm max-w-[80%] ${t.dir === "rtl" ? "rounded-tr-none" : "rounded-tl-none"}`}>
                      <p className="text-lg font-medium">{msg.content as string}</p>
                    </div>
                  ) : (
                    <div className="w-full">
                      <div className={`flex items-center gap-2 mb-4 ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}>
                        {t.dir === "ltr" && (
                          <div className="p-1 rounded-full flex items-center justify-center bg-primary/5 text-primary">
                            <Logo className="w-5 h-5" />
                          </div>
                        )}
                        <span className="text-lg font-black text-primary tracking-tight">pezeex</span>
                        {t.dir === "rtl" && (
                          <div className="p-1 rounded-full flex items-center justify-center bg-primary/5 text-primary">
                            <Logo className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-8 w-full">
                        {(() => {
                          const content = msg.content as any;
                          const renderCards = (items: ProductAlternative[], sectionTitle: string, isExact: boolean = false) => {
                            if (!items || items.length === 0) return null;

                            return (
                              <div className="flex flex-col gap-4 mt-2">
                                {sectionTitle && (
                                  <h2 className={`font-bold text-xl mb-1 text-foreground flex items-center gap-2 ${t.dir === "rtl" ? "text-right" : "text-left"}`}>
                                    {sectionTitle}
                                  </h2>
                                )}
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-4">
                                  {items.map((item, idx) => {
                                    const uniqueId = `${i}-${isExact ? 'exact' : 'alt'}-${idx}`;
                                    const isPromo = item.isPromo;
                                    const isGeekbuying = item.store.toLowerCase().includes('geekbuying');
                                    
                                    // Premium minimal black & white monochrome styling
                                    let cardStyle = "border-border/60 bg-card hover:bg-accent/40 hover:border-foreground/30 hover:shadow-sm hover:-translate-y-0.5";
                                    let badgeStyle = "bg-muted text-foreground border border-border/60";
                                    let buttonStyle = "bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs font-medium";
                                    let iconColor = "text-foreground font-bold";

                                    if (isExact) {
                                      cardStyle = "border-foreground/40 bg-accent/30 hover:bg-accent/50 hover:border-foreground/60 hover:shadow-sm hover:-translate-y-0.5";
                                      badgeStyle = "bg-foreground text-background font-semibold";
                                      buttonStyle = "bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs font-medium";
                                      iconColor = "text-foreground font-bold";
                                    } else if (isPromo) {
                                      cardStyle = "border-border/80 bg-muted/40 hover:bg-muted/60 hover:border-foreground/40 hover:shadow-sm hover:-translate-y-0.5";
                                      badgeStyle = "bg-foreground/10 text-foreground border border-foreground/20 font-semibold";
                                      buttonStyle = "bg-foreground text-background hover:bg-foreground/90 shadow-xs font-medium";
                                      iconColor = "text-foreground font-bold";
                                    }

                                    return (
                                      <Card 
                                        key={idx} 
                                        className={`group relative rounded-xl transition-all duration-300 overflow-hidden flex flex-col p-2.5 sm:p-3 h-full justify-between ${cardStyle}`}
                                      >
                                        <div>
                                          {/* Store Logo Container */}
                                          <div className="w-full h-24 sm:h-28 bg-muted/30 dark:bg-white/95 relative flex items-center justify-center p-1.5 rounded-lg border border-border/10 overflow-hidden mb-2">
                                            <StoreLogo 
                                              store={item.store}
                                              domain={item.storeDomain}
                                              logoUrl={item.logoUrl}
                                              fullFrame
                                              className="p-2"
                                            />
                                          </div>

                                          {/* Title & Badges */}
                                          <div className="flex flex-col gap-1.5 mb-2">
                                            <div className={`flex flex-wrap gap-1 ${t.dir === "rtl" ? "justify-end" : "justify-start"}`}>
                                              <Badge className={`rounded-full px-1.5 py-0.5 text-[8px] font-semibold items-center whitespace-nowrap shadow-xs flex ${badgeStyle}`}>
                                                <StoreLogo store={item.store} domain={item.storeDomain} logoUrl={item.logoUrl} inline className={t.dir === "rtl" ? "ml-1" : "mr-1"} />
                                                <span>{isExact ? item.store : isPromo ? (currentLang === "العربية" ? "عرض خاص" : "Special Deal") : item.store}</span>
                                              </Badge>
                                              {isGeekbuying && (
                                                <Badge variant="outline" className="text-[8px] bg-muted/80 text-foreground border-border/60 shadow-none rounded-full px-1 flex items-center">
                                                  EU & NA
                                                </Badge>
                                              )}
                                            </div>

                                            <h3 className={`text-[10px] sm:text-[11px] font-semibold leading-tight line-clamp-2 text-foreground/90 tracking-tight ${t.dir === "rtl" ? "text-right font-medium" : "text-left"}`}>
                                              {item.name}
                                            </h3>
                                            {item.description && (
                                              <p className={`text-[9px] sm:text-[10px] leading-snug line-clamp-2 text-muted-foreground ${t.dir === "rtl" ? "text-right" : "text-left"}`}>
                                                {item.description}
                                              </p>
                                            )}
                                          </div>
                                        </div>

                                        {/* Footer Action area */}
                                        <div className="mt-2 flex items-center justify-between gap-1.5 pt-1.5 border-t border-border/40 shrink-0">
                                          <div className={`flex items-center text-[10px] sm:text-[11px] font-bold tracking-tight ${iconColor}`}>
                                            <Tag size={9} className={t.dir === "rtl" ? "ml-0.5" : "mr-0.5"} />
                                            <span>{item.price && item.price !== '-' ? item.price : (currentLang === "العربية" ? "السعر عند البائع" : "Check Price")}</span>
                                          </div>

                                          {sanitizeExternalHref(item.link) ? (
                                            <Button 
                                              render={
                                                <a 
                                                  href={sanitizeExternalHref(item.link)} 
                                                  target="_blank" 
                                                  rel="noopener"
                                                  referrerPolicy="origin"
                                                />
                                              }
                                              nativeButton={false}
                                              size="xs"
                                              className={`shrink-0 rounded-md h-6 px-2 shadow-xs group/btn overflow-hidden relative ${buttonStyle}`}
                                            >
                                              <span className="relative z-10 flex items-center gap-0.5 text-[9px] sm:text-[10px]">
                                                {t.viewProduct}
                                                <MousePointerClick size={9} className={`transition-transform duration-300 ${t.dir === "rtl" ? "group-hover/btn:-translate-x-0.5" : "group-hover/btn:translate-x-0.5"}`} />
                                              </span>
                                            </Button>
                                          ) : (
                                            <Button 
                                              size="xs"
                                              disabled={true}
                                              className={`shrink-0 rounded-md h-6 px-2 shadow-xs group/btn overflow-hidden relative ${buttonStyle}`}
                                            >
                                              <span className="relative z-10 flex items-center gap-0.5 text-[9px] sm:text-[10px]">
                                                {currentLang === "العربية" ? "غير متاح" : "N/A"}
                                              </span>
                                            </Button>
                                          )}
                                        </div>
                                      </Card>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          };

                          if (Array.isArray(content)) {
                            // old format
                            return content.length > 0 ? renderCards(content, "", false) : (
                              <div className="text-center py-4 text-muted-foreground">{t.noResults}</div>
                            );
                          } else if (content && typeof content === 'object') {
                            const alternatives = content.alternatives || [];
                            const message = content.message;
                            
                            if (alternatives.length === 0 && !message) {
                              return <div className="text-center py-4 text-muted-foreground">{t.noResults}</div>;
                            }
                            
                            const exactMatches = alternatives.filter((item: ProductAlternative) => item.matchType === "exact");
                            const similarAlternatives = alternatives.filter((item: ProductAlternative) => item.matchType !== "exact");
                            const hasHybridSplit = exactMatches.length > 0 && similarAlternatives.length > 0;
                            const allExplicitAlternative =
                              alternatives.length > 0 &&
                              alternatives.every((item: ProductAlternative) => item.matchType === "alternative");
                            const singleSectionTitle =
                              exactMatches.length > 0 && similarAlternatives.length === 0
                                ? (currentLang === "العربية" ? "المنتج المطلوب في المتاجر" : "Direct Store Matches")
                                : allExplicitAlternative
                                  ? (currentLang === "العربية" ? "بدائل حقيقية مشابهة وأوفر" : "Cheaper Similar Alternatives")
                                  : (currentLang === "العربية" ? "الخيارات المقترحة" : "Suggested Options");

                            return (
                              <>
                                {message && (
                                  <div className="bg-muted/30 border border-border p-4 rounded-xl mb-6 text-sm text-foreground whitespace-pre-wrap leading-relaxed shadow-sm">
                                    {message}
                                  </div>
                                )}
                                {hasHybridSplit ? (
                                  <>
                                    {renderCards(
                                      exactMatches,
                                      currentLang === "العربية" ? "المنتج المطلوب في المتاجر" : "Direct Store Matches",
                                      true
                                    )}
                                    {renderCards(
                                      similarAlternatives,
                                      currentLang === "العربية" ? "بدائل حقيقية مشابهة وأوفر" : "Cheaper Similar Alternatives",
                                      false
                                    )}
                                  </>
                                ) : (
                                  renderCards(
                                    alternatives,
                                    singleSectionTitle,
                                    exactMatches.length > 0 && similarAlternatives.length === 0
                                  )
                                )}
                              </>
                            );
                          }
                          return null;
                        })()}
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
              {loading && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="w-full max-w-md mx-auto my-6 p-5 rounded-3xl bg-card/60 border border-border/40 shadow-xl backdrop-blur-md flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary flex-shrink-0">
                        <Loader2 size={16} className="animate-spin text-primary" />
                      </div>
                      <div className="relative h-6 flex-1 min-w-0 flex items-center">
                        <AnimatePresence mode="wait">
                          <motion.span
                            key={messageIndex}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.35, ease: "easeInOut" }}
                            className="text-xs sm:text-sm font-semibold tracking-wide text-foreground absolute truncate w-full"
                          >
                            {isConversationalRequest ? t.generatingResponse : displayMessage}
                          </motion.span>
                        </AnimatePresence>
                      </div>
                    </div>
                    <span className="text-xs sm:text-sm font-black font-mono tracking-wider text-primary flex-shrink-0">
                      {Math.round(searchProgress)}%
                    </span>
                  </div>

                  {/* Progress bar container */}
                  <div className="relative w-full h-3 bg-muted/40 rounded-full overflow-hidden border border-border/10 shadow-inner">
                    {/* Progress bar fill */}
                    <motion.div 
                      className="absolute top-0 bottom-0 left-0 bg-primary rounded-full"
                      style={{ width: `${searchProgress}%` }}
                      transition={{ type: "spring", stiffness: 80, damping: 15 }}
                    >
                      {/* Smooth Shimmer overlay without pulsing */}
                      <div className="absolute inset-0 progress-shimmer-bg opacity-30" />
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                    </motion.div>
                  </div>


                </motion.div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Bottom Input Area */}
      <footer className="w-full p-4 md:p-6 bg-gradient-to-t from-background via-background to-transparent shrink-0">
        <div className="max-w-4xl mx-auto">
          {dailySearchUsage.isLimitReached && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => setShowLimitDialog(true)}
              className="mb-3 p-3.5 px-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium shadow-sm cursor-pointer hover:bg-amber-500/15 transition-all"
            >
              <div className="flex items-center gap-2.5">
                <ShieldAlert size={18} className="text-amber-500 shrink-0" />
                <span>
                  {currentLang === "العربية"
                    ? "لقد وصلت إلى الحد المسموح به لعمليات البحث (25 عملية بحث). يرجى المحاولة لاحقاً."
                    : (t.limitReached || "You have reached the allowed daily search limit (25 searches). Please try again later.")}
                </span>
              </div>
              <Badge variant="outline" className="shrink-0 bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                {DAILY_SEARCH_LIMIT} / {DAILY_SEARCH_LIMIT}
              </Badge>
            </motion.div>
          )}

          <form 
            onSubmit={handleSearch}
            autoComplete="off"
            noValidate
            toolname="search_product_alternatives"
            tooldescription="Search Pezeex for similar, lower-priced product alternatives across trusted online stores by product name or product URL."
            className="relative group"
          >
            <Input 
              id="pezeex-search-input"
              name="query"
              type="text"
              aria-label={t.placeholder}
              toolparamtitle="Product Query or URL"
              toolparamdescription="Product name, model number, or store product URL to find cheaper alternatives for."
              maxLength={MAX_SEARCH_CHARS}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              data-lpignore="true"
              data-form-type="other"
              placeholder={dailySearchUsage.isLimitReached ? (t.dailyLimitExceededShort || "تم استنفاد الحد اليومي (25 بحثاً)") : t.placeholder}
              className={`h-14 text-base rounded-2xl border-2 border-primary/20 focus-visible:border-primary focus-visible:ring-primary/20 transition-all shadow-xl bg-background/50 backdrop-blur-md ${t.dir === "rtl" ? "pr-12 pl-16" : "pl-12 pr-16"} ${dailySearchUsage.isLimitReached ? "opacity-75 cursor-pointer border-amber-500/30" : ""}`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value.slice(0, MAX_SEARCH_CHARS))}
              onClick={() => {
                if (dailySearchUsage.isLimitReached) {
                  setShowLimitDialog(true);
                }
              }}
              disabled={loading}
            />
            <div className={`absolute top-1/2 -translate-y-1/2 text-primary/40 group-focus-within:text-primary transition-colors ${t.dir === "rtl" ? "right-4" : "left-4"}`}>
              <Search size={20} />
            </div>
            <Button 
              type="submit"
              aria-label={t.search}
              disabled={loading || !searchQuery.trim()}
              className={`absolute top-1/2 -translate-y-1/2 h-10 w-10 p-0 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg disabled:opacity-50 disabled:bg-primary/30 ${t.dir === "rtl" ? "left-2" : "right-2"}`}
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : <Search size={20} />}
            </Button>
          </form>

          {searchQuery.length >= 750 && (
            <div className={`mt-1.5 px-2 text-[11px] font-medium ${t.dir === "rtl" ? "text-left" : "text-right"} ${searchQuery.length >= MAX_SEARCH_CHARS ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}>
              {searchQuery.length} / {MAX_SEARCH_CHARS}
            </div>
          )}

          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground mt-2.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary/5 border border-primary/10 select-none">
              <span className="font-medium">
                {getDailySearchesLeftText(dailySearchUsage.remaining, currentLang)}
              </span>
            </span>
            <span className="hidden sm:inline opacity-30" aria-hidden="true">·</span>
            <span>{t.aiDisclaimer}</span>
            <span className="opacity-30" aria-hidden="true">·</span>
            <a
              href="/privacy-policy"
              onClick={(e) => {
                e.preventDefault();
                openLegalPage("privacy");
              }}
              className="hover:text-foreground underline-offset-4 hover:underline transition-colors whitespace-nowrap"
            >
              {t.privacyPolicy}
            </a>
            <span className="opacity-30" aria-hidden="true">·</span>
            <a
              href="/terms-of-use"
              onClick={(e) => {
                e.preventDefault();
                openLegalPage("terms");
              }}
              className="hover:text-foreground underline-offset-4 hover:underline transition-colors whitespace-nowrap"
            >
              {t.termsOfUse}
            </a>
          </nav>
        </div>
      </footer>
      </>
      )}

      {/* Manual Install Dialog */}
      <Dialog open={showInstallDialog} onOpenChange={(open) => !open && handleDismissInstall()}>
        <DialogContent showCloseButton={false} className={`max-w-[400px] ${t.dir === "rtl" ? "text-right" : "text-left"}`}>
          <DialogHeader>
            <DialogTitle>{t.install || "Add to Home Screen"}</DialogTitle>
            <DialogDescription>
              {t.installDesc || "Add this site to your home screen to save time every time you shop"}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            {isIOS ? (
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>1. {t.iosStep1 || "Tap the Share button at the bottom of your screen."}</p>
                <p>2. {t.iosStep2 || "Scroll down and tap Add to Home Screen."}</p>
                {t.iosSafariTip && <p className="text-xs opacity-70 mt-2">{t.iosSafariTip}</p>}
              </div>
            ) : (
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>1. {t.androidStep1 || "Tap the browser menu (usually three dots)."}</p>
                <p>2. {t.androidStep2 || "Select Add to Home Screen or Install App."}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleDismissInstall}>
              {t.installDismiss || "Dismiss"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Welcome / Intro Dialog */}
      <AnimatePresence>
        {showIntroDialog && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-lg"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="relative w-full max-w-sm bg-card/90 border border-border/60 shadow-2xl rounded-3xl p-5 md:p-6 flex flex-col items-center text-center overflow-hidden"
            >
              
              {/* Logo container */}
              <div className="relative mb-4 flex items-center justify-center">
                <Logo className="w-16 h-16 text-primary" />
              </div>

              {/* Title */}
              <h2 className="text-lg sm:text-xl font-black text-foreground mb-3 tracking-tight leading-tight">
                {t.introTitle || "وفّر آلاف الدولارات سنوياً مع pezeex!"}
              </h2>

              {/* Description */}
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-6 whitespace-pre-line">
                {t.introDesc || "مرحباً بك في pezeex! نحن نساعدك في البحث عن بدائل حقيقية وأرخص لأي منتج تريده باستخدام الذكاء الاصطناعي، لتتفادى الأسعار المبالغ فيها وتوفر آلاف الدولارات سنوياً عند التسوق."}
              </p>

              {/* Action Buttons */}
              <div className="w-full flex flex-col gap-2">
                <Button 
                  onClick={() => setShowIntroDialog(false)}
                  className="w-full rounded-2xl h-10 text-xs sm:text-sm font-bold bg-primary hover:bg-primary/95 text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-300 hover:scale-[1.01] active:scale-[0.99]"
                >
                  {t.introOk || "حسناً، فهمت"}
                </Button>
                
                {!isIntroFromMenu && (
                  <Button 
                    variant="outline"
                    onClick={() => {
                      localStorage.setItem('hasDismissedIntro', 'true');
                      setShowIntroDialog(false);
                    }}
                    className="w-full rounded-2xl h-10 text-xs sm:text-sm font-medium border-border/80 hover:bg-muted text-muted-foreground transition-all duration-300 hover:scale-[1.01] active:scale-[0.99]"
                  >
                    {t.introDontShow || "لا تظهر هذه الرسالة مرة أخرى"}
                  </Button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Daily Search Limit Reached Dialog */}
      <Dialog open={showLimitDialog} onOpenChange={setShowLimitDialog}>
        <DialogContent className={`max-w-[420px] p-6 rounded-3xl border border-border/80 bg-card/95 backdrop-blur-2xl shadow-2xl ${t.dir === "rtl" ? "text-right" : "text-left"}`}>
          <div className="flex flex-col items-center text-center space-y-4 pt-1">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/10">
              <ShieldAlert size={34} className="text-amber-500" />
            </div>

            <DialogHeader className="space-y-2 text-center w-full">
              <DialogTitle className="text-xl font-bold tracking-tight text-foreground text-center">
                {currentLang === "العربية" ? "حد البحث اليومي" : (t.limitReachedTitle || "Daily Search Limit")}
              </DialogTitle>
              <DialogDescription className="text-sm font-medium text-foreground/90 leading-relaxed px-1 text-center">
                {currentLang === "العربية" 
                  ? "لقد وصلت إلى الحد المسموح به لعمليات البحث (25 عملية بحث). يرجى المحاولة لاحقاً."
                  : (t.limitReached || "You have reached the allowed daily search limit (25 searches). Please try again later.")
                }
              </DialogDescription>
            </DialogHeader>

            <div className="w-full bg-muted/60 rounded-2xl p-4 border border-border/60 text-xs space-y-2.5">
              <div className="flex justify-between items-center text-muted-foreground font-medium">
                <span>{currentLang === "العربية" ? "عمليات البحث المستهلكة اليوم:" : "Daily searches used today:"}</span>
                <span className="font-bold text-foreground">
                  {Math.min(DAILY_SEARCH_LIMIT, dailySearchUsage.count)} / {DAILY_SEARCH_LIMIT}
                </span>
              </div>
              <div className="w-full bg-border/80 rounded-full h-2.5 overflow-hidden">
                <div 
                  className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${Math.min(100, (dailySearchUsage.count / DAILY_SEARCH_LIMIT) * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground pt-1">
                <Clock size={12} className="text-amber-500 shrink-0" />
                <span>
                  {currentLang === "العربية"
                    ? "يتجدد الرصيد تلقائياً كل يوم جديد."
                    : (t.limitResetNote || "Your search quota renews automatically every new day.")
                  }
                </span>
              </div>
            </div>

            <DialogFooter className="w-full sm:justify-center pt-2">
              <Button 
                onClick={() => setShowLimitDialog(false)}
                className="w-full rounded-xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 h-11 transition-transform active:scale-[0.99]"
              >
                {currentLang === "العربية" ? "حسناً، فهمت" : (t.introOk || "OK, Understood")}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Background Decoration */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-foreground/5 via-background to-background">
        <div className="absolute top-[10%] right-[10%] w-[40%] h-[40%] bg-foreground/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[20%] left-[10%] w-[30%] h-[30%] bg-foreground/5 rounded-full blur-[120px]" />
      </div>

    </div>
  );
}
