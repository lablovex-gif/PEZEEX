import { isPrivateOrInternalHost } from "./serverUrlAnalyzer";

const TAKEADS_RESOLVE_ENDPOINT = "https://api.takeads.com/v1/product/monetize-api/v2/resolve";
const TAKEADS_MERCHANT_ENDPOINT = "https://api.takeads.com/v1/product/monetize-api/v2/merchant";

const TAKEADS_CATALOG_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const TAKEADS_REQUEST_TIMEOUT_MS = 6500;
const TAKEADS_MAX_URLS_PER_BATCH = 60;
const TAKEADS_MAX_MERCHANT_SYNC_PAGES = 150; // full active catalog sync (~85-100 pages)

type RegionTag = "GLOBAL" | "US" | "CA" | "UK" | "EU" | "ME" | "APAC" | "LATAM";

interface CandidateStore {
  name: string;
  domain: string;
  probeUrl: string;
  regions: RegionTag[];
  categories: string[];
}

// Curated regional & global retail probe list verified live against PUT /v2/resolve
// + multi-hop redirect health verification so only working, active merchants are served.
const CANDIDATE_STORES: CandidateStore[] = [
  // Global / Cross-border General Marketplaces
  { name: "Amazon", domain: "amazon.com", probeUrl: "https://www.amazon.com/s?k=electronics", regions: ["GLOBAL", "US", "CA", "ME", "LATAM", "APAC"], categories: ["marketplace"] },
  { name: "AliExpress", domain: "aliexpress.com", probeUrl: "https://www.aliexpress.com/w/wholesale-electronics.html", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC", "LATAM"], categories: ["marketplace"] },
  { name: "DHgate", domain: "dhgate.com", probeUrl: "https://www.dhgate.com/wholesale/search.do?searchkey=electronics", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC", "LATAM"], categories: ["marketplace", "wholesale"] },
  { name: "eBay", domain: "ebay.com", probeUrl: "https://www.ebay.com/sch/i.html?_nkw=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC"], categories: ["marketplace"] },
  { name: "Alibaba", domain: "alibaba.com", probeUrl: "https://www.alibaba.com/trade/search?SearchText=kitchen", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC", "LATAM"], categories: ["marketplace", "wholesale"] },
  { name: "Temu", domain: "temu.com", probeUrl: "https://www.temu.com/search_result.html?search_key=electronics", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC", "LATAM"], categories: ["marketplace", "budget"] },

  // Watches, Jewelry & Eyewear Specialists
  { name: "Jomashop", domain: "jomashop.com", probeUrl: "https://www.jomashop.com/search?q=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC"], categories: ["watches", "timepieces", "eyewear", "sunglasses", "jewelry", "perfume", "fragrance", "bags"] },
  { name: "Ashford", domain: "ashford.com", probeUrl: "https://www.ashford.com/search?q=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC"], categories: ["watches", "timepieces", "jewelry", "eyewear", "sunglasses"] },
  { name: "Chrono24", domain: "chrono24.com", probeUrl: "https://www.chrono24.com/search/index.htm?query=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC"], categories: ["watches", "timepieces"] },
  { name: "Fossil", domain: "fossil.com", probeUrl: "https://www.fossil.com/en-us/search/?q=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["watches", "timepieces", "smartwatches", "bags", "jewelry"] },
  { name: "Swarovski", domain: "swarovski.com", probeUrl: "https://www.swarovski.com/en-US/search/?text=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC"], categories: ["jewelry", "watches"] },
  { name: "Sunglass Hut", domain: "sunglasshut.com", probeUrl: "https://www.sunglasshut.com/us/search?q=sunglasses", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["eyewear", "sunglasses"] },
  { name: "Ray-Ban", domain: "ray-ban.com", probeUrl: "https://www.ray-ban.com/usa/search?q=sunglasses", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["eyewear", "sunglasses"] },

  // Luxury, Fashion, Shoes & Accessories
  { name: "Farfetch", domain: "farfetch.com", probeUrl: "https://www.farfetch.com/shopping/search/items.aspx?q=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME", "APAC"], categories: ["clothing", "apparel", "shoes", "sneakers", "footwear", "bags", "watches", "jewelry", "eyewear", "sunglasses"] },
  { name: "SSENSE", domain: "ssense.com", probeUrl: "https://www.ssense.com/en-us/men?q=shoes", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME", "APAC"], categories: ["clothing", "apparel", "shoes", "sneakers", "footwear", "bags", "eyewear", "sunglasses", "jewelry"] },
  { name: "Selfridges", domain: "selfridges.com", probeUrl: "https://www.selfridges.com/US/en/cat/?freeText=watch", regions: ["GLOBAL", "UK", "US", "CA", "EU", "ME", "APAC"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "watches", "jewelry", "beauty", "skincare", "makeup", "perfume", "fragrance", "cookware", "tableware", "decor"] },
  { name: "Cettire", domain: "cettire.com", probeUrl: "https://www.cettire.com/search?q=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME", "APAC"], categories: ["clothing", "apparel", "shoes", "sneakers", "footwear", "bags", "watches", "eyewear", "sunglasses"] },
  { name: "Mytheresa", domain: "mytheresa.com", probeUrl: "https://www.mytheresa.com/us/en/men/search/watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME", "APAC"], categories: ["clothing", "apparel", "shoes", "sneakers", "footwear", "bags", "jewelry", "eyewear", "sunglasses"] },
  { name: "MR PORTER", domain: "mrporter.com", probeUrl: "https://www.mrporter.com/en-us/mens/search/watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME", "APAC"], categories: ["clothing", "apparel", "shoes", "sneakers", "footwear", "bags", "watches", "eyewear", "sunglasses"] },
  { name: "NET-A-PORTER", domain: "net-a-porter.com", probeUrl: "https://www.net-a-porter.com/en-us/shop/search/watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME", "APAC"], categories: ["clothing", "apparel", "shoes", "sneakers", "footwear", "bags", "watches", "jewelry", "beauty", "skincare", "makeup"] },
  { name: "YesStyle", domain: "yesstyle.com", probeUrl: "https://www.yesstyle.com/en/list.html?q=skincare", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME", "APAC"], categories: ["beauty", "skincare", "makeup", "haircare", "clothing", "apparel", "shoes", "bags"] },
  { name: "SHEIN", domain: "shein.com", probeUrl: "https://www.shein.com/pdsearch/fashion/", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC", "LATAM"], categories: ["clothing", "apparel", "shoes", "footwear", "bags"] },
  { name: "ASOS", domain: "asos.com", probeUrl: "https://www.asos.com/us/search/?q=jacket", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["clothing", "apparel", "shoes", "sneakers", "footwear", "bags"] },
  { name: "Zara", domain: "zara.com", probeUrl: "https://www.zara.com/us/en/search?searchTerm=jacket", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "perfume"] },
  { name: "LightInTheBox", domain: "lightinthebox.com", probeUrl: "https://www.lightinthebox.com/index.php?main_page=advanced_search_result&keyword=dress", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC", "LATAM"], categories: ["clothing", "apparel", "lighting", "decor"] },
  { name: "Etsy", domain: "etsy.com", probeUrl: "https://www.etsy.com/search?q=gift", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["handmade", "jewelry", "decor", "art", "bags"] },

  // Sports, Sneakers & Outdoor
  { name: "Nike", domain: "nike.com", probeUrl: "https://www.nike.com/w?q=shoes", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME", "APAC"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running", "clothing", "apparel"] },
  { name: "Adidas", domain: "adidas.com", probeUrl: "https://www.adidas.com/us/search?q=shoes", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running", "clothing", "apparel"] },
  { name: "Puma", domain: "puma.com", probeUrl: "https://us.puma.com/us/en/search?q=shoes", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running", "clothing", "apparel"] },
  { name: "New Balance", domain: "newbalance.com", probeUrl: "https://www.newbalance.com/search/?q=shoes", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },
  { name: "Under Armour", domain: "underarmour.com", probeUrl: "https://www.underarmour.com/en-us/search?q=shoes", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "fitness", "running", "clothing", "apparel"] },
  { name: "Decathlon", domain: "decathlon.com", probeUrl: "https://www.decathlon.com/search?q=bike", regions: ["US", "ME"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },

  // Beauty, Perfume, Pharmacy & Health
  { name: "iHerb", domain: "iherb.com", probeUrl: "https://www.iherb.com/search?kw=vitamins", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC", "LATAM"], categories: ["health", "vitamins", "supplements", "nutrition", "beauty", "skincare", "haircare", "pharmacy", "baby", "grocery"] },
  { name: "Sephora", domain: "sephora.com", probeUrl: "https://www.sephora.com/search?keyword=perfume", regions: ["US", "CA"], categories: ["beauty", "perfume", "fragrance", "makeup", "skincare", "haircare", "haircare_tools", "cosmetics"] },
  { name: "Sephora UK", domain: "sephora.co.uk", probeUrl: "https://www.sephora.co.uk/search?q=perfume", regions: ["UK"], categories: ["beauty", "perfume", "fragrance", "makeup", "skincare", "haircare", "haircare_tools", "cosmetics"] },
  { name: "Sephora France", domain: "sephora.fr", probeUrl: "https://www.sephora.fr/recherche/?q=perfume", regions: ["EU"], categories: ["beauty", "perfume", "fragrance", "makeup", "skincare", "haircare", "haircare_tools", "cosmetics"] },
  { name: "Sephora Germany", domain: "sephora.de", probeUrl: "https://www.sephora.de/search?q=perfume", regions: ["EU"], categories: ["beauty", "perfume", "fragrance", "makeup", "skincare", "haircare", "haircare_tools", "cosmetics"] },
  { name: "Sephora Spain", domain: "sephora.es", probeUrl: "https://www.sephora.es/buscar/?q=perfume", regions: ["EU"], categories: ["beauty", "perfume", "fragrance", "makeup", "skincare", "haircare", "haircare_tools", "cosmetics"] },
  { name: "Sephora Italy", domain: "sephora.it", probeUrl: "https://www.sephora.it/search?q=perfume", regions: ["EU"], categories: ["beauty", "perfume", "fragrance", "makeup", "skincare", "haircare", "haircare_tools", "cosmetics"] },
  { name: "Sephora Mexico", domain: "sephora.com.mx", probeUrl: "https://www.sephora.com.mx/search?q=perfume", regions: ["LATAM"], categories: ["beauty", "perfume", "fragrance", "makeup", "skincare", "haircare", "haircare_tools", "cosmetics"] },
  { name: "Sephora Brazil", domain: "sephora.com.br", probeUrl: "https://www.sephora.com.br/busca/?q=perfume", regions: ["LATAM"], categories: ["beauty", "perfume", "fragrance", "makeup", "skincare", "haircare", "haircare_tools", "cosmetics"] },
  { name: "Sephora", domain: "sephora.me", probeUrl: "https://www.sephora.me/sa-en/search?q=perfume", regions: ["ME"], categories: ["beauty", "perfume", "fragrance", "makeup", "skincare", "haircare", "haircare_tools", "cosmetics"] },
  { name: "Lookfantastic", domain: "lookfantastic.com", probeUrl: "https://www.lookfantastic.com/search/?q=skincare", regions: ["GLOBAL", "UK", "EU", "US", "CA", "ME"], categories: ["beauty", "skincare", "perfume", "fragrance", "makeup", "haircare", "haircare_tools", "cosmetics"] },
  { name: "Cult Beauty", domain: "cultbeauty.com", probeUrl: "https://www.cultbeauty.com/search/?q=skincare", regions: ["GLOBAL", "UK", "EU", "US", "CA", "ME"], categories: ["beauty", "skincare", "makeup", "haircare", "haircare_tools", "perfume", "fragrance", "cosmetics"] },
  { name: "FragranceX", domain: "fragrancex.com", probeUrl: "https://www.fragrancex.com/search/search_results?stext=perfume", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["perfume", "fragrance"] },
  { name: "FragranceNet", domain: "fragrancenet.com", probeUrl: "https://www.fragrancenet.com/s/perfume", regions: ["US", "CA"], categories: ["perfume", "fragrance", "skincare", "beauty"] },
  { name: "Al Nahdi Pharmacy", domain: "nahdionline.com", probeUrl: "https://www.nahdionline.com/en-sa/search?query=vitamins", regions: ["ME"], categories: ["pharmacy", "health", "vitamins", "supplements", "medical_devices", "personal_care_appliances", "beauty", "skincare", "haircare", "haircare_tools", "baby", "perfume"] },

  // Electronics, Tech, Audio, Gaming & Appliances
  { name: "Apple", domain: "apple.com", probeUrl: "https://www.apple.com/us/search/iphone?src=serp", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["phones", "smartphones", "tablets", "laptops", "computers", "monitors", "smartwatches", "wearables", "audio", "headphones", "earbuds", "chargers", "cables", "tv"] },
  { name: "Samsung", domain: "samsung.com", probeUrl: "https://www.samsung.com/us/aisearch/?searchvalue=phone", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["phones", "smartphones", "tablets", "tv", "projectors", "major_appliances", "vacuums", "cleaning_appliances", "air_treatment", "smartwatches", "wearables", "earbuds", "audio", "monitors", "chargers", "cables"] },
  { name: "Sony", domain: "sony.com", probeUrl: "https://electronics.sony.com/search/headphones", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["audio", "headphones", "earbuds", "speakers", "tv", "projectors", "cameras", "photography", "consoles"] },
  { name: "Xiaomi", domain: "mi.com", probeUrl: "https://www.mi.com/global/search?keyword=vacuum", regions: ["GLOBAL", "US", "UK", "EU", "LATAM", "ME", "APAC"], categories: ["phones", "smartphones", "tablets", "tv", "projectors", "vacuums", "cleaning_appliances", "air_treatment", "smartwatches", "wearables", "earbuds", "audio", "chargers", "powerbank", "cameras"] },
  { name: "Lenovo", domain: "lenovo.com", probeUrl: "https://www.lenovo.com/us/en/search?text=laptop", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["laptops", "computers", "tablets", "monitors", "gaming"] },
  { name: "HP", domain: "hp.com", probeUrl: "https://www.hp.com/us-en/shop/sitesearch?keyword=laptop", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["laptops", "computers", "printers", "monitors"] },
  { name: "Dell", domain: "dell.com", probeUrl: "https://www.dell.com/en-us/search/laptop", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["laptops", "computers", "monitors", "gaming"] },
  { name: "Anker", domain: "anker.com", probeUrl: "https://www.anker.com/search?q=charger", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["chargers", "powerbank", "cables", "audio", "earbuds", "headphones", "speakers", "projectors", "vacuums", "cleaning_appliances"] },
  { name: "Bose", domain: "bose.com", probeUrl: "https://www.bose.com/search?q=headphones", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["audio", "headphones", "earbuds", "speakers"] },
  { name: "JBL", domain: "jbl.com", probeUrl: "https://www.jbl.com/search?q=headphones", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["audio", "headphones", "earbuds", "speakers"] },
  { name: "Logitech", domain: "logitech.com", probeUrl: "https://www.logitech.com/en-us/search?q=mouse", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["computers", "laptops", "gaming", "audio", "headphones", "cameras"] },
  { name: "Razer", domain: "razer.com", probeUrl: "https://www.razer.com/search/mouse", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["gaming", "laptops", "computers", "audio", "headphones"] },
  { name: "B&H Photo", domain: "bhphotovideo.com", probeUrl: "https://www.bhphotovideo.com/c/search?q=camera", regions: ["GLOBAL", "US", "CA", "LATAM"], categories: ["cameras", "drones", "photography", "audio", "headphones", "laptops", "computers", "monitors", "tv", "projectors"] },
  { name: "Dyson", domain: "dyson.com", probeUrl: "https://www.dyson.com/search-results?q=vacuum", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["vacuums", "cleaning_appliances", "air_treatment", "haircare_tools"] },
  { name: "Banggood", domain: "banggood.com", probeUrl: "https://www.banggood.com/search/electronics.html", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME", "APAC", "LATAM"], categories: ["phones", "tablets", "laptops", "computers", "audio", "headphones", "chargers", "powerbank", "cables", "tools", "rc", "drones", "cameras", "smartwatches", "wearables", "projectors", "outdoor", "auto", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "lighting"] },
  { name: "Geekbuying", domain: "geekbuying.com", probeUrl: "https://www.geekbuying.com/search?keyword=electronics", regions: ["GLOBAL", "US", "UK", "EU", "ME"], categories: ["phones", "tablets", "laptops", "computers", "audio", "headphones", "chargers", "powerbank", "ebikes", "3d printers", "smartwatches", "wearables", "projectors", "vacuums", "cleaning_appliances", "small_kitchen_appliances", "air_treatment"] },

  // Home, Toys & Kids
  { name: "IKEA", domain: "ikea.com", probeUrl: "https://www.ikea.com/us/en/search/?q=chair", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["furniture", "bedding", "cookware", "tableware", "decor", "lighting", "rugs"] },
  { name: "LEGO", domain: "lego.com", probeUrl: "https://www.lego.com/en-us/search?q=star+wars", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["toys", "kids"] },

  // North America (US & CA)
  { name: "Walmart", domain: "walmart.com", probeUrl: "https://www.walmart.com/search?q=electronics", regions: ["US"], categories: ["marketplace"] },
  { name: "Walmart Canada", domain: "walmart.ca", probeUrl: "https://www.walmart.ca/search?q=electronics", regions: ["CA"], categories: ["marketplace"] },
  { name: "Target", domain: "target.com", probeUrl: "https://www.target.com/s?searchTerm=electronics", regions: ["US"], categories: ["marketplace"] },
  { name: "Costco", domain: "costco.com", probeUrl: "https://www.costco.com/s?keyword=electronics", regions: ["US"], categories: ["marketplace"] },
  { name: "Costco Canada", domain: "costco.ca", probeUrl: "https://www.costco.ca/s?keyword=electronics", regions: ["CA"], categories: ["marketplace"] },
  { name: "Best Buy", domain: "bestbuy.com", probeUrl: "https://www.bestbuy.com/site/searchpage.jsp?st=electronics&intl=nosplash", regions: ["US"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "gaming", "audio", "headphones", "speakers", "chargers", "cables", "cameras", "drones", "smartwatches", "wearables", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "personal_care_appliances", "haircare_tools"] },
  { name: "Newegg", domain: "newegg.com", probeUrl: "https://www.newegg.com/p/pl?d=laptop", regions: ["US"], categories: ["computers", "pc parts", "laptops", "gaming", "monitors"] },
  { name: "Newegg Canada", domain: "newegg.ca", probeUrl: "https://www.newegg.ca/p/pl?d=laptop", regions: ["CA"], categories: ["computers", "pc parts", "laptops", "gaming", "monitors"] },
  { name: "Home Depot", domain: "homedepot.com", probeUrl: "https://www.homedepot.com/s/tools", regions: ["US"], categories: ["tools", "hardware", "home improvement", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "garden", "lighting"] },
  { name: "Home Depot Canada", domain: "homedepot.ca", probeUrl: "https://www.homedepot.ca/search?q=tools", regions: ["CA"], categories: ["tools", "hardware", "home improvement", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "garden", "lighting"] },
  { name: "Canadian Tire", domain: "canadiantire.ca", probeUrl: "https://www.canadiantire.ca/en/search-results.html?q=tools", regions: ["CA"], categories: ["tools", "hardware", "home improvement", "automotive", "auto", "outdoor", "camping", "sports", "small_kitchen_appliances", "vacuums", "cookware", "garden", "lighting"] },
  { name: "Lowe's", domain: "lowes.com", probeUrl: "https://www.lowes.com/search?searchTerm=tools", regions: ["US"], categories: ["tools", "hardware", "home improvement", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "garden", "lighting"] },
  { name: "Macy's", domain: "macys.com", probeUrl: "https://www.macys.com/shop/featured/shoes", regions: ["US"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "watches", "jewelry", "perfume", "fragrance", "beauty", "skincare", "makeup", "cookware", "tableware", "bedding", "decor"] },
  { name: "Nordstrom", domain: "nordstrom.com", probeUrl: "https://www.nordstrom.com/sr?keyword=shoes", regions: ["US", "CA"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "watches", "jewelry", "beauty", "skincare", "makeup", "perfume", "fragrance", "eyewear"] },
  { name: "Bloomingdale's", domain: "bloomingdales.com", probeUrl: "https://www.bloomingdales.com/shop/search?keyword=watch", regions: ["US", "CA", "UK", "EU"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "watches", "jewelry", "beauty", "skincare", "makeup", "perfume", "fragrance", "decor", "cookware", "tableware", "bedding"] },
  { name: "Wayfair", domain: "wayfair.com", probeUrl: "https://www.wayfair.com/keyword.php?keyword=chair", regions: ["US"], categories: ["furniture", "bedding", "decor", "lighting", "rugs", "cookware", "tableware"] },
  { name: "Wayfair Canada", domain: "wayfair.ca", probeUrl: "https://www.wayfair.ca/keyword.php?keyword=chair", regions: ["CA"], categories: ["furniture", "bedding", "decor", "lighting", "rugs", "cookware", "tableware"] },
  { name: "Amazon Canada", domain: "amazon.ca", probeUrl: "https://www.amazon.ca/s?k=electronics", regions: ["CA"], categories: ["marketplace"] },
  { name: "Best Buy Canada", domain: "bestbuy.ca", probeUrl: "https://www.bestbuy.ca/en-ca/search?search=electronics", regions: ["CA"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "gaming", "audio", "headphones", "chargers", "cameras", "smartwatches", "wearables", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment"] },
  { name: "eBay Canada", domain: "ebay.ca", probeUrl: "https://www.ebay.ca/sch/i.html?_nkw=watch", regions: ["CA"], categories: ["marketplace"] },
  { name: "Decathlon Canada", domain: "decathlon.ca", probeUrl: "https://www.decathlon.ca/en/search?query=bike", regions: ["CA"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Foot Locker Canada", domain: "footlocker.ca", probeUrl: "https://www.footlocker.ca/en/search?query=nike", regions: ["CA"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },

  // Middle East & North Africa
  { name: "Noon", domain: "noon.com", probeUrl: "https://www.noon.com/saudi-en/search/?q=electronics", regions: ["ME"], categories: ["marketplace"] },
  { name: "Amazon Saudi", domain: "amazon.sa", probeUrl: "https://www.amazon.sa/s?k=electronics", regions: ["ME"], categories: ["marketplace"] },
  { name: "Amazon UAE", domain: "amazon.ae", probeUrl: "https://www.amazon.ae/s?k=electronics", regions: ["ME"], categories: ["marketplace"] },
  { name: "Amazon Egypt", domain: "amazon.eg", probeUrl: "https://www.amazon.eg/s?k=electronics", regions: ["ME"], categories: ["marketplace"] },
  { name: "Jarir Bookstore", domain: "jarir.com", probeUrl: "https://www.jarir.com/sa-en/catalogsearch/result?q=laptop", regions: ["ME"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "gaming", "audio", "headphones", "speakers", "chargers", "cables", "smartwatches", "wearables", "printers", "monitors", "books", "stationery", "cameras", "personal_care_appliances"] },
  { name: "eXtra", domain: "extra.com", probeUrl: "https://www.extra.com/en-sa/search?text=laptop", regions: ["ME"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "personal_care_appliances", "haircare_tools", "gaming", "audio", "headphones", "speakers", "smartwatches", "wearables", "cameras", "chargers"] },
  { name: "SACO", domain: "saco.sa", probeUrl: "https://www.saco.sa/en/products-search?q=vacuum", regions: ["ME"], categories: ["vacuums", "cleaning_appliances", "small_kitchen_appliances", "major_appliances", "air_treatment", "cookware", "tableware", "tools", "hardware", "home improvement", "garden", "auto", "automotive", "lighting", "outdoor", "pet_supplies", "personal_care_appliances"] },
  { name: "AlManea", domain: "almanea.sa", probeUrl: "https://www.almanea.sa/en/search?q=vacuum", regions: ["ME"], categories: ["major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "cookware", "tv", "personal_care_appliances", "haircare_tools"] },
  { name: "B.TECH", domain: "btech.com", probeUrl: "https://btech.com/en/s?q=vacuum", regions: ["ME"], categories: ["major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "personal_care_appliances", "haircare_tools", "phones", "smartphones", "tablets", "laptops", "tv", "audio", "gaming"] },
  { name: "Carrefour KSA", domain: "carrefourksa.com", probeUrl: "https://www.carrefourksa.com/mafsau/en/c/search?keyword=electronics", regions: ["ME"], categories: ["marketplace"] },
  { name: "Carrefour UAE", domain: "carrefouruae.com", probeUrl: "https://www.carrefouruae.com/mafuae/en/c/search?keyword=electronics", regions: ["ME"], categories: ["marketplace"] },
  { name: "Carrefour Qatar", domain: "carrefourqatar.com", probeUrl: "https://www.carrefourqatar.com/mafqat/en/c/search?keyword=electronics", regions: ["ME"], categories: ["marketplace"] },
  { name: "Carrefour Egypt", domain: "carrefouregypt.com", probeUrl: "https://www.carrefouregypt.com/mafegy/en/c/search?keyword=electronics", regions: ["ME"], categories: ["marketplace"] },
  { name: "Lulu Hypermarket", domain: "luluhypermarket.com", probeUrl: "https://gcc.luluhypermarket.com/en-sa/list/?search_text=electronics", regions: ["ME"], categories: ["marketplace"] },
  { name: "Panda", domain: "panda.sa", probeUrl: "https://panda.sa/en/plp?q=coffee", regions: ["ME"], categories: ["grocery", "pet_supplies", "baby", "small_kitchen_appliances", "cookware"] },
  { name: "Danube", domain: "danube.sa", probeUrl: "https://danube.sa/search?q=coffee", regions: ["ME"], categories: ["grocery", "pet_supplies", "baby", "cookware"] },
  { name: "Xcite", domain: "xcite.com", probeUrl: "https://www.xcite.com/search?q=laptop", regions: ["ME"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "gaming", "audio", "headphones", "smartwatches", "cameras"] },
  { name: "Virgin Megastore", domain: "virginmegastore.ae", probeUrl: "https://www.virginmegastore.ae/en/search/?text=headphones", regions: ["ME"], categories: ["audio", "headphones", "speakers", "gaming", "books", "toys", "phones", "laptops", "smartwatches", "cameras"] },
  { name: "Namshi", domain: "namshi.com", probeUrl: "https://www.namshi.com/saudi-en/search/?q=shoes", regions: ["ME"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "bags", "watches", "eyewear", "sunglasses", "beauty", "skincare", "makeup", "perfume", "sportswear"] },
  { name: "6thStreet", domain: "6thstreet.com", probeUrl: "https://en-sa.6thstreet.com/search?q=shoes", regions: ["ME"], categories: ["shoes", "sneakers", "footwear", "bags", "clothing", "apparel", "watches", "eyewear", "sunglasses", "beauty", "makeup"] },
  { name: "Ounass", domain: "saudi.ounass.com", probeUrl: "https://saudi.ounass.com/search?q=watch", regions: ["ME"], categories: ["clothing", "apparel", "shoes", "sneakers", "footwear", "bags", "watches", "jewelry", "beauty", "skincare", "makeup", "perfume", "fragrance", "eyewear"] },
  { name: "Bloomingdale's", domain: "bloomingdales.sa", probeUrl: "https://bloomingdales.sa/en/search/?q=watch", regions: ["ME"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "watches", "jewelry", "beauty", "skincare", "makeup", "perfume", "fragrance", "decor", "cookware", "tableware", "bedding"] },
  { name: "Sun & Sand Sports", domain: "sunandsandsports.com", probeUrl: "https://en-sa.sssports.com/search?q=shoes", regions: ["ME"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "fitness", "running", "clothing"] },
  { name: "Home Centre", domain: "homecentre.com", probeUrl: "https://www.homecentre.com/sa/en/search?q=chair", regions: ["ME"], categories: ["furniture", "bedding", "cookware", "tableware", "decor", "lighting", "rugs"] },
  { name: "Max Fashion", domain: "maxfashion.com", probeUrl: "https://www.maxfashion.com/sa/en/search?q=shoes", regions: ["ME"], categories: ["clothing", "apparel", "shoes", "footwear", "bags"] },
  { name: "Centrepoint", domain: "centrepointstores.com", probeUrl: "https://www.centrepointstores.com/sa/en/search?q=shoes", regions: ["ME"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "beauty", "makeup", "baby", "kids", "toys"] },
  { name: "Faces", domain: "faces.sa", probeUrl: "https://www.faces.sa/en/search?q=perfume", regions: ["ME"], categories: ["perfume", "fragrance", "beauty", "skincare", "makeup", "haircare", "haircare_tools", "cosmetics"] },
  { name: "VogaCloset", domain: "vogacloset.com", probeUrl: "https://vogacloset.com/saudi-arabia/catalogsearch/result/?q=dress", regions: ["ME"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "beauty"] },
  { name: "Styli", domain: "stylishop.com", probeUrl: "https://stylishop.com/sa/en/search?q=dress", regions: ["ME"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "beauty"] },
  { name: "Nice One", domain: "niceonesa.com", probeUrl: "https://niceonesa.com/en/search?q=perfume", regions: ["ME"], categories: ["beauty", "perfume", "fragrance", "makeup", "skincare", "haircare", "haircare_tools", "cosmetics"] },
  { name: "Golden Scent", domain: "goldenscent.com", probeUrl: "https://www.goldenscent.com/search?q=perfume", regions: ["ME"], categories: ["perfume", "fragrance", "beauty", "skincare", "makeup"] },
  { name: "Level Shoes", domain: "levelshoes.com", probeUrl: "https://www.levelshoes.com/catalogsearch/result/?q=sneakers", regions: ["ME"], categories: ["shoes", "sneakers", "footwear", "bags"] },
  { name: "Mumzworld", domain: "mumzworld.com", probeUrl: "https://www.mumzworld.com/en/search?q=stroller", regions: ["ME"], categories: ["baby", "kids", "toys"] },
  { name: "Trendyol", domain: "trendyol.com", probeUrl: "https://www.trendyol.com/sr?q=shoes", regions: ["ME"], categories: ["clothing", "apparel", "shoes", "sneakers", "footwear", "bags", "beauty"] },
  { name: "Jumia", domain: "jumia.com.eg", probeUrl: "https://www.jumia.com.eg/catalog/?q=electronics", regions: ["ME"], categories: ["marketplace"] },

  // Additional Global Cross-Border Specialists (Watches, Fashion, Beauty, Tech, Sports)
  { name: "The Outnet", domain: "theoutnet.com", probeUrl: "https://www.theoutnet.com/en-us/search?keywords=shoes", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "watches", "jewelry", "eyewear"] },
  { name: "YOOX", domain: "yoox.com", probeUrl: "https://www.yoox.com/us/men/shoponline?textsearch=shoes", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["clothing", "apparel", "shoes", "sneakers", "footwear", "bags", "watches", "eyewear"] },
  { name: "LUISAVIAROMA", domain: "luisaviaroma.com", probeUrl: "https://www.luisaviaroma.com/en-us/p/search?search=shoes", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["clothing", "apparel", "shoes", "sneakers", "footwear", "bags", "watches", "jewelry", "eyewear"] },
  { name: "24S", domain: "24s.com", probeUrl: "https://www.24s.com/en-us/search?q=shoes", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "watches", "jewelry", "beauty", "perfume"] },
  { name: "Harrods", domain: "harrods.com", probeUrl: "https://www.harrods.com/en-us/search?term=watch", regions: ["GLOBAL", "UK", "US", "CA", "EU", "ME"], categories: ["clothing", "apparel", "shoes", "bags", "watches", "jewelry", "beauty", "skincare", "makeup", "perfume", "fragrance"] },
  { name: "Harvey Nichols", domain: "harveynichols.com", probeUrl: "https://www.harveynichols.com/search/?q=perfume", regions: ["GLOBAL", "UK", "US", "CA", "EU", "ME"], categories: ["clothing", "apparel", "shoes", "bags", "watches", "beauty", "skincare", "makeup", "perfume", "fragrance"] },
  { name: "Saks Fifth Avenue", domain: "saksfifthavenue.com", probeUrl: "https://www.saksfifthavenue.com/search?q=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["clothing", "apparel", "shoes", "bags", "watches", "jewelry", "beauty", "skincare", "makeup", "perfume", "fragrance"] },
  { name: "REVOLVE", domain: "revolve.com", probeUrl: "https://www.revolve.com/r/Search.jsp?search=shoes", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["clothing", "apparel", "shoes", "footwear", "bags", "beauty"] },
  { name: "END. Clothing", domain: "endclothing.com", probeUrl: "https://www.endclothing.com/us/search?q=sneakers", regions: ["GLOBAL", "UK", "US", "CA", "EU", "ME"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear"] },
  { name: "Foot Locker", domain: "footlocker.com", probeUrl: "https://www.footlocker.com/search?query=nike", regions: ["US"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },
  { name: "JD Sports", domain: "jdsports.co.uk", probeUrl: "https://www.jdsports.co.uk/search/nike/", regions: ["UK"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },
  { name: "StockX", domain: "stockx.com", probeUrl: "https://stockx.com/search?s=nike", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["shoes", "sneakers", "footwear", "watches", "bags", "gaming"] },
  { name: "Space NK", domain: "spacenk.com", probeUrl: "https://www.spacenk.com/us/search?q=perfume", regions: ["GLOBAL", "UK", "US", "CA", "EU", "ME"], categories: ["beauty", "skincare", "makeup", "haircare", "haircare_tools", "perfume", "fragrance", "cosmetics"] },
  { name: "Beauty Bay", domain: "beautybay.com", probeUrl: "https://www.beautybay.com/l/?q=skincare", regions: ["GLOBAL", "UK", "US", "CA", "EU", "ME"], categories: ["beauty", "skincare", "makeup", "haircare", "cosmetics"] },
  { name: "Strawberrynet", domain: "strawberrynet.com", probeUrl: "https://www.strawberrynet.com/product-search?search=perfume", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME", "APAC"], categories: ["beauty", "skincare", "makeup", "haircare", "perfume", "fragrance", "cosmetics"] },
  { name: "Perfume.com", domain: "perfume.com", probeUrl: "https://www.perfume.com/search?q=perfume", regions: ["GLOBAL", "US", "CA", "ME"], categories: ["perfume", "fragrance"] },
  { name: "Myprotein", domain: "myprotein.com", probeUrl: "https://www.myprotein.com/search/?q=protein", regions: ["GLOBAL", "UK", "EU", "US", "CA", "ME"], categories: ["health", "vitamins", "supplements", "nutrition", "fitness", "sportswear"] },
  { name: "Vitacost", domain: "vitacost.com", probeUrl: "https://www.vitacost.com/search?t=vitamins", regions: ["GLOBAL", "US", "CA"], categories: ["health", "vitamins", "supplements", "nutrition", "beauty", "skincare", "grocery"] },
  { name: "Garmin", domain: "garmin.com", probeUrl: "https://www.garmin.com/en-US/search/?query=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["smartwatches", "wearables", "watches", "sports", "fitness", "running", "outdoor"] },
  { name: "DJI", domain: "dji.com", probeUrl: "https://www.dji.com/search?q=drone", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["drones", "cameras", "photography", "audio"] },
  { name: "GoPro", domain: "gopro.com", probeUrl: "https://gopro.com/en/us/search?q=camera", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["cameras", "photography", "outdoor"] },
  { name: "Sennheiser", domain: "sennheiser-hearing.com", probeUrl: "https://us.sennheiser-hearing.com/search?q=headphones", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["audio", "headphones", "earbuds", "speakers"] },
  { name: "Marshall", domain: "marshall.com", probeUrl: "https://www.marshall.com/us/en/search?q=headphones", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["audio", "headphones", "earbuds", "speakers"] },
  { name: "Corsair", domain: "corsair.com", probeUrl: "https://www.corsair.com/us/en/search?q=headset", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["computers", "pc parts", "gaming", "audio", "headphones", "monitors"] },
  { name: "SteelSeries", domain: "steelseries.com", probeUrl: "https://steelseries.com/gaming-headsets", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["gaming", "audio", "headphones", "computers"] },
  { name: "UGREEN", domain: "ugreen.com", probeUrl: "https://www.ugreen.com/search?q=charger", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["chargers", "powerbank", "cables", "audio", "earbuds", "headphones"] },
  { name: "ASUS", domain: "asus.com", probeUrl: "https://www.asus.com/searchresult?searchType=products&searchKey=laptop", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["laptops", "computers", "gaming", "monitors", "phones", "audio"] },
  { name: "Acer", domain: "acer.com", probeUrl: "https://store.acer.com/en-us/catalogsearch/result/?q=laptop", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["laptops", "computers", "gaming", "monitors"] },
  { name: "MiniInTheBox", domain: "miniinthebox.com", probeUrl: "https://www.miniinthebox.com/index.php?main_page=advanced_search_result&keyword=watch", regions: ["GLOBAL", "US", "UK", "EU", "ME", "APAC"], categories: ["watches", "smartwatches", "audio", "headphones", "chargers", "cables", "phone accessories", "lighting"] },
  { name: "Tissot", domain: "tissotwatches.com", probeUrl: "https://www.tissotwatches.com/en-us/search/?q=prx", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["watches", "timepieces"] },
  { name: "Citizen", domain: "citizenwatch.com", probeUrl: "https://www.citizenwatch.com/us/en/search?q=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["watches", "timepieces"] },
  { name: "Casio", domain: "casio.com", probeUrl: "https://www.casio.com/us/search/?q=watch", regions: ["GLOBAL", "US", "UK", "EU", "ME"], categories: ["watches", "timepieces", "smartwatches"] },
  { name: "Charles & Keith", domain: "charleskeith.com", probeUrl: "https://www.charleskeith.com/us/search?q=bag", regions: ["GLOBAL", "US", "CA", "UK", "ME", "APAC"], categories: ["shoes", "footwear", "bags", "eyewear", "sunglasses"] },
  { name: "Charles & Keith EU", domain: "charleskeith.eu", probeUrl: "https://www.charleskeith.eu/search?q=bag", regions: ["EU"], categories: ["shoes", "footwear", "bags", "eyewear", "sunglasses"] },
  { name: "Coach", domain: "coach.com", probeUrl: "https://www.coach.com/search?q=bag", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["bags", "shoes", "watches", "clothing", "eyewear"] },
  { name: "Michael Kors", domain: "michaelkors.com", probeUrl: "https://www.michaelkors.com/search/?q=watch", regions: ["GLOBAL", "US", "CA", "UK", "EU", "ME"], categories: ["watches", "bags", "shoes", "clothing", "eyewear", "jewelry"] },
  { name: "H&M", domain: "hm.com", probeUrl: "https://www2.hm.com/en_us/search-results.html?q=jacket", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["clothing", "apparel", "shoes", "bags", "decor", "bedding"] },
  { name: "Mango", domain: "mango.com", probeUrl: "https://shop.mango.com/us/en/search?kw=dress", regions: ["GLOBAL", "US", "CA", "UK", "EU", "LATAM", "ME"], categories: ["clothing", "apparel", "shoes", "bags"] },

  // UK & Europe
  { name: "Amazon UK", domain: "amazon.co.uk", probeUrl: "https://www.amazon.co.uk/s?k=electronics", regions: ["UK"], categories: ["marketplace"] },
  { name: "John Lewis", domain: "johnlewis.com", probeUrl: "https://www.johnlewis.com/search?search-term=electronics", regions: ["UK"], categories: ["marketplace", "clothing", "apparel", "shoes", "beauty", "skincare", "perfume", "furniture", "bedding", "cookware", "tableware", "decor", "lighting", "laptops", "computers", "phones", "tv", "audio", "headphones", "major_appliances", "small_kitchen_appliances", "vacuums", "toys"] },
  { name: "Currys", domain: "currys.co.uk", probeUrl: "https://www.currys.co.uk/search?q=laptop", regions: ["UK"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "personal_care_appliances", "haircare_tools", "gaming", "audio", "headphones", "chargers", "cameras", "smartwatches", "wearables"] },
  { name: "Argos", domain: "argos.co.uk", probeUrl: "https://www.argos.co.uk/search/electronics/", regions: ["UK"], categories: ["marketplace"] },
  { name: "Costco UK", domain: "costco.co.uk", probeUrl: "https://www.costco.co.uk/search?text=electronics", regions: ["UK"], categories: ["marketplace"] },
  { name: "Wayfair UK", domain: "wayfair.co.uk", probeUrl: "https://www.wayfair.co.uk/keyword.php?keyword=chair", regions: ["UK"], categories: ["furniture", "bedding", "decor", "lighting", "rugs", "cookware", "tableware"] },
  { name: "eBay UK", domain: "ebay.co.uk", probeUrl: "https://www.ebay.co.uk/sch/i.html?_nkw=watch", regions: ["UK"], categories: ["marketplace"] },
  { name: "Zalando UK", domain: "zalando.co.uk", probeUrl: "https://www.zalando.co.uk/catalog/?q=shoes", regions: ["UK"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear", "bags"] },
  { name: "Foot Locker UK", domain: "footlocker.co.uk", probeUrl: "https://www.footlocker.co.uk/en/search?query=nike", regions: ["UK"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },
  { name: "Decathlon UK", domain: "decathlon.co.uk", probeUrl: "https://www.decathlon.co.uk/search?Ntt=bike", regions: ["UK"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },

  { name: "Amazon Germany", domain: "amazon.de", probeUrl: "https://www.amazon.de/s?k=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Amazon France", domain: "amazon.fr", probeUrl: "https://www.amazon.fr/s?k=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Amazon Spain", domain: "amazon.es", probeUrl: "https://www.amazon.es/s?k=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Amazon Italy", domain: "amazon.it", probeUrl: "https://www.amazon.it/s?k=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Amazon Netherlands", domain: "amazon.nl", probeUrl: "https://www.amazon.nl/s?k=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Amazon Poland", domain: "amazon.pl", probeUrl: "https://www.amazon.pl/s?k=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Amazon Sweden", domain: "amazon.se", probeUrl: "https://www.amazon.se/s?k=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Amazon Belgium", domain: "amazon.com.be", probeUrl: "https://www.amazon.com.be/s?k=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "eBay Germany", domain: "ebay.de", probeUrl: "https://www.ebay.de/sch/i.html?_nkw=watch", regions: ["EU"], categories: ["marketplace"] },
  { name: "eBay France", domain: "ebay.fr", probeUrl: "https://www.ebay.fr/sch/i.html?_nkw=watch", regions: ["EU"], categories: ["marketplace"] },
  { name: "eBay Spain", domain: "ebay.es", probeUrl: "https://www.ebay.es/sch/i.html?_nkw=watch", regions: ["EU"], categories: ["marketplace"] },
  { name: "eBay Italy", domain: "ebay.it", probeUrl: "https://www.ebay.it/sch/i.html?_nkw=watch", regions: ["EU"], categories: ["marketplace"] },
  { name: "Otto", domain: "otto.de", probeUrl: "https://www.otto.de/suche/electronics/", regions: ["EU"], categories: ["marketplace"] },
  { name: "MediaMarkt", domain: "mediamarkt.de", probeUrl: "https://www.mediamarkt.de/de/search.html?query=electronics", regions: ["EU"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "gaming", "audio", "headphones", "chargers", "cameras", "smartwatches", "wearables", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "personal_care_appliances", "haircare_tools"] },
  { name: "MediaMarkt Spain", domain: "mediamarkt.es", probeUrl: "https://www.mediamarkt.es/es/search.html?query=electronics", regions: ["EU"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "gaming", "audio", "headphones", "chargers", "cameras", "smartwatches", "wearables", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "personal_care_appliances", "haircare_tools"] },
  { name: "MediaMarkt Netherlands", domain: "mediamarkt.nl", probeUrl: "https://www.mediamarkt.nl/nl/search.html?query=electronics", regions: ["EU"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "gaming", "audio", "headphones", "chargers", "cameras", "smartwatches", "wearables", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "personal_care_appliances", "haircare_tools"] },
  { name: "MediaMarkt Poland", domain: "mediamarkt.pl", probeUrl: "https://www.mediamarkt.pl/pl/search.html?query=electronics", regions: ["EU"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "gaming", "audio", "headphones", "chargers", "cameras", "smartwatches", "wearables", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "personal_care_appliances", "haircare_tools"] },
  { name: "MediaMarkt Austria", domain: "mediamarkt.at", probeUrl: "https://www.mediamarkt.at/de/search.html?query=electronics", regions: ["EU"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "gaming", "audio", "headphones", "chargers", "cameras", "smartwatches", "wearables", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "personal_care_appliances", "haircare_tools"] },
  { name: "MediaMarkt Belgium", domain: "mediamarkt.be", probeUrl: "https://www.mediamarkt.be/nl/search.html?query=electronics", regions: ["EU"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "gaming", "audio", "headphones", "chargers", "cameras", "smartwatches", "wearables", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "personal_care_appliances", "haircare_tools"] },
  { name: "MediaWorld", domain: "mediaworld.it", probeUrl: "https://www.mediaworld.it/it/search.html?query=electronics", regions: ["EU"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "gaming", "audio", "headphones", "chargers", "cameras", "smartwatches", "wearables", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "personal_care_appliances", "haircare_tools"] },
  { name: "Cdiscount", domain: "cdiscount.com", probeUrl: "https://www.cdiscount.com/search/10/electronics.html", regions: ["EU"], categories: ["marketplace"] },
  { name: "Darty", domain: "darty.com", probeUrl: "https://www.darty.com/nav/recherche?text=electronics", regions: ["EU"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "audio", "headphones", "gaming"] },
  { name: "Boulanger", domain: "boulanger.com", probeUrl: "https://www.boulanger.com/resultats?tr=electronics", regions: ["EU"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "air_treatment", "audio", "headphones", "gaming"] },
  { name: "Fnac", domain: "fnac.com", probeUrl: "https://www.fnac.com/SearchResult/ResultList.aspx?Search=electronics", regions: ["EU"], categories: ["books", "stationery", "gaming", "audio", "headphones", "computers", "laptops", "phones", "cameras", "tv", "projectors", "small_kitchen_appliances", "vacuums", "cleaning_appliances"] },
  { name: "Carrefour France", domain: "carrefour.fr", probeUrl: "https://www.carrefour.fr/s?q=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Carrefour Spain", domain: "carrefour.es", probeUrl: "https://www.carrefour.es/global/?Dy=1&Nty=1&Ntx=mode+matchallany&Ntt=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Carrefour Italy", domain: "carrefour.it", probeUrl: "https://www.carrefour.it/search?q=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "PcComponentes", domain: "pccomponentes.com", probeUrl: "https://www.pccomponentes.com/busqueda?query=laptop", regions: ["EU"], categories: ["laptops", "computers", "pc parts", "monitors", "gaming", "phones", "smartphones", "tablets", "tv", "audio", "headphones", "chargers"] },
  { name: "PcComponentes Portugal", domain: "pccomponentes.pt", probeUrl: "https://www.pccomponentes.pt/busqueda?query=laptop", regions: ["EU"], categories: ["laptops", "computers", "pc parts", "monitors", "gaming", "phones", "smartphones", "tablets", "tv", "audio", "headphones", "chargers"] },
  { name: "El Corte Inglés", domain: "elcorteingles.es", probeUrl: "https://www.elcorteingles.es/search/?s=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "El Corte Inglés Portugal", domain: "elcorteingles.pt", probeUrl: "https://www.elcorteingles.pt/search/?s=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Bol.com", domain: "bol.com", probeUrl: "https://www.bol.com/nl/nl/s/?searchtext=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Coolblue", domain: "coolblue.nl", probeUrl: "https://www.coolblue.nl/zoeken?query=laptop", regions: ["EU"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "audio", "headphones", "gaming", "cameras"] },
  { name: "Coolblue Belgium", domain: "coolblue.be", probeUrl: "https://www.coolblue.be/zoeken?query=laptop", regions: ["EU"], categories: ["laptops", "computers", "phones", "smartphones", "tablets", "tv", "projectors", "major_appliances", "small_kitchen_appliances", "vacuums", "cleaning_appliances", "audio", "headphones", "gaming", "cameras"] },
  { name: "Allegro", domain: "allegro.pl", probeUrl: "https://allegro.pl/listing?string=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Galaxus", domain: "galaxus.ch", probeUrl: "https://www.galaxus.ch/en/s/search?q=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Galaxus Germany", domain: "galaxus.de", probeUrl: "https://www.galaxus.de/de/s/search?q=electronics", regions: ["EU"], categories: ["marketplace"] },
  { name: "Digitec", domain: "digitec.ch", probeUrl: "https://www.digitec.ch/en/s/search?q=laptop", regions: ["EU"], categories: ["laptops", "computers", "pc parts", "phones", "smartphones", "tablets", "tv", "gaming", "audio", "headphones", "cameras", "smartwatches", "monitors"] },
  { name: "Zalando", domain: "zalando.de", probeUrl: "https://www.zalando.de/katalog/?q=shoes", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear", "bags"] },
  { name: "Zalando France", domain: "zalando.fr", probeUrl: "https://www.zalando.fr/catalogue/?q=shoes", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear", "bags"] },
  { name: "Zalando Spain", domain: "zalando.es", probeUrl: "https://www.zalando.es/catalogo/?q=shoes", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear", "bags"] },
  { name: "Zalando Italy", domain: "zalando.it", probeUrl: "https://www.zalando.it/catalogo/?q=shoes", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear", "bags"] },
  { name: "Zalando Netherlands", domain: "zalando.nl", probeUrl: "https://www.zalando.nl/catalogus/?q=shoes", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear", "bags"] },
  { name: "Zalando Poland", domain: "zalando.pl", probeUrl: "https://www.zalando.pl/katalog/?q=shoes", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear", "bags"] },
  { name: "Zalando Sweden", domain: "zalando.se", probeUrl: "https://www.zalando.se/katalog/?q=shoes", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear", "bags"] },
  { name: "Zalando Austria", domain: "zalando.at", probeUrl: "https://www.zalando.at/katalog/?q=shoes", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear", "bags"] },
  { name: "Zalando Switzerland", domain: "zalando.ch", probeUrl: "https://www.zalando.ch/katalog/?q=shoes", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear", "bags"] },
  { name: "Zalando Belgium", domain: "zalando.be", probeUrl: "https://www.zalando.be/catalogue/?q=shoes", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "clothing", "apparel", "sportswear", "bags"] },
  { name: "Foot Locker Europe", domain: "footlocker.eu", probeUrl: "https://www.footlocker.eu/en/search?query=nike", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },
  { name: "Foot Locker Germany", domain: "footlocker.de", probeUrl: "https://www.footlocker.de/de/search?query=nike", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },
  { name: "Foot Locker France", domain: "footlocker.fr", probeUrl: "https://www.footlocker.fr/fr/search?query=nike", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },
  { name: "Foot Locker Spain", domain: "footlocker.es", probeUrl: "https://www.footlocker.es/es/search?query=nike", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },
  { name: "Foot Locker Italy", domain: "footlocker.it", probeUrl: "https://www.footlocker.it/it/search?query=nike", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },
  { name: "Foot Locker Netherlands", domain: "footlocker.nl", probeUrl: "https://www.footlocker.nl/nl/search?query=nike", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },
  { name: "Foot Locker Poland", domain: "footlocker.pl", probeUrl: "https://www.footlocker.pl/pl/search?query=nike", regions: ["EU"], categories: ["shoes", "sneakers", "footwear", "sports", "sportswear", "running"] },
  { name: "Decathlon Germany", domain: "decathlon.de", probeUrl: "https://www.decathlon.de/search?Ntt=bike", regions: ["EU"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Decathlon France", domain: "decathlon.fr", probeUrl: "https://www.decathlon.fr/search?Ntt=bike", regions: ["EU"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Decathlon Spain", domain: "decathlon.es", probeUrl: "https://www.decathlon.es/es/search?Ntt=bike", regions: ["EU"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Decathlon Italy", domain: "decathlon.it", probeUrl: "https://www.decathlon.it/search?Ntt=bike", regions: ["EU"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Decathlon Netherlands", domain: "decathlon.nl", probeUrl: "https://www.decathlon.nl/search?Ntt=bike", regions: ["EU"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Decathlon Poland", domain: "decathlon.pl", probeUrl: "https://www.decathlon.pl/search?Ntt=bike", regions: ["EU"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Decathlon Sweden", domain: "decathlon.se", probeUrl: "https://www.decathlon.se/search?Ntt=bike", regions: ["EU"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Decathlon Portugal", domain: "decathlon.pt", probeUrl: "https://www.decathlon.pt/search?Ntt=bike", regions: ["EU"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Decathlon Austria", domain: "decathlon.at", probeUrl: "https://www.decathlon.at/search?Ntt=bike", regions: ["EU"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Decathlon Belgium", domain: "decathlon.be", probeUrl: "https://www.decathlon.be/fr/search?Ntt=bike", regions: ["EU"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Decathlon Switzerland", domain: "decathlon.ch", probeUrl: "https://www.decathlon.ch/fr/search?Ntt=bike", regions: ["EU"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },

  // LATAM & APAC
  { name: "Amazon Australia", domain: "amazon.com.au", probeUrl: "https://www.amazon.com.au/s?k=electronics", regions: ["APAC"], categories: ["marketplace"] },
  { name: "Amazon Japan", domain: "amazon.co.jp", probeUrl: "https://www.amazon.co.jp/s?k=electronics", regions: ["APAC"], categories: ["marketplace"] },
  { name: "Amazon India", domain: "amazon.in", probeUrl: "https://www.amazon.in/s?k=electronics", regions: ["APAC"], categories: ["marketplace"] },
  { name: "Flipkart", domain: "flipkart.com", probeUrl: "https://www.flipkart.com/search?q=electronics", regions: ["APAC"], categories: ["marketplace"] },
  { name: "Amazon Mexico", domain: "amazon.com.mx", probeUrl: "https://www.amazon.com.mx/s?k=electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Walmart Mexico", domain: "walmart.com.mx", probeUrl: "https://www.walmart.com.mx/search?q=electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Costco Mexico", domain: "costco.com.mx", probeUrl: "https://www.costco.com.mx/search?text=electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Mercado Libre", domain: "mercadolibre.com.mx", probeUrl: "https://listado.mercadolibre.com.mx/electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Mercado Libre Argentina", domain: "mercadolibre.com.ar", probeUrl: "https://listado.mercadolibre.com.ar/electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Mercado Libre Chile", domain: "mercadolibre.cl", probeUrl: "https://listado.mercadolibre.cl/electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Mercado Libre Colombia", domain: "mercadolibre.com.co", probeUrl: "https://listado.mercadolibre.com.co/electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Mercado Libre Peru", domain: "mercadolibre.com.pe", probeUrl: "https://listado.mercadolibre.com.pe/electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Mercado Livre", domain: "mercadolivre.com.br", probeUrl: "https://lista.mercadolivre.com.br/electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Amazon Brazil", domain: "amazon.com.br", probeUrl: "https://www.amazon.com.br/s?k=electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Magazine Luiza", domain: "magazineluiza.com.br", probeUrl: "https://www.magazineluiza.com.br/busca/electronics/", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Extra Brazil", domain: "extra.com.br", probeUrl: "https://www.extra.com.br/b?q=electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Carrefour Brazil", domain: "carrefour.com.br", probeUrl: "https://www.carrefour.com.br/busca/electronics", regions: ["LATAM"], categories: ["marketplace"] },
  { name: "Decathlon Brazil", domain: "decathlon.com.br", probeUrl: "https://www.decathlon.com.br/pesquisa/?q=bike", regions: ["LATAM"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
  { name: "Decathlon Mexico", domain: "decathlon.com.mx", probeUrl: "https://www.decathlon.com.mx/search?Ntt=bike", regions: ["LATAM"], categories: ["sports", "fitness", "camping", "cycling", "outdoor", "running", "shoes", "sneakers", "footwear", "sportswear"] },
];

const ME_COUNTRIES = new Set(["SA", "AE", "EG", "KW", "QA", "BH", "OM", "JO", "LB", "IQ", "MA", "DZ", "TN", "TR"]);
const EU_COUNTRIES = new Set([
  "DE", "FR", "ES", "IT", "NL", "PL", "SE", "BE", "AT", "CH", "CZ", "DK", "NO", "FI",
  "GR", "HU", "RO", "UA", "BG", "HR", "SK", "LT", "SI", "LV", "EE", "AL", "BA", "IS", "PT", "IE",
]);
const APAC_COUNTRIES = new Set(["IN", "JP", "KR", "AU", "NZ", "SG", "MY", "PH", "ID", "TH", "VN", "CN", "HK", "TW"]);
const LATAM_COUNTRIES = new Set(["BR", "MX", "AR", "CL", "CO", "PE", "UY", "EC"]);

// True general multi-category marketplaces that legitimately sell almost all physical retail categories
const TRUE_GENERAL_MARKETPLACES = new Set([
  "amazon.com", "amazon.sa", "amazon.ae", "amazon.co.uk", "amazon.de", "amazon.fr",
  "amazon.ca", "amazon.com.mx", "amazon.es", "amazon.it", "amazon.in", "amazon.com.au", "amazon.co.jp",
  "amazon.com.br", "amazon.eg", "amazon.nl", "amazon.pl", "amazon.se", "amazon.com.be", "amazon.com.tr",
  "noon.com", "aliexpress.com", "dhgate.com", "ebay.com", "ebay.co.uk", "ebay.de", "ebay.fr", "ebay.es", "ebay.it", "ebay.ca",
  "alibaba.com", "temu.com",
  "walmart.com", "walmart.ca", "walmart.com.mx", "target.com", "costco.com", "costco.ca", "costco.co.uk", "costco.com.mx",
  "argos.co.uk", "johnlewis.com", "otto.de", "bol.com", "cdiscount.com", "allegro.pl", "galaxus.ch", "galaxus.de",
  "elcorteingles.es", "elcorteingles.pt", "carrefour.fr", "carrefour.es", "carrefour.it", "carrefour.com.br",
  "flipkart.com", "mercadolibre.com.mx", "mercadolibre.com.ar", "mercadolibre.cl", "mercadolibre.com.co", "mercadolibre.com.pe",
  "mercadolivre.com.br", "magazineluiza.com.br", "extra.com.br",
  "jumia.com.eg", "jumia.ma", "carrefourksa.com", "carrefouruae.com", "carrefourqatar.com", "carrefouregypt.com", "luluhypermarket.com",
]);

const MAJOR_RETAIL_DOMAINS = new Set([
  ...TRUE_GENERAL_MARKETPLACES,
  "jarir.com", "extra.com", "saco.sa", "almanea.sa", "btech.com", "nahdionline.com",
  "panda.sa", "danube.sa", "xcite.com", "virginmegastore.ae", "sephora.me", "saudi.ounass.com",
  "jomashop.com", "ashford.com", "chrono24.com", "fossil.com", "swarovski.com", "farfetch.com",
  "ssense.com", "selfridges.com", "cettire.com", "mytheresa.com", "mrporter.com", "net-a-porter.com",
  "yesstyle.com", "fragrancenet.com", "bloomingdales.sa", "bloomingdales.com", "homecentre.com", "sunandsandsports.com",
  "maxfashion.com", "centrepointstores.com", "faces.sa", "zara.com",
  "iherb.com", "sephora.com", "sephora.co.uk", "sephora.fr", "sephora.de", "sephora.es", "sephora.it", "sephora.com.mx", "sephora.com.br",
  "lookfantastic.com", "cultbeauty.com", "fragrancex.com", "niceonesa.com", "goldenscent.com",
  "nike.com", "adidas.com", "puma.com", "newbalance.com", "underarmour.com", "decathlon.com",
  "decathlon.co.uk", "decathlon.de", "decathlon.fr", "decathlon.es", "decathlon.it", "decathlon.nl", "decathlon.pl",
  "decathlon.se", "decathlon.pt", "decathlon.at", "decathlon.be", "decathlon.ch", "decathlon.ca", "decathlon.com.br", "decathlon.com.mx",
  "apple.com", "samsung.com", "sony.com", "mi.com", "lenovo.com", "hp.com", "dell.com",
  "anker.com", "bose.com", "jbl.com", "logitech.com", "razer.com", "bhphotovideo.com",
  "dyson.com", "banggood.com", "geekbuying.com",
  "bestbuy.com", "bestbuy.ca", "newegg.com", "newegg.ca", "currys.co.uk", "coolblue.nl", "coolblue.be",
  "pccomponentes.com", "pccomponentes.pt", "darty.com", "boulanger.com", "digitec.ch", "mediaworld.it",
  "mediamarkt.de", "mediamarkt.es", "mediamarkt.nl", "mediamarkt.pl", "mediamarkt.at", "mediamarkt.be", "fnac.com",
  "ikea.com", "wayfair.com", "wayfair.ca", "wayfair.co.uk", "homedepot.com", "homedepot.ca", "canadiantire.ca", "lowes.com", "macys.com", "nordstrom.com",
  "namshi.com", "6thstreet.com", "vogacloset.com", "stylishop.com", "levelshoes.com",
  "asos.com", "trendyol.com", "zalando.de", "zalando.co.uk", "zalando.fr", "zalando.es", "zalando.it", "zalando.nl",
  "zalando.pl", "zalando.se", "zalando.at", "zalando.ch", "zalando.be",
  "etsy.com", "mumzworld.com", "lego.com", "sunglasshut.com", "ray-ban.com",
  "theoutnet.com", "yoox.com", "luisaviaroma.com", "24s.com", "harrods.com", "harveynichols.com",
  "saksfifthavenue.com", "revolve.com", "endclothing.com", "footlocker.com", "footlocker.co.uk", "footlocker.de",
  "footlocker.fr", "footlocker.es", "footlocker.it", "footlocker.nl", "footlocker.pl", "footlocker.ca", "footlocker.eu", "jdsports.co.uk",
  "stockx.com", "spacenk.com", "beautybay.com", "strawberrynet.com", "perfume.com",
  "myprotein.com", "vitacost.com", "garmin.com", "dji.com", "gopro.com", "sennheiser-hearing.com",
  "marshall.com", "corsair.com", "steelseries.com", "ugreen.com", "asus.com", "acer.com",
  "miniinthebox.com", "tissotwatches.com", "citizenwatch.com", "casio.com",
  "charleskeith.com", "charleskeith.eu", "coach.com", "michaelkors.com", "hm.com", "mango.com",
]);

const VERIFIED_SEARCH_DOMAINS_SET = new Set([
  ...CANDIDATE_STORES.map((s) => s.domain.toLowerCase().replace(/^www\./, "")),
  ...MAJOR_RETAIL_DOMAINS,
  "amazon.sa", "amazon.ae", "amazon.eg", "amazon.co.uk", "amazon.de", "amazon.fr",
  "amazon.es", "amazon.it", "amazon.nl", "amazon.pl", "amazon.se", "amazon.com.be",
  "amazon.com.tr", "amazon.in", "amazon.co.jp", "amazon.com.au", "amazon.ca", "amazon.com.br", "amazon.com.mx",
  "ebay.co.uk", "ebay.de", "ebay.fr", "ebay.es", "ebay.it", "ebay.ca", "ebay.com.au",
  "walmart.ca", "walmart.com.mx", "newegg.ca", "sephora.sa", "sephora.ae", "sephora.pl", "sephora.se",
  "ounass.ae", "ounass.com", "bloomingdales.ae", "bloomingdales.com", "faces.ae",
  "carrefourqatar.com", "carrefour.fr", "carrefour.es", "carrefour.it", "carrefour.com.br", "jumia.ma",
  "mercadolivre.com.br", "mercadolibre.com.mx", "mercadolibre.com.ar", "mercadolibre.cl", "mercadolibre.com.co", "mercadolibre.com.pe",
  "decathlon.com.sa", "decathlon.ae", "decathlon.co.uk", "decathlon.de", "decathlon.fr",
  "decathlon.es", "decathlon.it", "decathlon.nl", "decathlon.pl", "decathlon.se", "decathlon.pt", "decathlon.at", "decathlon.be", "decathlon.ch",
  "footlocker.co.uk", "footlocker.com.sa", "footlocker.ae", "footlocker.com.kw", "footlocker.de", "footlocker.fr",
  "footlocker.es", "footlocker.it", "footlocker.nl", "footlocker.pl", "footlocker.be", "footlocker.at", "footlocker.pt", "footlocker.ca", "footlocker.eu",
  "zalando.ie", "zalando.dk", "zalando.no", "zalando.fi", "zalando.cz",
  "fnac.es", "fnac.pt", "fnac.be", "charleskeith.co.uk", "charleskeith.eu",
  "saco.sa", "almanea.sa", "nahdionline.com", "danube.sa", "panda.sa", "zara.com",
  "tvcmall.com", "gshopper.com", "costco.com", "costco.ca", "costco.co.uk", "costco.com.mx",
  "mi.com", "apple.com", "sony.com", "btech.com", "hepsiburada.com",
]);

export function hasVerifiedStoreSearchTemplate(domain: string): boolean {
  const norm = normalizeDomain(domain);
  if (!norm) return false;
  if (VERIFIED_SEARCH_DOMAINS_SET.has(norm)) return true;
  for (const d of VERIFIED_SEARCH_DOMAINS_SET) {
    if (norm.endsWith(`.${d}`)) return true;
  }
  return false;
}

// Non-retail service categories from /v2/merchant that should never pollute physical product searches
const NON_RETAIL_SERVICE_PATTERN =
  /\b(vpn|antivirus|malwarebytes|bitdefender|mcafee|webroot|adguard|keepersecurity|iolo|web hosting|cloud hosting|hostpapa|hostgator|inmotionhosting|networksolutions|domain registrar|flights?|airlines?|hotels?|hostels?|interhome|car rental|foxrentacar|sixt|hertz|easirent|travel insurance|crypto|forex|trading|casino|megacasino|casumo|betting|gambling|worldoftanks|plarium|dating|loan|mortgage|credit card|bank(?:ing)?|insurance|verti|ticketmaster|stubhub|ticketliquidator|regus|jimdo|weightwatchers|getabstract|fiverr|ziprecruiter|saas|vps|proxy)\b/i;

// Non-retail Takeads category IDs (car rentals, hotels, airlines, insurance, banking, loans, hosting, antivirus, utilities, jobs, games/gambling)
const NON_RETAIL_TAKEADS_CATEGORY_IDS = new Set<number>([
  5, 6, 7, 8, 9, 11, 12, 15, 16, 22, 23, 29, 30, 31, 32, 36, 37, 38, 39, 41, 44, 45, 46, 51, 52, 53, 54, 56, 58, 62, 63, 66, 69, 71, 79, 81,
]);

function getRegionForCountry(countryCode: string): RegionTag {
  const cc = (countryCode || "US").toUpperCase();
  if (cc === "US") return "US";
  if (cc === "CA") return "CA";
  if (cc === "GB" || cc === "UK") return "UK";
  if (ME_COUNTRIES.has(cc)) return "ME";
  if (EU_COUNTRIES.has(cc)) return "EU";
  if (APAC_COUNTRIES.has(cc)) return "APAC";
  if (LATAM_COUNTRIES.has(cc)) return "LATAM";
  return "GLOBAL";
}

export function getTakeadsPublicKey(): string {
  return (process.env.TAKEADS_PUBLIC_KEY || "").trim();
}

export function getTakeadsSubId(): string {
  const raw = (process.env.TAKEADS_SUB_ID || "pezeex").trim();
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  return clean || "pezeex";
}

export function isTakeadsConfigured(): boolean {
  return getTakeadsPublicKey().length > 0;
}

export function normalizeDomain(raw: string): string {
  let d = (raw || "").toLowerCase().trim();
  if (!d) return "";
  d = d.replace(/^https?:\/\//i, "").split("/")[0].split("?")[0].split("#")[0];
  d = d.replace(/:\d+$/, "").replace(/^www\./, "").replace(/\.$/, "");
  if (!d || d.length > 120 || isPrivateOrInternalHost(d)) return "";
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(d)) {
    return "";
  }
  return d;
}

export function extractBrandRootLabel(domain: string): string {
  const norm = normalizeDomain(domain);
  if (!norm) return "";
  const parts = norm.split(".");
  if (parts.length < 2) return norm;
  const last = parts[parts.length - 1];
  const secondLast = parts[parts.length - 2];
  // Handle ccTLDs like .co.uk, .com.sa, .com.au, .com.mx, .com.br, .com.eg
  if (parts.length >= 3 && last.length === 2 && (secondLast === "co" || secondLast === "com" || secondLast === "net" || secondLast === "org")) {
    return parts[parts.length - 3];
  }
  return secondLast;
}

export function hostMatchesMerchantDomain(host: string, merchantDomain: string): boolean {
  const h = normalizeDomain(host);
  const m = normalizeDomain(merchantDomain);
  if (!h || !m) return false;
  if (h === m || h.endsWith("." + m)) return true;
  const hBrand = extractBrandRootLabel(h);
  const mBrand = extractBrandRootLabel(m);
  return hBrand.length >= 3 && hBrand === mBrand;
}

function cleanApiText(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string" && typeof raw !== "number") return "";
  return String(raw)
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function isValidHttpsUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1200 || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port && parsed.port !== "443") return false;
    if (!parsed.hostname || isPrivateOrInternalHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

function isSafePublicHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || rawUrl.length > 2000 || /[\u0000-\u001F\u007F]/.test(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port && parsed.port !== "443" && !(parsed.protocol === "http:" && parsed.port === "80")) {
      return false;
    }
    if (!parsed.hostname || isPrivateOrInternalHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

function isGenuineTakeadsAffiliateLink(
  rawUrl: unknown,
  merchantDomain?: string,
  originalIri?: string
): rawUrl is string {
  if (!isValidHttpsUrl(rawUrl)) return false;
  const trimmed = rawUrl.trim();
  if (originalIri && trimmed === originalIri.trim()) return false;
  try {
    const host = normalizeDomain(new URL(trimmed).hostname);
    if (!host) return false;
    // A genuine Takeads commission link must route through a tracking redirector (e.g. tatrck.com),
    // never directly to the merchant's own raw store domain without affiliate tracking.
    if (merchantDomain && hostMatchesMerchantDomain(host, merchantDomain)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export interface TakeadsMerchant {
  id: string;
  name: string;
  domain: string;
  domains: string[];
  countryCodes: string[]; // Empty array means explicitly global / unrestricted
  categories: string[];
  description: string;
  trackingLink: string;
  isDeeplinkEnabled: boolean;
  hasVerifiedCommission: boolean;
  maxCommissionValue: number;
  commissionCountries: string[]; // Empty means commission applies to merchant's countryCodes / global
  source: "merchant-api" | "resolve-probe";
}

export interface TakeadsResolveResult {
  ok: boolean;
  authError?: boolean;
  linksByIri: Map<string, string>;
}

let hasLoggedAuthWarning = false;

export async function resolveTakeadsUrls(
  urls: string[],
  signal?: AbortSignal
): Promise<TakeadsResolveResult> {
  const linksByIri = new Map<string, string>();
  const publicKey = getTakeadsPublicKey();
  if (!publicKey) {
    return { ok: false, linksByIri };
  }

  const uniqueUrls: string[] = [];
  const seen = new Set<string>();
  for (const u of urls) {
    if (typeof u !== "string") continue;
    const trimmed = u.trim();
    if (!trimmed || !trimmed.startsWith("https://") || seen.has(trimmed)) continue;
    seen.add(trimmed);
    uniqueUrls.push(trimmed);
  }

  if (uniqueUrls.length === 0) {
    return { ok: true, linksByIri };
  }

  const subId = getTakeadsSubId();
  const batches: string[][] = [];
  for (let offset = 0; offset < uniqueUrls.length; offset += TAKEADS_MAX_URLS_PER_BATCH) {
    batches.push(uniqueUrls.slice(offset, offset + TAKEADS_MAX_URLS_PER_BATCH));
  }

  let authError = false;
  let anySuccess = false;

  await Promise.all(
    batches.map(async (batch) => {
      if (signal?.aborted) return;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TAKEADS_REQUEST_TIMEOUT_MS);
      const onParentAbort = () => controller.abort();
      signal?.addEventListener("abort", onParentAbort, { once: true });

      try {
        const response = await fetch(TAKEADS_RESOLVE_ENDPOINT, {
          method: "PUT",
          redirect: "error",
          headers: {
            Authorization: `Bearer ${publicKey}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            iris: batch,
            subId,
          }),
          signal: controller.signal,
        });

        if (response.status === 401 || response.status === 403) {
          if (!hasLoggedAuthWarning) {
            hasLoggedAuthWarning = true;
            console.warn(`[Takeads] Authentication failed (HTTP ${response.status}).`);
          }
          authError = true;
          return;
        }

        if (!response.ok) {
          console.warn(`[Takeads] Resolve API returned HTTP ${response.status}`);
          return;
        }

        const payload: any = await response.json();
        const entries = Array.isArray(payload?.data) ? payload.data : [];
        for (const entry of entries) {
          const iri = typeof entry?.iri === "string" ? entry.iri.trim() : "";
          const trackingLink = entry?.trackingLink;
          const iriDomain = iri ? normalizeDomain(iri) : "";
          if (iri && isGenuineTakeadsAffiliateLink(trackingLink, iriDomain, iri)) {
            const cleanTracking = trackingLink.trim();
            if (isKnownBrokenCampaignUrl(cleanTracking.toLowerCase())) continue;
            try {
              const dl = (new URL(cleanTracking).searchParams.get("deeplink") || "").toLowerCase();
              if (dl && isKnownBrokenCampaignUrl(dl)) continue;
            } catch {
              continue;
            }
            linksByIri.set(iri, cleanTracking);
          }
        }
        anySuccess = true;
      } catch (err: any) {
        if (!signal?.aborted) {
          console.warn("[Takeads] Resolve request failed:", err?.message || err);
        }
      } finally {
        clearTimeout(timeoutId);
        signal?.removeEventListener("abort", onParentAbort);
      }
    })
  );

  if (authError && !anySuccess) {
    return { ok: false, authError: true, linksByIri };
  }
  return { ok: anySuccess, linksByIri };
}

function parseNumericCommissionValue(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw === "string") {
    const cleaned = raw.replace(/,/g, ".").trim();
    const match = cleaned.match(/-?\d+(?:\.\d+)?/);
    if (match) {
      const parsed = Number.parseFloat(match[0]);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

function extractRawMerchantDomains(raw: any): string[] {
  const rawDomains: string[] = [];
  if (typeof raw?.defaultDomain === "string") rawDomains.push(raw.defaultDomain);
  if (typeof raw?.domain === "string") rawDomains.push(raw.domain);
  if (Array.isArray(raw?.domains)) {
    for (const d of raw.domains) {
      if (typeof d === "string") rawDomains.push(d);
      else if (d && typeof d.domain === "string") rawDomains.push(d.domain);
    }
  }
  if (typeof raw?.website === "string") rawDomains.push(raw.website);

  const domains: string[] = [];
  const seenDom = new Set<string>();
  for (const rd of rawDomains) {
    const norm = normalizeDomain(rd);
    if (norm && !seenDom.has(norm)) {
      seenDom.add(norm);
      domains.push(norm);
    }
  }
  return domains;
}

interface ParsedMerchantResult {
  merchant: TakeadsMerchant | null;
  excludedDomains: string[];
}

function parseMerchantObject(raw: any): ParsedMerchantResult {
  if (!raw || typeof raw !== "object") return { merchant: null, excludedDomains: [] };

  const domains = extractRawMerchantDomains(raw);
  if (domains.length === 0) return { merchant: null, excludedDomains: [] };

  const statusLower = typeof raw.status === "string" ? raw.status.toLowerCase().trim() : "";
  if (
    raw.isActive === false ||
    raw.active === false ||
    raw.isMonetizable === false ||
    raw.monetizable === false ||
    raw.canMonetize === false ||
    raw.hasCommission === false ||
    raw.deeplinkAllowed === false ||
    raw.isDeeplinkEnabled === false ||
    statusLower === "inactive" ||
    statusLower === "disabled" ||
    statusLower === "paused" ||
    statusLower === "closed" ||
    statusLower === "rejected"
  ) {
    return { merchant: null, excludedDomains: domains };
  }

  if (
    typeof raw.categoryId === "number" &&
    NON_RETAIL_TAKEADS_CATEGORY_IDS.has(raw.categoryId) &&
    !domains.some((d) => MAJOR_RETAIL_DOMAINS.has(d))
  ) {
    return { merchant: null, excludedDomains: domains };
  }

  // Strictly inspect Takeads commission fields so zero/unverified-commission merchants are NEVER suggested
  let hasPositiveCommission = false;
  let hasRateArrayPositive = false;
  let maxCommissionValue = 0;
  const commissionCountriesSet = new Set<string>();
  const adCampaignCountriesSet = new Set<string>();
  let hasWorldwideRate = false;

  const rateArrays = [raw.commissionRates, raw.rates, raw.commissions, raw.payouts, raw.tariffs];
  for (const arr of rateArrays) {
    if (!Array.isArray(arr)) continue;
    for (const rateObj of arr) {
      if (!rateObj || typeof rateObj !== "object") continue;
      if (rateObj.isActive === false || rateObj.active === false) continue;
      const candidates = [
        rateObj.percentageCommission,
        rateObj.fixedCommission,
        rateObj.value,
        rateObj.rate,
        rateObj.amount,
        rateObj.commission,
        rateObj.max,
        rateObj.min,
        rateObj.percent,
        rateObj.percentage,
        rateObj.payout,
      ];
      let entryVal = 0;
      for (const c of candidates) {
        const num = parseNumericCommissionValue(c);
        if (num !== null && num > entryVal) {
          entryVal = num;
        }
      }
      if (entryVal > 0) {
        hasPositiveCommission = true;
        hasRateArrayPositive = true;
        if (entryVal > maxCommissionValue) maxCommissionValue = entryVal;
        const rateGeos = rateObj.geo ?? rateObj.countryCodes ?? rateObj.countries ?? rateObj.regions;
        if (Array.isArray(rateGeos) && rateGeos.length > 0) {
          for (const g of rateGeos) {
            const code = typeof g === "string" ? g.trim().toUpperCase() : "";
            if (code === "WW" || code === "ALL" || code === "GLOBAL" || code === "WORLDWIDE") {
              hasWorldwideRate = true;
            } else if (/^[A-Z]{2}$/.test(code)) {
              commissionCountriesSet.add(code);
            }
          }
        } else {
          hasWorldwideRate = true;
        }
      }
    }
  }

  // Inspect active adCampaigns (Takeads CPC/CPS campaign rates by countryCode)
  if (Array.isArray(raw.adCampaigns)) {
    const nowMs = Date.now();
    for (const camp of raw.adCampaigns) {
      if (!camp || typeof camp !== "object") continue;
      if (camp.allowDeeplink === false || camp.isActive === false || camp.active === false) continue;
      if (typeof camp.activeFrom === "string") {
        const fromMs = Date.parse(camp.activeFrom);
        if (Number.isFinite(fromMs) && fromMs > nowMs) continue;
      }
      if (typeof camp.activeTo === "string") {
        const toMs = Date.parse(camp.activeTo);
        if (Number.isFinite(toMs) && toMs < nowMs) continue;
      }
      const campRates = Array.isArray(camp.rates) ? camp.rates : [];
      for (const rt of campRates) {
        if (!rt || typeof rt !== "object") continue;
        const rtVal =
          parseNumericCommissionValue(rt.clickRate) ??
          parseNumericCommissionValue(rt.rate) ??
          parseNumericCommissionValue(rt.value) ??
          parseNumericCommissionValue(rt.amount) ??
          parseNumericCommissionValue(rt.percentageCommission) ??
          parseNumericCommissionValue(rt.fixedCommission) ??
          0;
        if (rtVal > 0) {
          hasPositiveCommission = true;
          if (rtVal > maxCommissionValue) maxCommissionValue = rtVal;
          const rtGeo = typeof rt.countryCode === "string" ? rt.countryCode.trim().toUpperCase() : "";
          if (/^[A-Z]{2}$/.test(rtGeo)) {
            adCampaignCountriesSet.add(rtGeo);
          }
        }
      }
    }
  }

  const scalarCommissionCandidates = [
    raw.averageCommission,
    raw.avgCommission,
    raw.maximumCommission,
    raw.minimumCommission,
    raw.commission,
    raw.commissionRate,
    raw.maxCommission,
    raw.payout,
  ];
  for (const sc of scalarCommissionCandidates) {
    const num = parseNumericCommissionValue(sc);
    if (num !== null && num > 0) {
      hasPositiveCommission = true;
      if (num > maxCommissionValue) maxCommissionValue = num;
    }
  }

  if (!hasPositiveCommission) {
    return { merchant: null, excludedDomains: domains };
  }

  const primaryDomain = domains[0];
  const name = cleanApiText(raw.name || raw.merchantName || raw.title || primaryDomain, 80) || primaryDomain;
  const id = cleanApiText(raw.id ?? raw.merchantId ?? primaryDomain, 80) || primaryDomain;

  const countryCodes: string[] = [];
  const rawCountries = Array.isArray(raw.countryCodes)
    ? raw.countryCodes
    : Array.isArray(raw.countries)
      ? raw.countries
      : [];
  for (const c of rawCountries) {
    const code = typeof c === "string" ? c.trim().toUpperCase() : "";
    if (/^[A-Z]{2}$/.test(code) && !countryCodes.includes(code)) {
      countryCodes.push(code);
    }
  }

  // Merge active adCampaign country availability carefully:
  // - If countryCodes is empty AND there are no worldwide CPA commissionRates, restrict to adCampaign countries
  //   (e.g. "Douglas DE" has countryCodes: [] and adCampaigns.rates only for DE).
  // - If countryCodes is non-empty AND adCampaigns add active countries (e.g. Temu ES + US/GB/etc), union them.
  if (countryCodes.length === 0 && !hasRateArrayPositive && adCampaignCountriesSet.size > 0) {
    for (const cCode of adCampaignCountriesSet) {
      countryCodes.push(cCode);
      commissionCountriesSet.add(cCode);
    }
    hasWorldwideRate = false;
  } else if (countryCodes.length > 0 && adCampaignCountriesSet.size > 0) {
    for (const cCode of adCampaignCountriesSet) {
      if (!countryCodes.includes(cCode)) {
        countryCodes.push(cCode);
      }
    }
  }

  const categories: string[] = [];
  const rawCats = Array.isArray(raw.categories)
    ? raw.categories
    : Array.isArray(raw.categoryNames)
      ? raw.categoryNames
      : [];
  for (const cat of rawCats) {
    const label =
      typeof cat === "string"
        ? cleanApiText(cat, 50)
        : cat && typeof cat === "object"
          ? cleanApiText(cat.name || cat.title || cat.slug || "", 50)
          : "";
    if (label && !categories.includes(label)) {
      categories.push(label);
    }
  }

  const description = cleanApiText(raw.description || raw.shortDescription || "", 160);
  const trackingLink = isGenuineTakeadsAffiliateLink(raw.trackingLink, primaryDomain)
    ? raw.trackingLink.trim()
    : isGenuineTakeadsAffiliateLink(raw.affiliateUrl, primaryDomain)
      ? raw.affiliateUrl.trim()
      : "";
  const isDeeplinkEnabled = raw.deeplinkAllowed !== false && raw.isDeeplinkEnabled !== false;
  const commissionCountries = hasWorldwideRate ? [] : Array.from(commissionCountriesSet);

  return {
    merchant: {
      id,
      name,
      domain: primaryDomain,
      domains,
      countryCodes,
      categories,
      description,
      trackingLink,
      isDeeplinkEnabled,
      hasVerifiedCommission: hasPositiveCommission,
      maxCommissionValue,
      commissionCountries,
      source: "merchant-api",
    },
    excludedDomains: [],
  };
}

function indexMerchantsByDomain(merchants: TakeadsMerchant[]): Map<string, TakeadsMerchant> {
  const byDomain = new Map<string, TakeadsMerchant>();
  for (const m of merchants) {
    if (!byDomain.has(m.domain)) {
      byDomain.set(m.domain, m);
    }
    for (const d of m.domains) {
      if (!byDomain.has(d)) {
        byDomain.set(d, m);
      }
    }
  }
  return byDomain;
}

// -------------------------------------------------------------------------
// Global Takeads Merchant Directory & Redirect Health Cache
// -------------------------------------------------------------------------

interface VerifiedProbeCache {
  expiresAt: number;
  byDomain: Map<string, { candidate: CandidateStore; trackingLink: string }>;
}

interface GlobalMerchantDirectory {
  expiresAt: number;
  syncedPages: number;
  isComplete: boolean;
  byDomain: Map<string, TakeadsMerchant>;
  byCountry: Map<string, TakeadsMerchant[]>;
  globalMerchants: TakeadsMerchant[];
  excludedNonCommissionDomains: Set<string>;
}

let probeCache: VerifiedProbeCache | null = null;
let probeInFlight: Promise<{ ok: boolean; authError?: boolean }> | null = null;
// Caches live PUT /v2/resolve monetization checks per domain for this publisher's Public Key
const resolveMonetizationCache = new Map<string, { monetizable: boolean; expiresAt: number }>();

function getCachedResolveMonetization(domain: string): boolean | null {
  const norm = normalizeDomain(domain);
  if (!norm) return null;
  const entry = resolveMonetizationCache.get(norm);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    resolveMonetizationCache.delete(norm);
    return null;
  }
  return entry.monetizable;
}

function setCachedResolveMonetization(domain: string, monetizable: boolean): void {
  const norm = normalizeDomain(domain);
  if (!norm) return;
  resolveMonetizationCache.set(norm, {
    monetizable,
    expiresAt: Date.now() + TAKEADS_CATALOG_TTL_MS,
  });
}

let globalDirectory: GlobalMerchantDirectory = {
  expiresAt: 0,
  syncedPages: 0,
  isComplete: false,
  byDomain: new Map(),
  byCountry: new Map(),
  globalMerchants: [],
  excludedNonCommissionDomains: new Set(),
};
let directorySyncInFlight: Promise<void> | null = null;
let merchantApiUnavailableUntil = 0;

function addMerchantToGlobalDirectory(dir: GlobalMerchantDirectory, merchant: TakeadsMerchant): void {
  if (dir.byDomain.has(merchant.domain)) return;
  dir.byDomain.set(merchant.domain, merchant);
  for (const d of merchant.domains) {
    if (!dir.byDomain.has(d)) {
      dir.byDomain.set(d, merchant);
    }
  }
  if (merchant.countryCodes.length === 0) {
    dir.globalMerchants.push(merchant);
  } else {
    for (const cc of merchant.countryCodes) {
      let arr = dir.byCountry.get(cc);
      if (!arr) {
        arr = [];
        dir.byCountry.set(cc, arr);
      }
      arr.push(merchant);
    }
  }
}

async function fetchMerchantsPageFromApi(
  nextCursor: string | null,
  signal?: AbortSignal
): Promise<{
  ok: boolean;
  status: number;
  merchants: TakeadsMerchant[];
  excludedDomains: string[];
  next: string | null;
}> {
  const publicKey = getTakeadsPublicKey();
  if (!publicKey) return { ok: false, status: 0, merchants: [], excludedDomains: [], next: null };

  const params = new URLSearchParams();
  params.set("limit", "500");
  params.set("isActive", "true");
  if (nextCursor) {
    params.set("next", nextCursor);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TAKEADS_REQUEST_TIMEOUT_MS);
  const onParentAbort = () => controller.abort();
  signal?.addEventListener("abort", onParentAbort, { once: true });

  try {
    const response = await fetch(`${TAKEADS_MERCHANT_ENDPOINT}?${params.toString()}`, {
      method: "GET",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${publicKey}`,
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return { ok: false, status: response.status, merchants: [], excludedDomains: [], next: null };
    }

    const payload: any = await response.json();
    const rawList = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.merchants)
        ? payload.merchants
        : Array.isArray(payload?.items)
          ? payload.items
          : [];

    const merchants: TakeadsMerchant[] = [];
    const excludedDomains: string[] = [];
    for (const item of rawList) {
      const parsed = parseMerchantObject(item);
      if (parsed.merchant) {
        merchants.push(parsed.merchant);
      } else if (parsed.excludedDomains.length > 0) {
        excludedDomains.push(...parsed.excludedDomains);
      }
    }

    const rawNext = payload?.meta?.next ?? payload?.next ?? null;
    const next =
      typeof rawNext === "string" && rawNext.trim()
        ? rawNext.trim()
        : typeof rawNext === "number" && Number.isFinite(rawNext)
          ? String(rawNext)
          : null;

    return { ok: true, status: response.status, merchants, excludedDomains, next };
  } catch (err: any) {
    if (!signal?.aborted) {
      console.warn("[Takeads] Merchant API fetch failed:", err?.message || err);
    }
    return { ok: false, status: 0, merchants: [], excludedDomains: [], next: null };
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onParentAbort);
  }
}

export function warmTakeadsDirectory(): void {
  void triggerBackgroundDirectorySync();
}

function triggerBackgroundDirectorySync(): Promise<void> {
  const now = Date.now();
  if (!isTakeadsConfigured() || now < merchantApiUnavailableUntil) {
    return Promise.resolve();
  }
  if (globalDirectory.isComplete && now < globalDirectory.expiresAt) {
    return Promise.resolve();
  }
  if (directorySyncInFlight) {
    return directorySyncInFlight;
  }

  directorySyncInFlight = (async () => {
    const freshDir: GlobalMerchantDirectory =
      globalDirectory.syncedPages > 0 && now < globalDirectory.expiresAt
        ? globalDirectory
        : {
            expiresAt: now + TAKEADS_CATALOG_TTL_MS,
            syncedPages: 0,
            isComplete: false,
            byDomain: new Map(),
            byCountry: new Map(),
            globalMerchants: [],
            excludedNonCommissionDomains: new Set(),
          };

    let cursor: string | null = null;
    let totalAdded = 0;

    for (let page = 0; page < TAKEADS_MAX_MERCHANT_SYNC_PAGES; page++) {
      const res = await fetchMerchantsPageFromApi(cursor);
      if (!res.ok) {
        if (res.status === 401 || res.status === 403 || res.status === 404) {
          merchantApiUnavailableUntil = Date.now() + 15 * 60 * 1000;
        }
        break;
      }

      for (const excludedDom of res.excludedDomains) {
        freshDir.excludedNonCommissionDomains.add(excludedDom);
      }
      for (const m of res.merchants) {
        freshDir.excludedNonCommissionDomains.delete(m.domain);
        addMerchantToGlobalDirectory(freshDir, m);
        totalAdded++;
      }
      freshDir.syncedPages = page + 1;
      freshDir.expiresAt = Date.now() + TAKEADS_CATALOG_TTL_MS;
      globalDirectory = freshDir;

      if (!res.next || (res.merchants.length === 0 && res.excludedDomains.length === 0)) {
        freshDir.isComplete = true;
        break;
      }
      cursor = res.next;
    }

    if (totalAdded > 0) {
      console.log(
        `[Takeads] Synced ${freshDir.byDomain.size} unique active commission merchants across ${freshDir.byCountry.size} countries (excluded ${freshDir.excludedNonCommissionDomains.size} non-commission/inactive domains).`
      );
    }
  })().finally(() => {
    directorySyncInFlight = null;
  });

  return directorySyncInFlight;
}

// Tracks domains & brand families explicitly flagged as broken/expired campaigns
const brokenTakeadsDomains = new Map<string, number>();
const brokenBrandFamilies = new Map<string, number>();

const DEAD_RETAIL_DOMAINS = new Set([
  "ounass.sa",
  "panda.com.sa",
  "decathlon.sa",
  "tomtop.com",
  "sivvi.com",
  "zaful.com",
  "virginmegastore.sa",
  "faces.com",
  "wayfair.de",
  "bloomingdales.de",
  "carrefourkuwait.com",
  "carrefourbahrain.com",
  "carrefouroman.com",
  "carrefourjordan.com",
]);

function isBrokenTakeadsDomain(domain: string): boolean {
  const norm = normalizeDomain(domain);
  if (!norm) return false;
  if (DEAD_RETAIL_DOMAINS.has(norm)) return true;
  const now = Date.now();
  const exp = brokenTakeadsDomains.get(norm);
  if (exp) {
    if (now > exp) {
      brokenTakeadsDomains.delete(norm);
    } else {
      return true;
    }
  }
  const brand = extractBrandRootLabel(norm);
  if (brand) {
    const brandExp = brokenBrandFamilies.get(brand);
    if (brandExp) {
      if (now > brandExp) {
        brokenBrandFamilies.delete(brand);
      } else {
        return true;
      }
    }
  }
  return false;
}

function isKnownBrokenCampaignUrl(urlLower: string): boolean {
  return (
    urlLower.includes("onelink.shein.com") ||
    (urlLower.includes("thevospad.com") && urlLower.includes("onelink.")) ||
    urlLower.includes("i.gtxen.com") ||
    urlLower.includes("kuiper/un1.html") ||
    urlLower.includes("/ark/default") ||
    urlLower.includes("campaign_expired") ||
    urlLower.includes("campaign_paused") ||
    urlLower.includes("offer_inactive") ||
    urlLower.includes("offer_disabled") ||
    urlLower.includes("offer_not_found") ||
    urlLower.includes("no_active_offer") ||
    urlLower.includes("advertiser_disabled") ||
    urlLower.includes("program_closed") ||
    urlLower.includes("inactive_campaign") ||
    urlLower.includes("targeting_failed") ||
    urlLower.includes("tatrck.com/error")
  );
}

const STRONG_SEARCH_QUERY_PARAM_KEYS = new Set([
  "q", "k", "keyword", "keywords", "search", "query", "text", "st", "kw",
  "searchtext", "search_text", "textsearch", "f_search", "searchkey", "searchterm",
  "searchvalue", "stext", "_nkw", "d", "term", "search_key", "freetext", "ntt", "qs",
  "search_query", "sk", "string", "tr",
]);

const WEAK_SEARCH_QUERY_PARAM_KEYS = new Set(["s", "p", "w"]);

const SEARCH_PATH_INDICATOR_RE =
  /\/(?:search|catalogsearch|aisearch|sitesearch|pdsearch|products-search|product-search|search-results|search_result|searchresult|searchresults|wholesale-|wholesale\/search|sch\/|sr(?:\/|$)|suche\/|katalog\/|catalogue?\/|catalogus\/|catalog\/|busqueda|recherche|buscar|zoeken|pesquisa|resultats|listing(?:\/|$)|list\.html|ara(?:\/|$)|c\/search|p\/pl|plp(?:\/|$)|busca\/|keyword\.php|featured\/|shopping\/search|shop\/search|mens\/search|s(?:\/[^/]+|$)|b$|l$|w$)/i;

export function isBareStoreHomepageUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    const hostLower = parsed.hostname.toLowerCase();
    const cleanPath = (parsed.pathname || "/").replace(/\/+$/, "").toLowerCase();
    // Generic error / 404 / bot challenge / verification / closure / non-search landing pages
    if (
      /\/(?:404|not[-_]?found|error|collection\.html|gdpr|blocked|risk\/challenge|gz\/account-verification|captcha|challenge|sorry|oops|maintenance|region[-_]?select|country[-_]?selector|announcement)(?:\/|$)/i.test(
        cleanPath
      )
    ) {
      return true;
    }
    // Mercado Libre / Mercado Livre search subdomains use listado.* / lista.* + product slug path
    if ((hostLower.startsWith("listado.") || hostLower.startsWith("lista.")) && cleanPath.length > 1) {
      return false;
    }
    // Explicit search endpoint path is never a bare homepage
    if (SEARCH_PATH_INDICATOR_RE.test(cleanPath)) return false;
    // Affiliate landing homepages like offer.alibaba.com/cps/<id> with no search path
    if (/^\/cps\/[a-z0-9_-]+$/i.test(cleanPath)) return true;
    // Bare root "/" or bare locale homepage (e.g. "/en", "/saudi-en", "/en-us", "/fr/en", "/home")
    // MUST be treated as a homepage even if a redirect kept stray "?q=..." params
    const isBareRootOrLocalePath =
      !cleanPath ||
      cleanPath === "" ||
      /^\/(?:home|homepage|welcome|store|shop|index(?:\.[a-z0-9]+)?|default(?:\.[a-z0-9]+)?|(?:[a-z]{2}(?:[-_][a-z]{2})?|(?:saudi|uae|egypt|qatar|kuwait|oman|bahrain|usa|uk|global|intl?|international)(?:[-_](?:ar|en))?)(?:\/(?:[a-z]{2}(?:[-_][a-z]{2})?|shop|store|home|homepage|welcome|index(?:\.[a-z0-9]+)?|default(?:\.[a-z0-9]+)?)){0,2})$/.test(
        cleanPath
      );
    if (isBareRootOrLocalePath) {
      // Allow explicit PHP index search endpoints like /index.php?main_page=advanced_search_result&keyword=...
      if (/^\/index\.php$/i.test(cleanPath) && parsed.searchParams.has("main_page")) {
        return false;
      }
      // Allow Oracle ATG/Endeca search used on Carrefour Spain (/global/?Dy=1&...&Ntt=query)
      if (cleanPath === "/global" && parsed.searchParams.get("Ntt")?.trim() && parsed.searchParams.get("Dy")) {
        return false;
      }
      return true;
    }
    for (const [key, val] of parsed.searchParams.entries()) {
      const kl = key.toLowerCase();
      const vt = val.trim();
      if (STRONG_SEARCH_QUERY_PARAM_KEYS.has(kl) && vt.length > 0) {
        return false;
      }
      if (WEAK_SEARCH_QUERY_PARAM_KEYS.has(kl) && /[a-zA-Z\u0600-\u06FF]{2,}/.test(vt) && !/^[0-9a-f]{12,}$/i.test(vt)) {
        return false;
      }
    }
    return false;
  } catch {
    return true;
  }
}

async function ensureVerifiedProbeCache(signal?: AbortSignal): Promise<{ ok: boolean; authError?: boolean }> {
  const now = Date.now();
  if (probeCache && now < probeCache.expiresAt && probeCache.byDomain.size > 0) {
    return { ok: true };
  }
  if (probeInFlight) {
    return probeInFlight;
  }

  probeInFlight = (async () => {
    const probeUrls = CANDIDATE_STORES.map((s) => s.probeUrl);
    const res = await resolveTakeadsUrls(probeUrls, signal);
    if (res.authError) {
      return { ok: false, authError: true };
    }
    if (!res.ok) {
      return { ok: Boolean(probeCache && probeCache.byDomain.size > 0) };
    }

    // Trust Takeads's live /v2/resolve response directly without crawling retail WAFs from server IPs.
    // Synchronously skip only explicitly known broken/expired campaign URLs.
    const map = new Map<string, { candidate: CandidateStore; trackingLink: string }>();
    for (const candidate of CANDIDATE_STORES) {
      const tracking = res.linksByIri.get(candidate.probeUrl);
      if (!tracking || !isValidHttpsUrl(tracking)) continue;

      const dom = normalizeDomain(candidate.domain);
      if (!dom) continue;

      const lowerTracking = tracking.toLowerCase();
      if (isKnownBrokenCampaignUrl(lowerTracking)) continue;

      try {
        const parsed = new URL(tracking);
        const dl = (parsed.searchParams.get("deeplink") || "").toLowerCase();
        if (dl && isKnownBrokenCampaignUrl(dl)) continue;
      } catch {
        continue;
      }

      map.set(dom, { candidate, trackingLink: tracking });
      setCachedResolveMonetization(dom, true);
    }

    if (map.size > 0) {
      probeCache = {
        expiresAt: Date.now() + TAKEADS_CATALOG_TTL_MS,
        byDomain: map,
      };
      console.log(`[Takeads] Verified ${map.size} active Takeads-compatible retail merchants via live /v2/resolve.`);
      return { ok: true };
    }
    return { ok: false };
  })().finally(() => {
    probeInFlight = null;
  });

  return probeInFlight;
}

const CCTLD_ALLOWED_COUNTRIES: Record<string, string[]> = {
  de: ["DE", "AT"],
  fr: ["FR", "BE", "CH", "LU"],
  it: ["IT", "CH"],
  es: ["ES", "PT"],
  nl: ["NL", "BE"],
  pl: ["PL"],
  se: ["SE"],
  dk: ["DK"],
  no: ["NO"],
  fi: ["FI"],
  cz: ["CZ"],
  at: ["AT", "DE"],
  ch: ["CH"],
  be: ["BE"],
  pt: ["PT"],
  ie: ["IE"],
  gr: ["GR"],
  hu: ["HU"],
  ro: ["RO"],
  ru: ["RU"],
  ua: ["UA"],
  uk: ["GB", "IE"],
  ca: ["CA"],
  au: ["AU", "NZ"],
  nz: ["NZ", "AU"],
  jp: ["JP"],
  in: ["IN"],
  br: ["BR"],
  mx: ["MX"],
  ar: ["AR"],
  cl: ["CL"],
  pe: ["PE"],
  sa: ["SA"],
  ae: ["AE"],
  eg: ["EG"],
  tr: ["TR"],
  kr: ["KR"],
  cn: ["CN"],
  tw: ["TW"],
  sg: ["SG"],
  my: ["MY"],
  id: ["ID"],
  th: ["TH"],
  vn: ["VN"],
  za: ["ZA"],
  eu: Array.from(EU_COUNTRIES),
};

const DOMAIN_COUNTRY_RESTRICTIONS: Record<string, string[]> = {
  "fragrancenet.com": ["US", "CA"],
  "walmart.com": ["US"],
  "walmart.ca": ["CA"],
  "walmart.com.mx": ["MX"],
  "costco.com": ["US"],
  "costco.ca": ["CA"],
  "costco.co.uk": ["GB", "IE"],
  "costco.com.mx": ["MX"],
  "newegg.com": ["US"],
  "newegg.ca": ["CA"],
  "homedepot.com": ["US"],
  "homedepot.ca": ["CA"],
  "canadiantire.ca": ["CA"],
  "wayfair.com": ["US"],
  "wayfair.ca": ["CA"],
  "wayfair.co.uk": ["GB", "IE"],
  "bestbuy.com": ["US"],
  "bestbuy.ca": ["CA"],
  "target.com": ["US"],
  "lowes.com": ["US"],
  "macys.com": ["US"],
  "bloomingdales.com": ["US", "CA", "GB", "IE", "DE", "FR", "ES", "IT", "NL", "PL", "SE", "BE", "AT", "CH", "PT", "DK", "NO", "FI", "CZ", "GR", "HU", "RO"],
  "bloomingdales.sa": ["SA", "KW", "BH", "OM"],
  "bloomingdales.ae": ["AE"],
  "johnlewis.com": ["GB", "IE"],
  "currys.co.uk": ["GB", "IE"],
  "argos.co.uk": ["GB", "IE"],
  "otto.de": ["DE", "AT", "CH"],
  "galaxus.ch": ["CH"],
  "digitec.ch": ["CH"],
  "galaxus.de": ["DE", "AT"],
  "mediaworld.it": ["IT"],
  "bol.com": ["NL", "BE"],
  "coolblue.nl": ["NL"],
  "coolblue.be": ["BE"],
  "allegro.pl": ["PL"],
  "cdiscount.com": ["FR", "BE"],
  "darty.com": ["FR", "BE"],
  "boulanger.com": ["FR"],
  "fnac.com": ["FR", "BE", "CH"],
  "fnac.be": ["BE"],
  "fnac.es": ["ES"],
  "fnac.pt": ["PT"],
  "carrefour.fr": ["FR", "BE"],
  "carrefour.es": ["ES"],
  "carrefour.it": ["IT"],
  "carrefour.com.br": ["BR"],
  "pccomponentes.com": ["ES"],
  "pccomponentes.pt": ["PT"],
  "elcorteingles.es": ["ES"],
  "elcorteingles.pt": ["PT"],
  "amazon.de": ["DE", "AT", "CH"],
  "amazon.fr": ["FR", "BE", "CH"],
  "amazon.it": ["IT", "CH"],
  "amazon.es": ["ES", "PT"],
  "amazon.nl": ["NL"],
  "amazon.pl": ["PL"],
  "amazon.se": ["SE", "DK", "NO", "FI"],
  "amazon.co.uk": ["GB", "IE"],
  "ebay.co.uk": ["GB", "IE"],
  "ebay.de": ["DE", "AT", "CH"],
  "ebay.fr": ["FR", "BE"],
  "ebay.it": ["IT"],
  "ebay.es": ["ES"],
  "ebay.ca": ["CA"],
  "mediamarkt.de": ["DE"],
  "mediamarkt.at": ["AT"],
  "mediamarkt.nl": ["NL"],
  "mediamarkt.pl": ["PL"],
  "mediamarkt.be": ["BE"],
  "mediamarkt.es": ["ES"],
  "zalando.de": ["DE"],
  "zalando.fr": ["FR"],
  "zalando.es": ["ES"],
  "zalando.it": ["IT"],
  "zalando.nl": ["NL"],
  "zalando.pl": ["PL"],
  "zalando.se": ["SE"],
  "zalando.at": ["AT"],
  "zalando.ch": ["CH"],
  "zalando.be": ["BE"],
  "decathlon.de": ["DE"],
  "decathlon.fr": ["FR"],
  "decathlon.es": ["ES"],
  "decathlon.it": ["IT"],
  "decathlon.nl": ["NL"],
  "decathlon.pl": ["PL"],
  "decathlon.se": ["SE"],
  "decathlon.pt": ["PT"],
  "decathlon.at": ["AT"],
  "decathlon.be": ["BE"],
  "decathlon.ch": ["CH"],
  "decathlon.co.uk": ["GB", "IE"],
  "decathlon.ca": ["CA"],
  "footlocker.es": ["ES"],
  "footlocker.de": ["DE"],
  "footlocker.fr": ["FR"],
  "footlocker.it": ["IT"],
  "footlocker.nl": ["NL"],
  "footlocker.pl": ["PL"],
  "footlocker.co.uk": ["GB", "IE"],
  "footlocker.ca": ["CA"],
  "sephora.es": ["ES"],
  "sephora.fr": ["FR"],
  "sephora.de": ["DE"],
  "sephora.it": ["IT"],
  "sephora.pl": ["PL"],
  "sephora.se": ["SE"],
  "sephora.co.uk": ["GB", "IE"],
  "sephora.com": ["US", "CA"],
  "sephora.com.mx": ["MX"],
  "sephora.com.br": ["BR"],
  "decathlon.com.mx": ["MX"],
  "decathlon.com.br": ["BR"],
  "magazineluiza.com.br": ["BR"],
  "extra.com.br": ["BR"],
  "mercadolivre.com.br": ["BR"],
  "mercadolibre.com.mx": ["MX"],
  "mercadolibre.com.ar": ["AR"],
  "mercadolibre.cl": ["CL"],
  "mercadolibre.com.co": ["CO"],
  "mercadolibre.com.pe": ["PE"],
  "amazon.com.mx": ["MX"],
  "amazon.com.be": ["BE"],
  "carrefourksa.com": ["SA"],
  "carrefouruae.com": ["AE"],
  "carrefourqatar.com": ["QA"],
  "carrefouregypt.com": ["EG"],
  "xcite.com": ["KW"],
  "virginmegastore.ae": ["AE"],
  "saudi.ounass.com": ["SA"],
  "niceonesa.com": ["SA", "AE", "KW", "QA", "BH", "OM"],
  "jarir.com": ["SA", "QA", "KW", "AE"],
  "extra.com": ["SA", "BH", "OM"],
  "saco.sa": ["SA"],
  "almanea.sa": ["SA"],
  "nahdionline.com": ["SA", "AE"],
  "panda.sa": ["SA"],
  "danube.sa": ["SA"],
  "btech.com": ["EG"],
  "luluhypermarket.com": ["SA", "AE", "QA", "BH", "OM", "KW", "EG"],
};

export function isForeignCountrySpecificMerchant(merchant: TakeadsMerchant, targetCountryCode: string): boolean {
  const cc = (targetCountryCode || "US").toUpperCase();
  const dom = merchant.domain.toLowerCase();
  if (DOMAIN_COUNTRY_RESTRICTIONS[dom] && !DOMAIN_COUNTRY_RESTRICTIONS[dom].includes(cc)) {
    return true;
  }
  const parts = dom.split(".");
  const tld = parts[parts.length - 1] || "";
  if (tld && CCTLD_ALLOWED_COUNTRIES[tld]) {
    if (!CCTLD_ALLOWED_COUNTRIES[tld].includes(cc)) {
      return true;
    }
  }
  const nameCountryMatch = merchant.name.trim().match(/\s+(DE|FR|IT|ES|NL|PL|SE|DK|NO|FI|CZ|AT|CH|BE|PT|GR|HU|RO|RU|UA|UK|GB|CA|AU|NZ|JP|IN|BR|MX|US|TR|KR|EU)$/);
  if (nameCountryMatch) {
    const suffix = nameCountryMatch[1] === "UK" ? "GB" : nameCountryMatch[1];
    if (suffix === "EU") {
      if (!EU_COUNTRIES.has(cc)) {
        return true;
      }
    } else if (suffix !== cc) {
      return true;
    }
  }
  return false;
}

/**
 * Returns strictly country-eligible, healthy Takeads merchants for `countryCode`.
 */
async function getVerifiedTakeadsMerchantsForCountry(
  countryCode: string,
  signal?: AbortSignal
): Promise<{ merchants: TakeadsMerchant[]; byDomain: Map<string, TakeadsMerchant>; authError?: boolean }> {
  const cc = (countryCode || "US").toUpperCase();
  const region = getRegionForCountry(cc);

  const syncPromise = triggerBackgroundDirectorySync();
  const probePromise = ensureVerifiedProbeCache(signal);
  const directoryWaitMs =
    !globalDirectory.isComplete && Date.now() >= merchantApiUnavailableUntil ? 18000 : 800;

  const [probeRes] = await Promise.all([
    probePromise,
    Promise.race([syncPromise, new Promise<void>((resolve) => setTimeout(resolve, directoryWaitMs))]),
  ]);

  if (probeRes.authError && globalDirectory.byDomain.size === 0) {
    return { merchants: [], byDomain: new Map(), authError: true };
  }

  const merged = new Map<string, TakeadsMerchant>();
  const isMerchantCommissionEligibleForCountry = (m: TakeadsMerchant): boolean => {
    if (m.isDeeplinkEnabled === false) return false;
    if (globalDirectory.excludedNonCommissionDomains.has(m.domain)) return false;
    if (getCachedResolveMonetization(m.domain) === false) return false;
    if (m.commissionCountries.length > 0 && !m.commissionCountries.includes(cc)) return false;
    return true;
  };

  // 1. Add strictly country-matched, commission-eligible merchants from live Takeads /v2/merchant API
  const countryApiMerchants = globalDirectory.byCountry.get(cc) || [];
  for (const m of countryApiMerchants) {
    if (isBrokenTakeadsDomain(m.domain) || isForeignCountrySpecificMerchant(m, cc)) continue;
    if (!isMerchantCommissionEligibleForCountry(m)) continue;
    if (!m.hasVerifiedCommission && getCachedResolveMonetization(m.domain) !== true) continue;
    merged.set(m.domain, m);
  }

  // 2. Add live /v2/resolve verified commission merchants eligible for this country/region
  // Cross-checked strictly against /v2/merchant so we NEVER bypass Takeads's real geo/deeplink/commission limits!
  const hasFullDirectory = globalDirectory.isComplete && globalDirectory.byDomain.size > 0;
  if (probeCache) {
    for (const [dom, entry] of probeCache.byDomain.entries()) {
      if (isBrokenTakeadsDomain(dom)) continue;
      if (globalDirectory.excludedNonCommissionDomains.has(dom)) continue;
      if (getCachedResolveMonetization(dom) === false) continue;

      const c = entry.candidate;
      if (!c.regions.includes(region) && !c.regions.includes("GLOBAL")) {
        continue;
      }

      const probeDummyMerchant: TakeadsMerchant = {
        id: dom,
        name: c.name,
        domain: dom,
        domains: [dom],
        countryCodes: [],
        categories: c.categories,
        description: "",
        trackingLink: entry.trackingLink,
        isDeeplinkEnabled: true,
        hasVerifiedCommission: true,
        maxCommissionValue: 0,
        commissionCountries: [],
        source: "resolve-probe",
      };
      if (isForeignCountrySpecificMerchant(probeDummyMerchant, cc)) {
        continue;
      }

      const apiRecord = globalDirectory.byDomain.get(dom);
      if (hasFullDirectory && !apiRecord) {
        // When the full Takeads /v2/merchant directory is synced, require an active positive-commission record there
        continue;
      }
      if (apiRecord) {
        if (apiRecord.isDeeplinkEnabled === false) continue;
        if (!apiRecord.hasVerifiedCommission) continue;
        if (apiRecord.commissionCountries.length > 0 && !apiRecord.commissionCountries.includes(cc)) {
          continue;
        }
        // ALWAYS enforce Takeads countryCodes when specified (do NOT bypass via hardcoded GLOBAL tag!)
        if (apiRecord.countryCodes.length > 0 && !apiRecord.countryCodes.includes(cc)) {
          continue;
        }
      }

      const existing = merged.get(dom);
      if (existing) {
        merged.set(dom, {
          ...existing,
          // Keep our curated granular vertical tags authoritative so coarse external labels don't cause mismatches
          categories: c.categories,
          trackingLink: existing.trackingLink || entry.trackingLink,
          hasVerifiedCommission: true,
        });
      } else {
        merged.set(dom, {
          id: apiRecord?.id || dom,
          name: c.name,
          domain: dom,
          domains: apiRecord?.domains?.length ? apiRecord.domains : [dom],
          countryCodes: apiRecord?.countryCodes?.length ? apiRecord.countryCodes : (c.regions.includes(region) ? [cc] : []),
          categories: c.categories,
          description: c.categories.join(", "),
          trackingLink: apiRecord?.trackingLink || entry.trackingLink,
          isDeeplinkEnabled: apiRecord ? apiRecord.isDeeplinkEnabled : true,
          hasVerifiedCommission: true,
          maxCommissionValue: apiRecord?.maxCommissionValue || 0,
          commissionCountries: apiRecord?.commissionCountries || [],
          source: "resolve-probe",
        });
      }
    }
  }

  // 3. Add explicitly unrestricted/global commission-eligible merchants from /v2/merchant
  for (const m of globalDirectory.globalMerchants) {
    if (isBrokenTakeadsDomain(m.domain) || isForeignCountrySpecificMerchant(m, cc)) continue;
    if (!isMerchantCommissionEligibleForCountry(m)) continue;
    if (!m.hasVerifiedCommission && getCachedResolveMonetization(m.domain) !== true) continue;
    if (!merged.has(m.domain)) {
      merged.set(m.domain, m);
    }
  }

  const merchants = Array.from(merged.values());
  return {
    merchants,
    byDomain: indexMerchantsByDomain(merchants),
  };
}



function extractSearchTokens(text: string): string[] {
  const stopWords = new Set([
    "the", "and", "for", "with", "from", "buy", "best", "cheap", "price", "online", "store", "shop",
    "black", "white", "red", "blue", "green", "gold", "silver", "pink", "brown", "gray", "grey", "new", "original",
    "من", "في", "على", "عن", "مع", "أفضل", "افضل", "ارخص", "أرخص", "سعر", "بديل", "بدائل", "شراء", "متجر",
    "اسود", "أسود", "سوداء", "ابيض", "أبيض", "بيضاء", "احمر", "أحمر", "ازرق", "أزرق", "ذهبي", "فضي", "رجالي", "نسائي", "اصلي", "أصلي",
  ]);
  const clean = (text || "")
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .trim();
  const parts = clean.split(/\s+/).filter((w) => w.length >= 2 && !stopWords.has(w));
  return Array.from(new Set(parts)).slice(0, 16);
}

// -------------------------------------------------------------------------
// Granular Universal Product Vertical Classification & Hard Filtering
// -------------------------------------------------------------------------

interface ProductVerticalRule {
  id: string;
  label: string;
  match: RegExp;
  storeTags: string[];
}

export const PRODUCT_VERTICALS: ProductVerticalRule[] = [
  {
    id: "smartwatches",
    label: "Smartwatches & Wearables",
    match: /(?:^|[^\p{L}\p{N}])(?:ساعة\s*ذكية|ساعات\s*ذكية|ساعه\s*ذكيه|ابل\s*واتش|آبل\s*واتش|جالكسي\s*واتش|سمارت\s*واتش|ساعة\s*سامسونج|ساعة\s*هواوي|ساعة\s*رياضية\s*ذكية|سوار\s*ذكي|سوار\s*رياضي|smartwatch|smart\s*watch|apple\s*watch|galaxy\s*watch|garmin|fitbit|amazfit|huawei\s*watch|whoop|wearable|fitness\s*tracker)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["smartwatches", "wearables"],
  },
  {
    id: "watches",
    label: "Watches & Timepieces",
    match: /(?:^|[^\p{L}\p{N}])(?:ساعة|ساعات|ساعه|ساعتي|wristwatch|wrist\s*watch|timepiece|chronograph|watches|watch|rolex|casio|seiko|tissot|omega|fossil|citizen|g-shock|swatch|hublot|tag\s*heuer|orient|longines|movado|hamilton|bulova|invicta)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["watches", "timepieces"],
  },
  {
    id: "perfumes",
    label: "Perfumes & Fragrances",
    match: /(?:^|[^\p{L}\p{N}])(?:عطر|عطور|عطور(?:ات)?|برفان|بارفان|عود|دهن\s*عود|بخور|مبخرة|مبخر|مسك|معطر\s*جسم|perfume|perfumes|fragrance|fragrances|cologne|eau\s*de\s*parfum|eau\s*de\s*toilette|oud|scent|parfum)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["perfume", "fragrance"],
  },
  {
    id: "personal_care_appliances",
    label: "Personal Care Appliances & Grooming",
    match: /(?:^|[^\p{L}\p{N}])(?:ماكينة\s*حلاقة|مكينة\s*حلاقة|ماكينة\s*(?:ذقن|شعر|قص\s*شعر|تحديد|حلاقه)|مكينة\s*(?:ذقن|شعر|قص\s*شعر|تحديد)|فيليبس\s*ون\s*بليد|جهاز\s*إزالة\s*الشعر|ليزر\s*منزلي(?:\s*لإزالة\s*الشعر)?|فرشاة\s*أسنان\s*كهربائية|خيط\s*مائي(?:\s*لتنظيف\s*الأسنان)?|أورال\s*بي|اورال\s*بي|electric\s*shaver|beard\s*trimmer|hair\s*clipper|epilator|ipl\s*hair\s*removal|electric\s*toothbrush|water\s*flosser|oral-b|philips\s*oneblade|braun\s*series)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["personal_care_appliances"],
  },
  {
    id: "hair_styling_tools",
    label: "Hair Styling & Drying Tools",
    match: /(?:^|[^\p{L}\p{N}])(?:استشوار|سشوار|مصفف\s*شعر|فير\s*شعر|مكواة\s*(?:شعر|فرد\s*الشعر)|سيراميك\s*شعر|ستريتنر|ويفي\s*شعر|دايسون\s*ايرراب|ايرراب|hair\s*dryer|blow\s*dryer|hair\s*straightener|flat\s*iron|curling\s*iron|hair\s*styler|airwrap|supersonic)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["haircare_tools"],
  },
  {
    id: "beauty_skincare",
    label: "Beauty, Skincare & Makeup",
    match: /(?:^|[^\p{L}\p{N}])(?:مكياج|أدوات\s*تجميل|ادوات\s*تجميل|تجميل|بشرة|للبشرة|سيروم|كريم(?:\s*مرطب|\s*للوجه|\s*بشرة)?|واقي\s*شمس|شامبو|بلسم|عناية\s*بالشعر|مرطب(?:\s*للوجه|\s*بشرة|\s*شفاه)?|ماسك(?:\s*للوجه|\s*شعر)?|أحمر\s*شفاه|احمر\s*شفاه|روج|ماسكارا|مسكرة|فاونديشن|كونسيلر|غسول|تونر|لوشن|مناكير|كحل|makeup|skincare|cosmetic|cosmetics|serum|moisturizer|sunscreen|shampoo|conditioner|haircare|lipstick|mascara|foundation|cleanser|toner|retinol|beauty)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["beauty", "skincare", "makeup", "haircare", "cosmetics"],
  },
  {
    id: "medical_health_devices",
    label: "Medical & Home Health Devices",
    match: /(?:^|[^\p{L}\p{N}])(?:جهاز\s*قياس\s*(?:الضغط|ضغط\s*الدم|السكر|الحرارة|الأكسجين|الاكسجين)|جهاز\s*ضغط|جهاز\s*سكر|ميزان\s*حرارة|ترمومتر|جهاز\s*بخار\s*(?:للتنفس|للأطفال|ربو)|كمامة|كمامات|إسعافات\s*أولية|blood\s*pressure\s*monitor|glucometer|glucose\s*meter|thermometer|oximeter|nebulizer|first\s*aid|medical\s*device)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["medical_devices", "pharmacy"],
  },
  {
    id: "health_supplements",
    label: "Health, Vitamins & Supplements",
    match: /(?:^|[^\p{L}\p{N}])(?:فيتامين|فيتامينات|مكمل|مكملات|بروتين|واي\s*بروتين|كرياتين|أوميغا|اوميغا|كولاجين|ماغنيسيوم|مغنيسيوم|زنك|أعشاب|اعشاب|عضوي|vitamin|vitamins|supplement|supplements|protein|whey|creatine|omega|collagen|magnesium|zinc|probiotic|herbal|nutrition|wellness|pharmacy)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["health", "vitamins", "supplements", "nutrition", "pharmacy"],
  },
  {
    id: "phones_tablets",
    label: "Smartphones & Tablets",
    match: /(?:^|[^\p{L}\p{N}])(?:جوال|جوالات|هاتف|هواتف|موبايل|ايفون|آيفون|آيباد|ايباد|تابلت|جالكسي|شاومي|هواوي|أونر|اونر|بكسل|smartphone|smartphones|iphone|ipad|tablet|tablets|galaxy\s*[szaf]\d*|pixel|xiaomi|redmi|oneplus|phone|mobile)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["phones", "tablets", "smartphones"],
  },
  {
    id: "laptops_computers",
    label: "Laptops, Computers & Peripherals",
    match: /(?:^|[^\p{L}\p{N}])(?:لابتوب|لابتوبات|لاب\s*توب|كمبيوتر|حاسوب|ماك\s*بوك|ماكبوك|شاشة\s*(?:كمبيوتر|قيمنق|جيمنج)|كيبورد|لوحة\s*مفاتيح(?:\s*قيمنق)?|ماوس|فأرة|كرت\s*شاشة|معالج|رام|هارد\s*ديسك|هارده|هارد\s*خارجي|هاردسك|هارد\s*ssd|قرص\s*صلب|طابعة|راوتر|laptop|laptops|macbook|computer|computers|desktop|pc\s*part|monitor|monitors|keyboard|mouse|gpu|cpu|ssd|hard\s*drive|external\s*hard|printer|router|notebook|thinkpad)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["laptops", "computers", "pc parts", "monitors", "printers"],
  },
  {
    id: "audio_headphones",
    label: "Headphones, Earbuds & Audio",
    match: /(?:^|[^\p{L}\p{N}])(?:سماعة|سماعات|سماعه|ايربودز|إيربودز|هيدفون|سبيكر|مكبر\s*صوت|ساوند\s*بار|ميكروفون|مايك|headphone|headphones|earbud|earbuds|earphone|earphones|airpods|speaker|speakers|soundbar|microphone|audio|headset|buds)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["audio", "headphones", "earbuds", "speakers"],
  },
  {
    id: "chargers_accessories",
    label: "Chargers, Power Banks & Cables",
    match: /(?:^|[^\p{L}\p{N}])(?:شاحن|شواحن|باور\s*بانك|باوربانك|بطارية\s*متنقلة|كابل|كيبل|سلك\s*شاحن|كفر\s*جوال|جراب|حامي\s*شاشة|توصيلة|فيش|محول|حامل\s*جوال|charger|chargers|powerbank|power\s*bank|cable|cables|adapter|phone\s*case|screen\s*protector|usb-c|magsafe|dock|car\s*mount)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["chargers", "powerbank", "cables", "phone accessories"],
  },
  {
    id: "gaming",
    label: "Gaming Consoles & Gear",
    match: /(?:^|[^\p{L}\p{N}])(?:بلايستيشن|بلاي\s*ستيشن|اكس\s*بوكس|إكس\s*بوكس|نينتندو|سويتش|يد\s*تحكم|يد\s*سوني|قيمنق|جيمنج|ألعاب\s*فيديو|كرسي\s*قيمنق|نظارة\s*واقع\s*افتراضي|playstation|ps5|xbox|nintendo|switch|gaming|controller|joystick|console|steam\s*deck|vr\s*headset|meta\s*quest)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["gaming", "consoles"],
  },
  {
    id: "cameras_drones",
    label: "Cameras, Photography & Drones",
    match: /(?:^|[^\p{L}\p{N}])(?:كاميرا|كاميرات|عدسة\s*(?:كاميرا|تصوير|كانون|نيكون|سوني|فوجي|سيجما|تامرون|وايد|زوم|\d+mm)|عدسات\s*(?:كاميرا|تصوير)|درون|طائرة\s*بدون\s*طيار|ترايبود|حامل\s*كاميرا|جو\s*برو|غو\s*برو|داش\s*كام|camera|cameras|dslr|mirrorless|camera\s*lens|dslr\s*lens|telephoto\s*lens|wide\s*angle\s*lens|prime\s*lens|macro\s*lens|drone|drones|tripod|gopro|gimbal|photography|webcam|dash\s*cam|dashcam)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["cameras", "drones", "rc", "photography"],
  },
  {
    id: "tv_home_electronics",
    label: "TVs & Projectors",
    match: /(?:^|[^\p{L}\p{N}])(?:تلفزيون|تلفزيونات|تلفاز|شاشة\s*تلفزيون|بروجكتر|بروجيكتور|tv|television|oled|qled|projector|smart\s*tv|home\s*theater)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["tv", "televisions", "projectors"],
  },
  {
    id: "shoes_sneakers",
    label: "Shoes & Sneakers",
    match: /(?:^|[^\p{L}\p{N}])(?:حذاء|أحذية|احذية|جزمة|جزمه|جزم|كندرة|كنادر|شوز|سنيكرز|سنيكر|كوتشي|صندل|شبشب|شحاطة|نعال|بسطار|بوت|كعب|shoe|shoes|sneaker|sneakers|boot|boots|sandal|sandals|heel|heels|loafer|footwear|slipper|slippers|jordan|yeezy|air\s*max|ultraboost)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["shoes", "sneakers", "footwear"],
  },
  {
    id: "bags_luggage",
    label: "Bags, Handbags & Luggage",
    match: /(?:^|[^\p{L}\p{N}])(?:شنطة|شنطه|شنط|حقيبة|حقائب|باك\s*باك|محفظة|بوك|شنطة\s*سفر|حقيبة\s*ظهر|حقيبة\s*لابتوب|bag|bags|handbag|handbags|backpack|backpacks|luggage|suitcase|tote|wallet|purse|crossbody|clutch|duffel)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["bags", "luggage", "handbags", "backpacks"],
  },
  {
    id: "clothing_apparel",
    label: "Clothing & Apparel",
    match: /(?:^|[^\p{L}\p{N}])(?:فستان|فساتين|ملابس|تيشيرت|تي\s*شيرت|قميص|بلوزة|جاكيت|معطف|بنطلون|جينز|شورت|عباية|عبايات|طرحة|ثوب|شماغ|غترة|بشت|بدلة|هودي|سويتر|بلوفر|كنزة|تنورة|بيجامة|dress|dresses|shirt|shirts|t-shirt|jacket|jackets|coat|coats|jeans|pants|trousers|shorts|hoodie|hoodies|sweater|suit|suits|abaya|skirt|skirts|pajama|clothing|apparel|outfit|blouse|leggings)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["clothing", "apparel"],
  },
  {
    id: "jewelry_accessories",
    label: "Jewelry & Fine Accessories",
    match: /(?:^|[^\p{L}\p{N}])(?:خاتم|خواتم|سلسال|عقد|سوار|اسوارة|إسوارة|حلق|أقراط|مجوهرات|ذهب|فضة|ألماس|الماس|بروش|jewelry|jewellery|necklace|bracelet|ring|rings|earring|earrings|pendant|diamond|charm|swarovski|pandora)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["jewelry", "jewellery"],
  },
  {
    id: "eyewear",
    label: "Sunglasses & Eyewear",
    match: /(?:^|[^\p{L}\p{N}])(?:نظارة|نظارات|نظاره|شمسية|sunglass|sunglasses|eyewear|glasses|ray-ban|oakley)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["eyewear", "sunglasses"],
  },
  {
    id: "vacuums_cleaning",
    label: "Vacuums, Carpet & Upholstery Cleaners",
    match: /(?:^|[^\p{L}\p{N}])(?:مكنسة|مكانس|مكنسه|تنظيف\s*(?:ال)?مفروشات|تنظيف\s*(?:ال)?كنب|تنظيف\s*(?:ال)?سجاد|تنظيف\s*(?:ال)?موكيت|تنظيف\s*(?:ال)?مراتب|غسيل\s*(?:ال)?كنب|غسيل\s*(?:ال)?سجاد|غسيل\s*(?:ال)?مفروشات|غسالة\s*(?:سجاد|مفروشات|كنب)|منظف\s*(?:مفروشات|سجاد|كنب|أقمشة|اقمشة)|جهاز\s*تنظيف|تنظيف\s*بالبخار|ممسحة\s*بخار|مكنسة\s*روبوت|بيسيل|بسل|هوفر|كارشر|روبوروك|دريمي|تينيكو|bissell|spotclean|spot\s*clean|upholstery\s*cleaner|carpet\s*cleaner|carpet\s*washer|steam\s*cleaner|steam\s*mop|vacuum|vacuums|roborock|dreame|tineco|hoover|karcher|shark|dyson\s*v\d+|wet\s*dry\s*vacuum|extractor)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["vacuums", "cleaning_appliances"],
  },
  {
    id: "major_appliances",
    label: "Major Home Appliances",
    match: /(?:^|[^\p{L}\p{N}])(?:ثلاجة|ثلاجات|فريزر|غسالة(?:\s*ملابس|\s*صحون|\s*أطباق|\s*اطباق)?|نشافة|مجفف\s*ملابس|غسالة\s*أطباق|غسالة\s*صحون|غسالة\s*مواعين|جلاية|مكيف|مكيفات|تكييف|سبليت|بوتاجاز|بوتجاز|موقد|سطح\s*طبخ|فرن(?:\s*كهربائي|\s*غاز|\s*بلت|\s*مدمج)?|شفاط\s*مطبخ|سخان\s*ماء|أجهزة\s*منزلية\s*كبيرة|refrigerator|refrigerators|fridge|freezer|washing\s*machine|washer|clothes\s*dryer|dishwasher|air\s*conditioner|split\s*ac|stove|cooktop|range\s*hood|water\s*heater|builtin\s*oven|major\s*appliance)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["major_appliances"],
  },
  {
    id: "small_kitchen_appliances",
    label: "Small Kitchen Appliances",
    match: /(?:^|[^\p{L}\p{N}])(?:ماكينة\s*قهوة|آلة\s*قهوة|الة\s*قهوة|صانعة\s*(?:قهوة|القهوة|ثلاجة|ثلج|وافل|ساندوتش)|اسبريسو|ديلونجي|نسبريسو|بريفيل|قلاية\s*هوائية|مقلاة\s*هوائية|قلاية|إير\s*فراير|اير\s*فراير|خلاط|عصارة|عجانة|خفاقة|محضرة\s*طعام|ميكروويف|ميكرويف|توستر|محمصة(?:\s*خبز)?|مطحنة\s*(?:قهوة|بن|بهارات)|غلاية(?:\s*ماء|\s*كهربائية)?|شواية\s*كهربائية|طباخ\s*أرز|قدر\s*ضغط\s*كهربائي|برادة\s*ماء|كولر\s*ماء|coffee\s*(?:maker|machine|grinder)|espresso(?:\s*(?:machine|maker))?|nespresso|delonghi|breville|air\s*fryer|blender|juicer|stand\s*mixer|food\s*processor|microwave|toaster|waffle\s*maker|electric\s*kettle|rice\s*cooker|water\s*dispenser)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["small_kitchen_appliances"],
  },
  {
    id: "cookware_tableware",
    label: "Cookware, Kitchen Tools & Tableware",
    match: /(?:^|[^\p{L}\p{N}])(?:أدوات\s*مطبخ|ادوات\s*مطبخ|أواني|اواني|قدور|قدر(?:\s*ضغط|\s*طبخ|\s*ستانلس|\s*تيفال|\s*جرانيت)?|طنجرة|مقلاة|طاوة|صينية\s*فرن|ترامس|ترمس|دلة(?:\s*قهوة)?|إبريق|ابريق|طقم\s*(?:سفرة|صحون|أكواب|اكواب|فناجين|أطباق|اطباق|ملاعق|سكاكين)|سكاكين\s*مطبخ|أكواب\s*قهوة|كوب(?:\s*حراري|\s*حافظ|\s*قهوة)?|مج\s*حراري|زمزمية|كاسات|cookware|kitchenware|tableware|dinnerware|pots?\s*and\s*pans?|frying\s*pan|skillet|saucepan|pressure\s*cooker|cutlery|kitchen\s*knives|thermos|tumbler|stanley\s*cup|coffee\s*mug|drinking\s*glasses|wine\s*glasses|bakeware)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["cookware", "tableware"],
  },
  {
    id: "air_climate",
    label: "Air Purifiers, Fans & Heaters",
    match: /(?:^|[^\p{L}\p{N}])(?:منقي\s*هواء|مرطب\s*هواء|مزيل\s*رطوبة|مروحة|دفاية|سخان\s*غرفة|air\s*purifier|humidifier|dehumidifier|tower\s*fan|space\s*heater|air\s*cooler)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["air_treatment"],
  },
  {
    id: "heavy_furniture",
    label: "Furniture & Mattresses",
    match: /(?:^|[^\p{L}\p{N}])(?:أثاث|اثاث|كنب|كنبة|طقم\s*جلوس|أريكة|اريكة|سرير(?:\s*نوم)?|مرتبة(?:\s*سرير)?|دولاب|خزانة(?:\s*ملابس)?|كومودينة|تسريحة|مكتبة\s*تلفزيون|طاولة(?:\s*طعام|\s*قهوة|\s*جانبية|\s*وسط|\s*مكتب|\s*كمبيوتر)?|مكتب(?:\s*عمل|\s*دراسة|\s*كمبيوتر)?|كرسي(?:\s*مكتب|\s*طعام|\s*استرخاء)?|furniture|sofa|couch|sectional|bed\s*frame|mattress|wardrobe|dresser|nightstand|dining\s*table|coffee\s*table|office\s*desk|desk|office\s*chair|bookshelf|tv\s*stand|cabinet)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["furniture"],
  },
  {
    id: "home_decor_textiles",
    label: "Bedding, Rugs, Lighting & Home Decor",
    match: /(?:^|[^\p{L}\p{N}])(?:مفرش|مفارش|لحاف|بطانية|مخدة|وسادة|شرشف|شراشف|مناشف|منشفة|سجادة|سجاد|زولية|موكيت|ستارة|ستائر|إضاءة|اضاءة|مصباح|أباجورة|اباجورة|ثريا|لمبة|ديكور|تحفة|تحف|شمعة|شموع|فازة|مزهرية|برواز|لوحة\s*جدارية|ساعة\s*حائط|ساعة\s*مكتب|منبه|معطر\s*(?:جو|غرف|مفروشات)|bedding|duvet|comforter|blanket|pillow|bed\s*sheet|towel|rug|rugs|carpet|curtain|curtains|lighting|lamp|lamps|chandelier|decor|candle|candles|vase|wall\s*art|wall\s*clock|alarm\s*clock|room\s*spray|room\s*fragrance)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["bedding", "decor", "lighting", "rugs"],
  },
  {
    id: "pet_supplies",
    label: "Pet Food & Supplies",
    match: /(?:^|[^\p{L}\p{N}])(?:قطط|كلاب|حيوانات\s*أليفة|طعام\s*(?:قطط|كلاب)|دراي\s*فود|رمل\s*قطط|ليتر\s*بوكس|صندوق\s*رمل|بيت\s*قطط|خداشة|طوق\s*(?:قط|كلب)|حوض\s*سمك|pet\s*(?:food|supplies|bed|carrier)|cat\s*(?:food|litter|tree|toy)|dog\s*(?:food|leash|collar|bed|toy)|litter\s*box|aquarium)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["pet_supplies"],
  },
  {
    id: "food_beverages",
    label: "Coffee Beans, Tea & Groceries",
    match: /(?:^|[^\p{L}\p{N}])(?:قهوة\s*مختصة|حبوب\s*قهوة|بن(?:\s*قهوة|\s*مختص|\s*محمص)?|كبسولات\s*(?:قهوة|نسبريسو|دولتشي)|شاي(?:\s*أخضر|\s*أسود|\s*ماتشا)?|ماتشا|عسل|خل(?:\s*تفاح)?|تمور|شوكولاتة|بسكويت|سناك|زيت\s*زيتون|مكسرات|بهارات|مواد\s*غذائية|بقالة|سوبرماركت|coffee\s*beans|ground\s*coffee|coffee\s*(?:pods|capsules)|nespresso\s*pods|matcha|green\s*tea|honey|chocolate|olive\s*oil|apple\s*cider|vinegar|snacks|grocery|groceries)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["grocery", "nutrition"],
  },
  {
    id: "sports_outdoor",
    label: "Sports, Fitness & Outdoor",
    match: /(?:^|[^\p{L}\p{N}])(?:رياضة|رياضي|رياضية|جيم|لياقة|دمبل|أوزان|جهاز\s*مشي|دراجة|دراجه|سيكل|سكوتر|تخييم|خيمة|رحلات|سباحة|كرة\s*قدم|مضرب(?:\s*تنس|\s*بادل)?|تنس|بادل|يوغا|يوجا|جري|sport|sports|fitness|gym|dumbbell|dumbbells|weights|bike|bicycle|ebike|scooter|camping|tent|outdoor|hiking|swim|swimming|football|soccer|padel|tennis|yoga|treadmill|running)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["sports", "fitness", "outdoor", "camping", "cycling", "ebikes", "running", "sportswear"],
  },
  {
    id: "toys_baby",
    label: "Toys & Baby Products",
    match: /(?:^|[^\p{L}\p{N}])(?:ألعاب\s*أطفال|العاب\s*اطفال|مكعبات\s*ليغو|مكعبات\s*ليجو|لعبة|دمية|ليغو|ليجو|أطفال|اطفال|رضيع|مواليد|عربة\s*أطفال|عربية\s*طفل|كرسي\s*سيارة|حفاضات|رضاعة|toy|toys|lego|doll|puzzle|baby|infant|stroller|car\s*seat|diaper|diapers|kids|nursery|crib)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["toys", "baby", "kids"],
  },
  {
    id: "tools_hardware_auto",
    label: "Tools, Hardware, Garden & Auto",
    match: /(?:^|[^\p{L}\p{N}])(?:أدوات\s*(?:كهربائية|صيانة|نجارة|سباكة|حديقة|السيارة|بناء|يدوية)|ادوات\s*(?:كهربائية|صيانة|نجارة|سباكة|حديقة|السيارة|بناء|يدوية)|عدة\s*(?:صيانة|تصليح|يدوية)|دريل|مثقاب|مفك|مفكات|منشار|لحام|حديقة|مضخة|منفاخ|طرمبة|سيارة|سيارات|إطارات|كفرات|ملمع\s*سيارة|غسيل\s*سيارة|اكسسوارات\s*سيارة|power\s*tool|hand\s*tool|drill|hardware|wrench|screwdriver|saw|garden|home\s*improvement|auto\s*parts|automotive|tire|tires|car\s+accessories)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["tools", "hardware", "home improvement", "garden", "auto", "automotive"],
  },
  {
    id: "books_office",
    label: "Books & Office Supplies",
    match: /(?:^|[^\p{L}\p{N}])(?:كتاب|كتب|رواية|قرطاسية|دفتر(?:\s*ملاحظات)?|أقلام|اقلام|قلم(?:\s*حبر|\s*رصاص)?|مكتبة|أدوات\s*مكتبية|ادوات\s*مكتبية|book|books|novel|stationery|notebook|fountain\s*pen|office\s*supplies)(?=$|[^\p{L}\p{N}])/iu,
    storeTags: ["books", "stationery", "office"],
  },
];

export function detectProductVerticals(combinedQuery: string): ProductVerticalRule[] {
  let matched: ProductVerticalRule[] = [];
  for (const rule of PRODUCT_VERTICALS) {
    if (rule.match.test(combinedQuery)) {
      matched.push(rule);
    }
  }
  if (matched.length === 0) return matched;

  const hasId = (id: string) => matched.some((r) => r.id === id);

  // 1. Disambiguate smartwatches vs classic watches
  if (hasId("smartwatches") && hasId("watches")) {
    const mentionsClassicBrand = /rolex|casio|seiko|tissot|omega|fossil|citizen|g-shock|swatch|hublot|tag\s*heuer|orient|longines|كلاسيك|عقارب|ميكانيك|أوتوماتيك/i.test(combinedQuery);
    if (!mentionsClassicBrand) {
      matched = matched.filter((r) => r.id !== "watches");
    }
  }

  // 2. Wall/alarm/desk clocks belong to home decor, not wristwatches
  if (/ساعة\s*حائط|ساعة\s*مكتب|منبه|wall\s*clock|alarm\s*clock|desk\s*clock/i.test(combinedQuery)) {
    matched = matched.filter((r) => r.id !== "watches" && r.id !== "smartwatches");
  }

  // 3. Vacuums, carpet washers, steam mops & upholstery cleaners:
  //    NEVER pull in furniture, rugs, textiles, or auto/hardware just because the user mentioned upholstery/carpet/sofa/car!
  const isVacuumOrCleaning = hasId("vacuums_cleaning") || /مكنسة|تنظيف\s*(?:ال)?(?:مفروشات|كنب|سجاد|موكيت|مراتب)|غسيل\s*(?:ال)?(?:مفروشات|كنب|سجاد)|غسالة\s*(?:سجاد|مفروشات|كنب)|منظف\s*(?:مفروشات|سجاد|كنب)|carpet\s*cleaner|upholstery\s*cleaner|spotclean|steam\s*cleaner|vacuum/i.test(combinedQuery);
  if (isVacuumOrCleaning) {
    matched = matched.filter((r) => r.id !== "heavy_furniture" && r.id !== "home_decor_textiles");
    if (/سجاد|مفروشات|كنب|موكيت|carpet|upholstery|bissell|spotclean/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "major_appliances");
    }
    if (!/دريل|مثقاب|منفاخ|إطارات|كفرات|auto\s*parts/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "tools_hardware_auto");
    }
  }

  // 4. Room/fabric fresheners should NOT trigger personal luxury perfume retailers unless personal perfume is asked
  if (/معطر\s*(?:جو|غرف|مفروشات)|room\s*spray|room\s*fragrance|fabric\s*freshener/i.test(combinedQuery)) {
    if (!/عطر\s*(?:رجالي|نسائي|جسم)|برفان|parfum|cologne|eau\s*de/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "perfumes");
    }
  }

  // 5. Personal care appliances & hair styling tools: keep cosmetics/skincare stores out when searching shavers/trimmer/hair-dryer unless skincare/serum/shampoo is also requested
  if (hasId("personal_care_appliances") && hasId("beauty_skincare")) {
    if (!/كريم|سيروم|غسول|مكياج|شامبو|makeup|skincare|serum|cream/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "beauty_skincare");
    }
  }

  // 6. Coffee disambiguation: coffee table vs coffee beans/pods vs coffee mug/thermos vs coffee machine & air fryer vs frying pan
  if (/طاولة\s*قهوة|coffee\s*table/i.test(combinedQuery)) {
    matched = matched.filter((r) => r.id !== "small_kitchen_appliances" && r.id !== "food_beverages" && r.id !== "cookware_tableware");
  } else if (hasId("food_beverages") && /كبسولات|حبوب\s*قهوة|بن\s*قهوة|قهوة\s*مختصة|coffee\s*beans|coffee\s*pods|coffee\s*capsules|nespresso\s*pods/i.test(combinedQuery)) {
    if (!/ماكينة|آلة|الة|صانعة|مطحنة|machine|maker|grinder|espresso\s*machine/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "small_kitchen_appliances");
    }
  }
  if (hasId("small_kitchen_appliances") && hasId("cookware_tableware") && /قلاية\s*هوائية|مقلاة\s*هوائية|إير\s*فراير|اير\s*فراير|air\s*fryer/i.test(combinedQuery)) {
    if (!/قدور|طنجرة|أواني|اواني|pots?\s*and\s*pans?/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "cookware_tableware");
    }
  }

  // 7. Eyewear false positives: swimming goggles -> sports, VR glasses -> gaming, drinking glasses -> cookware_tableware
  if (hasId("eyewear")) {
    if (/سباحة|swim|goggles/i.test(combinedQuery) && !/شمسية|sunglass/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "eyewear");
    }
    if (/واقع\s*افتراضي|\bvr\b|meta\s*quest/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "eyewear");
    }
    if (/كاسات|أكواب|اكواب|drinking\s*glasses|wine\s*glasses/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "eyewear");
    }
  }

  // 8. Car chargers, car mounts, dash cams & baby car seats should not pull in generic furniture/hardware
  if (hasId("chargers_accessories") && /شاحن\s*سيارة|حامل\s*جوال|car\s*charger|car\s*mount/i.test(combinedQuery)) {
    matched = matched.filter((r) => r.id !== "tools_hardware_auto");
  }
  if (hasId("toys_baby") && /كرسي\s*سيارة|car\s*seat/i.test(combinedQuery)) {
    matched = matched.filter((r) => r.id !== "tools_hardware_auto" && r.id !== "heavy_furniture");
  }

  // 9. Prevent modifier adjectives ("رياضي/رياضية/running/sport") on shoes/watches/clothing/bags/audio from pulling in camping/bicycle stores
  const specificWearableOrApparel =
    hasId("shoes_sneakers") || hasId("watches") || hasId("smartwatches") ||
    hasId("clothing_apparel") || hasId("bags_luggage") || hasId("eyewear") || hasId("audio_headphones");
  if (specificWearableOrApparel && hasId("sports_outdoor")) {
    const explicitEquipment = /دراجة|دراجه|سيكل|سكوتر|تخييم|خيمة|دمبل|أوزان|جهاز\s*مشي|كرة|مضرب|تنس|بادل|يوغا|يوجا|سباحة|bike|bicycle|ebike|scooter|camping|tent|dumbbell|weights|treadmill|yoga|racket|ball|swim/i.test(combinedQuery);
    if (!explicitEquipment) {
      matched = matched.filter((r) => r.id !== "sports_outdoor");
    }
  }

  // 10. Prevent audience word ("أطفال/kids") on shoes/clothing/watches/bags/toys from pulling in unrelated toy/LEGO stores
  if (specificWearableOrApparel && hasId("toys_baby")) {
    const explicitToyOrBabyGear = /ألعاب|العاب|لعبة|دمية|ليغو|ليجو|عربة|عربية|حفاضات|رضاعة|سرير\s*طفل|toy|toys|lego|doll|puzzle|stroller|diaper|crib/i.test(combinedQuery);
    if (!explicitToyOrBabyGear) {
      matched = matched.filter((r) => r.id !== "toys_baby");
    }
  }

  // 11. Desk/office furniture ("كرسي مكتب" / "طاولة مكتب") belongs to heavy_furniture, not bookstores
  if (hasId("heavy_furniture") && hasId("books_office")) {
    const explicitBooks = /كتاب|كتب|رواية|قرطاسية|دفتر|أقلام|اقلام|book|novel|stationery|notebook/i.test(combinedQuery);
    if (!explicitBooks) {
      matched = matched.filter((r) => r.id !== "books_office");
    }
  }

  // 12. Gaming chair/desk: keep heavy_furniture ONLY if chair/desk/table explicitly asked; otherwise keep gaming pure
  if (hasId("gaming") && hasId("heavy_furniture")) {
    if (!/كرسي|طاولة|مكتب|chair|desk|table/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "heavy_furniture");
    }
  }

  // 13. Computer monitor vs TVs
  if (hasId("laptops_computers") && hasId("tv_home_electronics")) {
    if (!/تلفزيون|تلفاز|بروجكتر|بروجيكتور|\btv\b|television|projector/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "tv_home_electronics");
    }
  }

  // 14. Cat/dog food vs human grocery
  if (hasId("pet_supplies") && hasId("food_beverages")) {
    matched = matched.filter((r) => r.id !== "food_beverages");
  }

  // 15. Air humidifier ("مرطب هواء") vs facial skincare moisturizer
  if ((hasId("air_climate") || /مرطب\s*(?:هواء|جو|غرف)|air\s*humidifier|humidifier/i.test(combinedQuery)) && hasId("beauty_skincare")) {
    if (!/بشرة|للوجه|شفاه|كريم|سيروم|مكياج|شامبو|makeup|skincare|facial|lip\s*balm|face\s*cream/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "beauty_skincare");
    }
  }

  // 16. Ingestible vitamins & collagen supplements vs cosmetics/perfumes
  if (hasId("health_supplements") && hasId("beauty_skincare")) {
    if (
      /فيتامين|مكمل|كولاجين|أوميغا|اوميغا|زنك|ماغنيسيوم|مغنيسيوم|بروتين|كرياتين|vitamin|supplement|collagen|biotin|omega|zinc|magnesium|probiotic/i.test(combinedQuery) &&
      !/مكياج|أحمر\s*شفاه|احمر\s*شفاه|ماسكارا|فاونديشن|كونسيلر|غسول|شامبو|بلسم|مناكير|كحل|عطر|سيروم|كريم|واقي\s*شمس|makeup|lipstick|mascara|foundation|concealer|cleanser|shampoo|conditioner|serum|sunscreen|moisturizer/i.test(combinedQuery)
    ) {
      matched = matched.filter((r) => r.id !== "beauty_skincare");
    }
  }

  // 17. Paper stationery "notebook" vs laptop computer, and laptop bag/backpack vs laptop hardware
  if (hasId("books_office") && hasId("laptops_computers") && /notebook/i.test(combinedQuery)) {
    if (!/laptop|computer|\bpc\b|ram|ssd|intel|ryzen|amd|nvidia|rtx|core\s*i\d|windows|macbook|thinkpad|ideapad|chromebook|لابتوب|كمبيوتر/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "laptops_computers");
    }
  }
  if (hasId("bags_luggage") && hasId("laptops_computers") && /شنطة|شنطه|حقيبة|حقائب|باك\s*باك|bag|backpack|sleeve|briefcase|case/i.test(combinedQuery)) {
    if (!/معالج|رام|كرت\s*شاشة|هارد|processor|ram|ssd|rtx|inch\s*laptop|macbook\s*pro|macbook\s*air|thinkpad|ideapad|gaming\s*laptop/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "laptops_computers");
    }
  }

  // 18. TV stands / media consoles belong to heavy_furniture, not televisions
  if (hasId("heavy_furniture") && hasId("tv_home_electronics") && /tv\s*stand|tv\s*console|tv\s*cabinet|media\s*console|entertainment\s*center|مكتبة\s*تلفزيون|طاولة\s*تلفزيون|حامل\s*تلفزيون/i.test(combinedQuery)) {
    if (!/\d+\s*(?:inch|بوصة)|oled|qled|4k\s*tv|smart\s*tv|تلفزيون\s*ذكي|شاشة\s*تلفزيون/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "tv_home_electronics");
    }
  }

  // 19. Washing machines, clothes dryers & wardrobes ("ملابس") belong to appliances/furniture, not apparel stores
  if ((hasId("major_appliances") || hasId("heavy_furniture")) && hasId("clothing_apparel")) {
    if (
      /غسالة\s*(?:ال)?ملابس|مجفف\s*(?:ال)?ملابس|نشافة(?:\s*(?:ال)?ملابس)?|كواية\s*(?:ال)?ملابس|مكواة\s*(?:ال)?ملابس|خزانة\s*(?:ال)?ملابس|دولاب\s*(?:ال)?ملابس|washing\s*machine|clothes\s*dryer|wardrobe|closet|clothes\s*rack/i.test(combinedQuery) &&
      !/فستان|تيشيرت|تي\s*شيرت|قميص|بلوزة|جاكيت|معطف|بنطلون|جينز|شورت|عباية|ثوب|هودي|تنورة|بيجامة|dress|shirt|jacket|coat|jeans|pants|hoodie|abaya|skirt|pajama/i.test(combinedQuery)
    ) {
      matched = matched.filter((r) => r.id !== "clothing_apparel");
    }
  }

  // 20. Reading magnifying glass ("عدسة مكبرة للقراءة مع إضاءة") vs camera lenses & home chandeliers
  if (/عدسة\s*(?:مكبرة|لاصقة|طبية|نظارة)|magnifying\s*glass|magnifier|contact\s*lens/i.test(combinedQuery) && !/كاميرا|تصوير|camera|dslr|mirrorless/i.test(combinedQuery)) {
    matched = matched.filter((r) => r.id !== "cameras_drones");
    if (/عدسة\s*مكبرة|magnifying\s*glass|magnifier/i.test(combinedQuery) && !/أباجورة|اباجورة|ثريا|سجادة|ستارة|مفرش|لحاف|ديكور|chandelier|curtain|rug|bedding/i.test(combinedQuery)) {
      matched = matched.filter((r) => r.id !== "home_decor_textiles");
    }
  }

  return matched;
}

const SINGLE_BRAND_DIRECT_STORE_REGEXES: Record<string, RegExp> = {
  "apple.com": /(?:^|[^\p{L}\p{N}])(?:apple|iphone|ipad|macbook|airpods|imac|ابل|آبل|ايفون|آيفون|ايباد|آيباد|ماك\s*بوك|ماكبوك|ايربودز|إيربودز)(?=$|[^\p{L}\p{N}])/iu,
  "samsung.com": /(?:^|[^\p{L}\p{N}])(?:samsung|galaxy|سامسونج|سامسونغ|جالكسي|جالاكسي)(?=$|[^\p{L}\p{N}])/iu,
  "sony.com": /(?:^|[^\p{L}\p{N}])(?:sony|playstation|ps5|bravia|سوني|بلايستيشن|بلاي\s*ستيشن)(?=$|[^\p{L}\p{N}])/iu,
  "mi.com": /(?:^|[^\p{L}\p{N}])(?:xiaomi|redmi|poco|roborock|شاومي|ريدمي|بوكو)(?=$|[^\p{L}\p{N}])/iu,
  "dyson.com": /(?:^|[^\p{L}\p{N}])(?:dyson|airwrap|دايسون|ديسون|ايرراب)(?=$|[^\p{L}\p{N}])/iu,
  "anker.com": /(?:^|[^\p{L}\p{N}])(?:anker|soundcore|eufy|أنكر|انكر|ساوندكور|يوفي)(?=$|[^\p{L}\p{N}])/iu,
  "ugreen.com": /(?:^|[^\p{L}\p{N}])(?:ugreen|يوجرين)(?=$|[^\p{L}\p{N}])/iu,
  "bose.com": /(?:^|[^\p{L}\p{N}])(?:bose|بوز)(?=$|[^\p{L}\p{N}])/iu,
  "jbl.com": /(?:^|[^\p{L}\p{N}])(?:jbl)(?=$|[^\p{L}\p{N}])/iu,
  "sennheiser-hearing.com": /(?:^|[^\p{L}\p{N}])(?:sennheiser|سنهايزر)(?=$|[^\p{L}\p{N}])/iu,
  "marshall.com": /(?:^|[^\p{L}\p{N}])(?:marshall|مارشال)(?=$|[^\p{L}\p{N}])/iu,
  "dell.com": /(?:^|[^\p{L}\p{N}])(?:dell|alienware|ديل)(?=$|[^\p{L}\p{N}])/iu,
  "hp.com": /(?:^|[^\p{L}\p{N}])(?:hp|omen|pavilion|اتش\s*بي|إتش\s*بي)(?=$|[^\p{L}\p{N}])/iu,
  "lenovo.com": /(?:^|[^\p{L}\p{N}])(?:lenovo|thinkpad|ideapad|legion|لينوفو)(?=$|[^\p{L}\p{N}])/iu,
  "asus.com": /(?:^|[^\p{L}\p{N}])(?:asus|zenbook|rog|اسوس|أسوس)(?=$|[^\p{L}\p{N}])/iu,
  "acer.com": /(?:^|[^\p{L}\p{N}])(?:acer|predator|nitro|ايسر|أيسر)(?=$|[^\p{L}\p{N}])/iu,
  "logitech.com": /(?:^|[^\p{L}\p{N}])(?:logitech|لوجيتيك)(?=$|[^\p{L}\p{N}])/iu,
  "razer.com": /(?:^|[^\p{L}\p{N}])(?:razer|ريزر)(?=$|[^\p{L}\p{N}])/iu,
  "corsair.com": /(?:^|[^\p{L}\p{N}])(?:corsair|كورسير)(?=$|[^\p{L}\p{N}])/iu,
  "steelseries.com": /(?:^|[^\p{L}\p{N}])(?:steelseries|ستيل\s*سيريز)(?=$|[^\p{L}\p{N}])/iu,
  "garmin.com": /(?:^|[^\p{L}\p{N}])(?:garmin|جارمين)(?=$|[^\p{L}\p{N}])/iu,
  "dji.com": /(?:^|[^\p{L}\p{N}])(?:dji)(?=$|[^\p{L}\p{N}])/iu,
  "gopro.com": /(?:^|[^\p{L}\p{N}])(?:gopro|جوبرو|غوبرو|جو\s*برو|غو\s*برو)(?=$|[^\p{L}\p{N}])/iu,
  "nike.com": /(?:^|[^\p{L}\p{N}])(?:nike|jordan|نايك|نايكي|جوردن)(?=$|[^\p{L}\p{N}])/iu,
  "adidas.com": /(?:^|[^\p{L}\p{N}])(?:adidas|yeezy|ultraboost|اديداس|أديداس)(?=$|[^\p{L}\p{N}])/iu,
  "puma.com": /(?:^|[^\p{L}\p{N}])(?:puma|بوما)(?=$|[^\p{L}\p{N}])/iu,
  "newbalance.com": /(?:^|[^\p{L}\p{N}])(?:new\s*balance|نيو\s*بالانس)(?=$|[^\p{L}\p{N}])/iu,
  "underarmour.com": /(?:^|[^\p{L}\p{N}])(?:under\s*armour|اندر\s*ارمر)(?=$|[^\p{L}\p{N}])/iu,
  "tissotwatches.com": /(?:^|[^\p{L}\p{N}])(?:tissot|تيسو)(?=$|[^\p{L}\p{N}])/iu,
  "citizenwatch.com": /(?:^|[^\p{L}\p{N}])(?:citizen|سيتيزن)(?=$|[^\p{L}\p{N}])/iu,
  "casio.com": /(?:^|[^\p{L}\p{N}])(?:casio|g-shock|كاسيو)(?=$|[^\p{L}\p{N}])/iu,
  "fossil.com": /(?:^|[^\p{L}\p{N}])(?:fossil|فوسيل)(?=$|[^\p{L}\p{N}])/iu,
  "swarovski.com": /(?:^|[^\p{L}\p{N}])(?:swarovski|سواروفسكي)(?=$|[^\p{L}\p{N}])/iu,
  "ray-ban.com": /(?:^|[^\p{L}\p{N}])(?:ray-?ban|راي\s*بان)(?=$|[^\p{L}\p{N}])/iu,
  "lego.com": /(?:^|[^\p{L}\p{N}])(?:lego|ليجو|ليغو)(?=$|[^\p{L}\p{N}])/iu,
  "zara.com": /(?:^|[^\p{L}\p{N}])(?:zara|زارا)(?=$|[^\p{L}\p{N}])/iu,
  "hm.com": /(?:^|[^\p{L}\p{N}])(?:h&m|اتش\s*اند\s*ام)(?=$|[^\p{L}\p{N}])/iu,
  "mango.com": /(?:^|[^\p{L}\p{N}])(?:mango|مانجو)(?=$|[^\p{L}\p{N}])/iu,
  "coach.com": /(?:^|[^\p{L}\p{N}])(?:coach|كوتش)(?=$|[^\p{L}\p{N}])/iu,
  "michaelkors.com": /(?:^|[^\p{L}\p{N}])(?:michael\s*kors|مايكل\s*كورس)(?=$|[^\p{L}\p{N}])/iu,
  "charleskeith.com": /(?:^|[^\p{L}\p{N}])(?:charles\s*&?\s*keith|تشارلز)(?=$|[^\p{L}\p{N}])/iu,
  "myprotein.com": /(?:^|[^\p{L}\p{N}])(?:myprotein|ماي\s*بروتين)(?=$|[^\p{L}\p{N}])/iu,
  "decathlon.com": /(?:^|[^\p{L}\p{N}])(?:decathlon|ديكاتلون|ديكلون|quechua|kalenji|kiprun|domyos|btwin|artengo)(?=$|[^\p{L}\p{N}])/iu,
};

const AMBIGUOUS_STORE_TOKENS = new Set([
  "self", "extra", "mango", "apple", "target", "faces", "virgin", "coach",
  "max", "mini", "best", "home", "light", "nice", "golden", "level", "street",
  "centre", "office", "express", "orange", "sharp", "citizen", "fossil",
  "panda", "danube", "next", "end", "way", "sun", "bay", "box", "hub", "pro", "air",
]);

const COMPETITOR_ONLY_BRAND_RE = /(?:^|[^\p{L}\p{N}])(?:bissell|بيسيل|بسل|karcher|كارشر|hoover|هوفر|dreame|دريمي|tineco|تينيكو|shark|شارك|kenwood|كينوود|tefal|تيفال|philips|فيليبس|braun|براون|breville|بريفيل|delonghi|ديلونجي|nespresso|نسبريسو|lg|ال\s*جي|panasonic|باناسونيك|toshiba|توشيبا|haier|هاير|midea|ميديا|bosch|بوش|makita|ماكيتا|dewalt|ديوالت|rolex|رولكس|omega|اوميغا|أوميغا|seiko|سيكو|swatch|سواتش|hublot|هوبلو|huawei|هواوي|honor|اونر|أونر|pixel|بكسل|oneplus|ون\s*بلس|msi|nintendo|نينتندو|xbox|اكس\s*بوكس|asics|اسيكس|skechers|سكيتشرز|crocs|كروكس|reebok|ريبوك|oakley|اوكلي|pandora|باندورا|dior|ديور|chanel|شانيل|gucci|غوتشي|prada|برادا|loreal|لوريال|oral-b|أورال\s*بي|اورال\s*بي|stanley)(?=$|[^\p{L}\p{N}])/iu;

const BULKY_CROSS_BORDER_EXCLUDED = new Set(["temu.com", "dhgate.com", "miniinthebox.com"]);
const CROSS_BORDER_DROPSHIPPERS = new Set([
  "banggood.com",
  "geekbuying.com",
  "miniinthebox.com",
  "lightinthebox.com",
  "dhgate.com",
  "tvcmall.com",
  "gshopper.com",
  "alibaba.com",
]);

export type SearchMode = "auto" | "alternatives" | "exact";

export interface TakeadsSearchOptions {
  searchMode?: SearchMode;
  aiInstructions?: string;
}

const EXCLUSION_CLAUSE_RE =
  /(?:بدون|من\s*غير|غير|باستثناء|عدا|ماعدا|لا\s*تظهر|لا\s*تجيب|استبعد|ابعد|مو|مش|تجنب|without|exclude|excluding|except|avoid|skip|not\s+from|no\s+brand)\s+([^،,.\n;!?؟]{1,80})/giu;

const STORE_EXCLUSION_PATTERNS: Array<{ domains: string[]; pattern: RegExp }> = [
  { domains: ["amazon.com", "amazon.sa", "amazon.ae", "amazon.eg", "amazon.co.uk", "amazon.de", "amazon.fr", "amazon.es", "amazon.it", "amazon.nl", "amazon.pl", "amazon.se", "amazon.ca", "amazon.com.mx", "amazon.com.br", "amazon.com.tr", "amazon.in", "amazon.co.jp", "amazon.com.au"], pattern: /(?:amazon|أمازون|امازون)/i },
  { domains: ["noon.com"], pattern: /(?:noon|نون)/i },
  { domains: ["aliexpress.com"], pattern: /(?:aliexpress|علي\s*اكسبرس|علي\s*إكسبريس)/i },
  { domains: ["temu.com"], pattern: /(?:temu|تيمو)/i },
  { domains: ["shein.com"], pattern: /(?:shein|شي\s*ان|شي\s*إن)/i },
  { domains: ["ebay.com", "ebay.co.uk", "ebay.de", "ebay.fr", "ebay.es", "ebay.it", "ebay.ca", "ebay.com.au"], pattern: /(?:ebay|ايباي|إيباي)/i },
  { domains: ["namshi.com"], pattern: /(?:namshi|نمشي)/i },
  { domains: ["jarir.com"], pattern: /(?:jarir|جرير)/i },
  { domains: ["extra.com"], pattern: /(?:extra|اكسترا|إكسترا)/i },
  { domains: ["trendyol.com"], pattern: /(?:trendyol|ترينديول)/i },
  { domains: ["asos.com"], pattern: /(?:asos|اسوس|أسوس)/i },
  { domains: ["walmart.com", "walmart.ca", "walmart.com.mx"], pattern: /(?:walmart|والمارت|وول\s*مارت)/i },
  { domains: ["target.com"], pattern: /(?:target|تارجت|تارغت)/i },
  { domains: ["bestbuy.com", "bestbuy.ca"], pattern: /(?:best\s*buy|bestbuy|بيست\s*باي|بست\s*باي)/i },
];

function extractUserBrandAndStoreExclusions(combinedQuery: string): {
  excludedDomains: Set<string>;
  excludedBrandRoots: Set<string>;
  textWithoutExclusions: string;
} {
  const excludedDomains = new Set<string>();
  const excludedBrandRoots = new Set<string>();
  let textWithoutExclusions = combinedQuery || "";

  const matches = Array.from((combinedQuery || "").matchAll(EXCLUSION_CLAUSE_RE));
  for (const m of matches) {
    const clause = (m[1] || "").trim();
    if (!clause) continue;

    let matchedAnyBrandOrStore = false;
    for (const [dom, rx] of Object.entries(SINGLE_BRAND_DIRECT_STORE_REGEXES)) {
      if (rx.test(clause)) {
        excludedDomains.add(dom);
        const root = extractBrandRootLabel(dom);
        if (root && root.length >= 3) excludedBrandRoots.add(root);
        matchedAnyBrandOrStore = true;
      }
    }
    for (const entry of STORE_EXCLUSION_PATTERNS) {
      if (entry.pattern.test(clause)) {
        for (const d of entry.domains) {
          excludedDomains.add(d);
          const root = extractBrandRootLabel(d);
          if (root && root.length >= 3) excludedBrandRoots.add(root);
        }
        matchedAnyBrandOrStore = true;
      }
    }

    if (matchedAnyBrandOrStore) {
      textWithoutExclusions = textWithoutExclusions.replace(m[0], " ");
    }
  }

  return {
    excludedDomains,
    excludedBrandRoots,
    textWithoutExclusions: textWithoutExclusions.replace(/\s+/g, " ").trim(),
  };
}

function detectExplicitBrandMentions(combinedQuery: string): {
  matchedDirectDomains: Set<string>;
  anyExplicitBrandMentioned: boolean;
  explicitOnlyIntent: boolean;
} {
  const matchedDirectDomains = new Set<string>();
  for (const [dom, rx] of Object.entries(SINGLE_BRAND_DIRECT_STORE_REGEXES)) {
    if (rx.test(combinedQuery)) {
      matchedDirectDomains.add(dom);
    }
  }
  if (matchedDirectDomains.has("apple.com")) {
    const explicitAppleDevice = /iphone|ipad|macbook|airpods|imac|apple\s*watch|apple\s*tv|apple\s*pencil|ايفون|آيفون|ايباد|آيباد|ماك\s*بوك|ماكبوك|ايربودز|إيربودز/i.test(combinedQuery);
    const appleFoodContext = /cider|vinegar|juice|pie|tea|fruit|snack|butter|sauce|chips|candy|organic\s+apple|green\s+apple|red\s+apple|خل|عصير|تفاح/i.test(combinedQuery);
    if (!explicitAppleDevice && appleFoodContext) {
      matchedDirectDomains.delete("apple.com");
    }
  }
  if (matchedDirectDomains.has("mango.com")) {
    const mangoNonFashion = /tea|juice|butter|scrub|lotion|cream|flavor|scent|smoothie|jam|sauce|dried\s+mango|fresh\s+mango|شاي|عصير|زبدة|كريم|مقشر|نكهة/i.test(combinedQuery);
    const mangoFashion = /فستان|ملابس|جاكيت|بنطلون|شنطة|حقيبة|حذاء|dress|shirt|jacket|coat|jeans|bag|handbag|shoes|skirt|blouse/i.test(combinedQuery);
    if (mangoNonFashion && !mangoFashion) {
      matchedDirectDomains.delete("mango.com");
    }
  }
  if (matchedDirectDomains.has("coach.com")) {
    const coachNonFashion = /fitness\s+coach|life\s+coach|couch|مدرب/i.test(combinedQuery);
    const coachFashion = /شنطة|حقيبة|محفظة|ساعة|حذاء|bag|handbag|wallet|purse|tote|crossbody|shoes|watch/i.test(combinedQuery);
    if (coachNonFashion && !coachFashion) {
      matchedDirectDomains.delete("coach.com");
    }
  }
  const anyExplicitBrandMentioned =
    matchedDirectDomains.size > 0 || COMPETITOR_ONLY_BRAND_RE.test(combinedQuery);
  const explicitOnlyIntent =
    /(?:نفس\s*الماركة|فقط\s*من|من\s*نفس\s*الشركة|الأصلي\s*فقط|الاصلي\s*فقط|only\s+from|same\s+brand\s+only|exact\s+brand\s+only)/i.test(combinedQuery);
  return { matchedDirectDomains, anyExplicitBrandMentioned, explicitOnlyIntent };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function textMatchesTagWordBoundary(hay: string, tag: string): boolean {
  const cleanTag = tag.toLowerCase().trim();
  if (!cleanTag) return false;
  const rx = new RegExp(`(?:^|[^a-z_])${escapeRegExp(cleanTag)}(?:s|es)?(?:$|[^a-z_])`, "i");
  return rx.test(hay);
}

interface ScoredMerchant {
  merchant: TakeadsMerchant;
  score: number;
  isCategoryMatch: boolean;
  matchedTagCount: number;
  isGeneralMarketplace: boolean;
  hasBrandTokenMatch: boolean;
}

function evaluateMerchantForQuery(
  merchant: TakeadsMerchant,
  countryCode: string,
  tokens: string[],
  allowedTags: Set<string>,
  hasDetectedVertical: boolean,
  queryMentionsNonRetail: boolean,
  brandCtx: { matchedDirectDomains: Set<string>; anyExplicitBrandMentioned: boolean; explicitOnlyIntent: boolean },
  isBulkyVertical: boolean,
  searchMode: SearchMode = "auto",
  exclusions: { excludedDomains: Set<string>; excludedBrandRoots: Set<string> } = { excludedDomains: new Set(), excludedBrandRoots: new Set() }
): ScoredMerchant | null {
  const cc = countryCode.toUpperCase();
  const catText = merchant.categories.join(" ");
  const structuredHay = `${merchant.name} ${merchant.domain} ${catText}`.toLowerCase();
  const fullHay = `${structuredHay} ${merchant.description}`.toLowerCase();
  // Match category tags strictly against structured categories + store name/domain (only fall back to description if categories are empty)
  const tagSearchHay = merchant.categories.length > 0 ? structuredHay : fullHay;

  // Respect explicit user brand/store exclusions
  const brandRoot = extractBrandRootLabel(merchant.domain);
  if (
    exclusions.excludedDomains.has(merchant.domain) ||
    (brandRoot && exclusions.excludedBrandRoots.has(brandRoot))
  ) {
    return null;
  }

  // Filter out non-shopping services (VPN, hosting, hotels, airlines, finance, gambling) from /v2/merchant
  if (!queryMentionsNonRetail && merchant.source === "merchant-api" && !MAJOR_RETAIL_DOMAINS.has(merchant.domain)) {
    if (NON_RETAIL_SERVICE_PATTERN.test(fullHay)) {
      return null;
    }
  }

  const isGeneralMarketplace = TRUE_GENERAL_MARKETPLACES.has(merchant.domain);
  const isCrossBorderDropshipper = CROSS_BORDER_DROPSHIPPERS.has(merchant.domain);
  let score = 0;

  if (merchant.countryCodes.includes(cc)) {
    score += 40;
  } else if (merchant.countryCodes.length === 0) {
    score += 12;
  }

  if (MAJOR_RETAIL_DOMAINS.has(merchant.domain)) {
    score += 30;
  }

  let hasBrandTokenMatch = brandCtx.matchedDirectDomains.has(merchant.domain);
  const lowerName = merchant.name.toLowerCase();
  const domainFirstLabel = merchant.domain.split(".")[0].toLowerCase();
  for (const tok of tokens) {
    const isExactNonAmbiguousBrandToken =
      tok.length >= 4 &&
      !AMBIGUOUS_STORE_TOKENS.has(tok) &&
      (brandRoot === tok || domainFirstLabel === tok || lowerName === tok);
    if (isExactNonAmbiguousBrandToken) {
      score += searchMode === "alternatives" ? 15 : 65;
      hasBrandTokenMatch = true;
    } else if (fullHay.includes(tok)) {
      score += 18;
    }
  }
  if (brandCtx.matchedDirectDomains.has(merchant.domain)) {
    score += searchMode === "alternatives" ? 10 : searchMode === "exact" ? 110 : 60;
  }

  const isSingleBrandDirect = Object.prototype.hasOwnProperty.call(
    SINGLE_BRAND_DIRECT_STORE_REGEXES,
    merchant.domain
  );

  // Competing brand exclusion:
  // ONLY exclude competing single-brand stores when the user explicitly wants exact/same-brand-only matches!
  // In "auto" or "alternatives" mode, competing single-brand stores in the SAME vertical MUST stay eligible
  // so users searching e.g. "Nike Air Force 1" or "iPhone" receive real Adidas/Puma/Samsung alternatives.
  const restrictToExactBrand = searchMode === "exact" || brandCtx.explicitOnlyIntent;
  const isCompetingBrandConflict =
    restrictToExactBrand &&
    isSingleBrandDirect &&
    brandCtx.anyExplicitBrandMentioned &&
    !brandCtx.matchedDirectDomains.has(merchant.domain) &&
    !hasBrandTokenMatch;

  // Exclude micro cross-border budget marketplaces (Temu, DHgate, MiniInTheBox) for bulky major appliances or heavy furniture
  const isBulkyExcluded = isBulkyVertical && BULKY_CROSS_BORDER_EXCLUDED.has(merchant.domain);

  let matchedTagCount = 0;
  for (const tag of allowedTags) {
    if (textMatchesTagWordBoundary(tagSearchHay, tag)) {
      matchedTagCount++;
    }
  }
  // Cap tag bonus so multi-tag single-brand/dropship sites do not crowd out flagship domestic marketplaces
  score += Math.min(matchedTagCount, 2) * 24;

  // Strongly prioritize local country ccTLD stores (e.g. amazon.co.uk in GB, amazon.de in DE, walmart.ca in CA)
  const lowerCc = (countryCode || "US").toLowerCase();
  const domLower = merchant.domain.toLowerCase();
  const isExactCcTld =
    domLower.endsWith(`.${lowerCc}`) ||
    (lowerCc === "gb" && domLower.endsWith(".co.uk")) ||
    (lowerCc === "au" && domLower.endsWith(".com.au")) ||
    (lowerCc === "jp" && domLower.endsWith(".co.jp")) ||
    (lowerCc === "br" && domLower.endsWith(".com.br")) ||
    (lowerCc === "mx" && domLower.endsWith(".com.mx")) ||
    (lowerCc === "ar" && domLower.endsWith(".com.ar")) ||
    (lowerCc === "co" && domLower.endsWith(".com.co")) ||
    (lowerCc === "pe" && domLower.endsWith(".com.pe")) ||
    (lowerCc === "sa" && (domLower.startsWith("saudi.") || domLower.includes("ksa.")));
  if (isExactCcTld) {
    score += 54;
  } else if (merchant.countryCodes.includes(cc)) {
    score += 26;
  }

  // Prioritize flagship domestic/regional multi-brand marketplaces & trusted local chains
  // over generic cross-border dropshippers
  if (isCrossBorderDropshipper) {
    score -= 28;
  } else if (isGeneralMarketplace) {
    if (isExactCcTld || merchant.countryCodes.includes(cc)) {
      score += 56;
    } else {
      score += 28;
    }
  } else if (!isSingleBrandDirect && matchedTagCount > 0) {
    score += merchant.countryCodes.includes(cc) ? 40 : 30;
  } else if (isSingleBrandDirect && !hasBrandTokenMatch) {
    if (searchMode !== "exact" && brandCtx.anyExplicitBrandMentioned && matchedTagCount > 0) {
      // Boost competing direct brands in the same vertical when looking for alternatives
      score += 22;
    } else {
      // Mildly de-prioritize single-brand direct stores when user searched a generic category without naming that brand
      score -= 12;
    }
  }

  if (merchant.hasVerifiedCommission) {
    score += 18;
  }

  if (merchant.isDeeplinkEnabled) {
    score += 6;
  }

  // Strict category eligibility:
  // - If competing brand conflict or bulky cross-border exclusion: ALWAYS false.
  // - If vertical detected: MUST match vertical tags, be a general marketplace, or match an explicit brand token.
  // - If NO vertical detected (unclassified product): ONLY general marketplaces + explicit brand matches (NEVER random niche stores!).
  const isCategoryMatch = (isCompetingBrandConflict || isBulkyExcluded)
    ? false
    : hasDetectedVertical
      ? (matchedTagCount > 0 || isGeneralMarketplace || hasBrandTokenMatch)
      : (isGeneralMarketplace || hasBrandTokenMatch);

  return {
    merchant,
    score,
    isCategoryMatch,
    matchedTagCount,
    isGeneralMarketplace,
    hasBrandTokenMatch,
  };
}

export interface TakeadsGroundingContext {
  ok: boolean;
  errorCode?: "NOT_CONFIGURED" | "AUTH_ERROR" | "CATALOG_EMPTY";
  countryCode: string;
  isLiveTakeadsVerified: boolean;
  merchants: TakeadsMerchant[];
  selectedMerchants: TakeadsMerchant[];
  allowedDomains: Set<string>;
  categoryEligibleDomains: Set<string>;
  merchantScores: Map<string, number>;
  detectedCategories: string[];
  byDomain: Map<string, TakeadsMerchant>;
  promptDataBlock: string;
  sampleStore: string;
  sampleDomain: string;
}

export function isValidObservedPrice(raw: unknown): boolean {
  if (typeof raw !== "string") return false;
  const p = raw.trim();
  if (!p || p === "-" || p === "N/A" || p.length > 36) return false;
  if (!/\d/.test(p)) return false;
  if (/^(?:0(?:\.0+)?|check\s*price|varies|unknown|tbd|free|مجاني|غير\s*متاح|عند\s*البائع)$/i.test(p)) {
    return false;
  }
  // Reject bare single-digit numbers with no currency/context unless formatted as currency
  if (/^\d{1}$/.test(p)) return false;
  return true;
}

function getDirectCatalogMerchantsForCountry(
  countryCode: string
): { merchants: TakeadsMerchant[]; byDomain: Map<string, TakeadsMerchant> } {
  const cc = (countryCode || "US").toUpperCase();
  const region = getRegionForCountry(cc);
  const merged = new Map<string, TakeadsMerchant>();

  for (const c of CANDIDATE_STORES) {
    const dom = normalizeDomain(c.domain);
    if (!dom) continue;
    const isRegionalMatch = c.regions.includes(region);
    const isGlobalMatch = c.regions.includes("GLOBAL");
    if (!isRegionalMatch && !isGlobalMatch) continue;

    const candidateMerchant: TakeadsMerchant = {
      id: dom,
      name: c.name,
      domain: dom,
      domains: [dom],
      countryCodes: isRegionalMatch ? [cc] : [],
      categories: c.categories,
      description: c.categories.join(", "),
      trackingLink: c.probeUrl,
      isDeeplinkEnabled: true,
      hasVerifiedCommission: true,
      maxCommissionValue: 0,
      commissionCountries: [],
      source: "resolve-probe",
    };

    if (isForeignCountrySpecificMerchant(candidateMerchant, cc)) continue;
    merged.set(dom, candidateMerchant);
  }

  const merchants = Array.from(merged.values());
  return {
    merchants,
    byDomain: indexMerchantsByDomain(merchants),
  };
}

export async function buildTakeadsGroundingContext(
  countryCode: string,
  queryText: string,
  extraContextText: string = "",
  signal?: AbortSignal,
  options?: TakeadsSearchOptions
): Promise<TakeadsGroundingContext> {
  const cc = (countryCode || "US").toUpperCase();
  const searchMode: SearchMode = options?.searchMode || "auto";
  const aiInstructions = (options?.aiInstructions || "").trim();

  const emptyResult = (errorCode: TakeadsGroundingContext["errorCode"]): TakeadsGroundingContext => ({
    ok: false,
    errorCode,
    countryCode: cc,
    isLiveTakeadsVerified: false,
    merchants: [],
    selectedMerchants: [],
    allowedDomains: new Set(),
    categoryEligibleDomains: new Set(),
    merchantScores: new Map(),
    detectedCategories: [],
    byDomain: new Map(),
    promptDataBlock: "",
    sampleStore: "",
    sampleDomain: "",
  });

  // Fail-closed strict Takeads commission verification:
  // NEVER serve unverified fallback stores when TAKEADS_PUBLIC_KEY is missing or live verification fails.
  if (!isTakeadsConfigured()) {
    return emptyResult("NOT_CONFIGURED");
  }

  const liveRes = await getVerifiedTakeadsMerchantsForCountry(cc, signal);
  if (liveRes.authError) {
    return emptyResult("AUTH_ERROR");
  }
  if (liveRes.merchants.length === 0) {
    return emptyResult("CATALOG_EMPTY");
  }
  const catalogRes = liveRes;
  const isLiveTakeadsVerified = true;

  const rawCombinedQuery = `${queryText} ${extraContextText} ${aiInstructions}`.trim();
  const exclusions = extractUserBrandAndStoreExclusions(rawCombinedQuery);
  const combinedQuery = exclusions.textWithoutExclusions || `${queryText} ${extraContextText}`.trim();
  const tokens = extractSearchTokens(combinedQuery);
  const matchedVerticals = detectProductVerticals(combinedQuery);
  const hasDetectedVertical = matchedVerticals.length > 0;
  const detectedCategories = matchedVerticals.map((v) => v.label);
  const brandCtx = detectExplicitBrandMentions(combinedQuery);
  const isBulkyVertical = matchedVerticals.some(
    (v) => v.id === "major_appliances" || v.id === "heavy_furniture"
  );

  const allowedTags = new Set<string>();
  for (const v of matchedVerticals) {
    for (const tag of v.storeTags) {
      allowedTags.add(tag);
    }
  }
  if (
    allowedTags.has("consoles") &&
    /شاشة\s*كمبيوتر|كيبورد|لوحة\s*مفاتيح|ماوس|فأرة|monitor|keyboard|mouse/i.test(combinedQuery) &&
    !/playstation|ps5|ps4|xbox|nintendo|switch|console|controller|joystick|steam\s*deck|vr\s*headset|meta\s*quest|بلايستيشن|سوني|اكس\s*بوكس|نينتندو|سويتش|يد\s*تحكم|ألعاب\s*فيديو/i.test(combinedQuery)
  ) {
    allowedTags.delete("consoles");
  }

  const queryMentionsNonRetail = NON_RETAIL_SERVICE_PATTERN.test(combinedQuery) || /فندق|طيران|حجز|تأمين|استضافة|vpn|سفر/i.test(combinedQuery);

  const evaluated: ScoredMerchant[] = [];
  const merchantScores = new Map<string, number>();
  const categoryEligibleDomains = new Set<string>();

  for (const m of catalogRes.merchants) {
    // Only allow verified-search-template stores into the curated shortlist & search-URL pool
    // so arbitrary unknown /v2/merchant domains never fall back to broken blind /search?q= URLs.
    if (!hasVerifiedStoreSearchTemplate(m.domain)) {
      continue;
    }
    const ev = evaluateMerchantForQuery(
      m,
      cc,
      tokens,
      allowedTags,
      hasDetectedVertical,
      queryMentionsNonRetail,
      brandCtx,
      isBulkyVertical,
      searchMode,
      exclusions
    );
    if (ev) {
      evaluated.push(ev);
      merchantScores.set(m.domain, ev.score);
      if (ev.isCategoryMatch) {
        categoryEligibleDomains.add(m.domain);
        for (const d of m.domains) categoryEligibleDomains.add(d);
      }
    }
  }

  evaluated.sort((a, b) => b.score - a.score);

  // Strictly select ONLY category-eligible stores (even if fewer than 26 or when unclassified,
  // NEVER leak unrelated niche stores into candidatePool).
  const strictMatches = evaluated.filter((e) => e.isCategoryMatch);
  const candidatePool = strictMatches.slice(0, 48);

  const maxShortlist = hasDetectedVertical ? 26 : 24;
  const seenShortlistBrands = new Set<string>();
  const selectedScored: ScoredMerchant[] = [];
  for (const s of candidatePool) {
    const m = s.merchant;
    const brandRoot = extractBrandRootLabel(m.domain);
    if (brandRoot && brandRoot.length >= 3 && seenShortlistBrands.has(brandRoot)) continue;
    if (brandRoot && brandRoot.length >= 3) seenShortlistBrands.add(brandRoot);
    selectedScored.push(s);
    if (selectedScored.length >= maxShortlist) break;
  }

  if (selectedScored.length === 0) {
    return emptyResult("CATALOG_EMPTY");
  }

  const selectedMerchants = selectedScored.map((s) => s.merchant);
  const allowedDomains = new Set<string>();
  for (const m of selectedMerchants) {
    allowedDomains.add(m.domain);
    for (const d of m.domains) allowedDomains.add(d);
  }

  const merchantLines = selectedMerchants.map((m) => {
    const metaParts: string[] = [];
    if (m.categories.length > 0) metaParts.push(`categories: ${m.categories.slice(0, 6).join(", ")}`);
    if (m.description && m.description.toLowerCase() !== m.categories.join(", ").toLowerCase()) {
      metaParts.push(`info: ${m.description.slice(0, 85)}`);
    }
    if (m.countryCodes.length > 0) metaParts.push(`countries: ${m.countryCodes.slice(0, 6).join(",")}`);
    const suffix = metaParts.length > 0 ? ` | ${metaParts.join(" | ")}` : "";
    return `- ${m.name} | domain: ${m.domain}${suffix}`;
  });

  const categoryHeader = detectedCategories.length > 0
    ? `DETECTED_PRODUCT_CATEGORY: ${detectedCategories.join(" / ")}\n`
    : "";

  const promptDataBlock = `${categoryHeader}AVAILABLE_STORES (${selectedMerchants.length} verified relevant stores for ${cc}):\n${merchantLines.join("\n")}`;

  const sample = selectedMerchants[0];
  return {
    ok: true,
    countryCode: cc,
    isLiveTakeadsVerified,
    merchants: catalogRes.merchants,
    selectedMerchants,
    allowedDomains,
    categoryEligibleDomains,
    merchantScores,
    detectedCategories,
    byDomain: catalogRes.byDomain,
    promptDataBlock,
    sampleStore: sample.name,
    sampleDomain: sample.domain,
  };
}

export function findVerifiedMerchantInCatalog(
  rawDomain: string | undefined,
  rawStore: string | undefined,
  context: TakeadsGroundingContext
): TakeadsMerchant | null {
  const dom = normalizeDomain(rawDomain || "");
  if (dom) {
    // 1. Prefer exact domain in country-prioritized selectedMerchants
    for (const m of context.selectedMerchants) {
      if (m.domain === dom && !isBrokenTakeadsDomain(m.domain)) {
        return m;
      }
    }

    // 2. If global domain (e.g. amazon.com, ebay.com, sephora.com) was returned for a brand that has
    // a dedicated regional storefront in selectedMerchants (e.g. amazon.de, ebay.co.uk), prefer the regional one
    const targetRoot = extractBrandRootLabel(dom);
    if (targetRoot.length >= 3) {
      for (const m of context.selectedMerchants) {
        if (extractBrandRootLabel(m.domain) === targetRoot && !isBrokenTakeadsDomain(m.domain)) {
          return m;
        }
      }
    }

    // 3. Fall back to broader catalog match
    const exact = context.byDomain.get(dom);
    if (exact && !isBrokenTakeadsDomain(exact.domain) && !isForeignCountrySpecificMerchant(exact, context.countryCode)) {
      return exact;
    }

    const parts = dom.split(".");
    for (let i = 1; i < parts.length - 1; i++) {
      const parent = parts.slice(i).join(".");
      const found = context.byDomain.get(parent);
      if (found && !isBrokenTakeadsDomain(found.domain) && !isForeignCountrySpecificMerchant(found, context.countryCode)) {
        return found;
      }
    }

    if (targetRoot.length >= 3) {
      for (const m of context.merchants) {
        if (
          extractBrandRootLabel(m.domain) === targetRoot &&
          !isBrokenTakeadsDomain(m.domain) &&
          !isForeignCountrySpecificMerchant(m, context.countryCode)
        ) {
          return m;
        }
      }
    }
  }

  const cleanStore = (rawStore || "").toLowerCase().trim();
  if (cleanStore.length >= 2) {
    for (const m of context.selectedMerchants) {
      if (m.name.toLowerCase().trim() === cleanStore && !isBrokenTakeadsDomain(m.domain)) {
        return m;
      }
    }
    for (const m of context.merchants) {
      if (
        m.name.toLowerCase().trim() === cleanStore &&
        !isBrokenTakeadsDomain(m.domain) &&
        !isForeignCountrySpecificMerchant(m, context.countryCode)
      ) {
        return m;
      }
    }
  }

  return null;
}

export function isMerchantAllowedForContext(
  merchant: TakeadsMerchant,
  context: TakeadsGroundingContext,
  allowCategoryEligibleExpanded: boolean = false
): boolean {
  if (!merchant || isBrokenTakeadsDomain(merchant.domain)) return false;
  if (isForeignCountrySpecificMerchant(merchant, context.countryCode)) return false;
  if (merchant.isDeeplinkEnabled === false) return false;
  if (globalDirectory.excludedNonCommissionDomains.has(merchant.domain)) return false;
  if (getCachedResolveMonetization(merchant.domain) === false) return false;
  if (merchant.commissionCountries.length > 0 && !merchant.commissionCountries.includes(context.countryCode)) {
    return false;
  }
  if (context.allowedDomains.has(merchant.domain)) return true;
  if (allowCategoryEligibleExpanded) {
    return context.categoryEligibleDomains.has(merchant.domain);
  }
  return false;
}

/**
 * Strictly grounds every output item in verified, category-aligned, commission-earning Takeads merchants:
 * - Fail-closed if Takeads API is not configured or not live-verified.
 * - Drops ANY store outside the verified commission catalog (`context.allowedDomains` / `context.categoryEligibleDomains`).
 * - Resolves every output store URL via Takeads `PUT /v2/resolve` into a genuine tracking link (`tatrck.com`)
 *   and DROPS any item that Takeads does not monetize.
 * - Preserves verified real prices from Layer 1 Live Web Search (`sourceType === "live_web"`),
 *   while enforcing `price: "-"` on unverified curated cards so hallucinated prices never appear.
 */
export async function enforceTakeadsGroundedAlternatives<
  T extends {
    name: string;
    store: string;
    storeDomain?: string;
    exactUrl: string;
    link?: string;
    price: string;
    description: string;
    similarity: string;
    searchKey?: string;
    logoUrl?: string;
    imageUrl?: string;
    sourceType?: "live_web" | "curated";
    isDirectProduct?: boolean;
    hasRealPrice?: boolean;
    matchType?: "exact" | "alternative";
  }
>(
  items: T[],
  context: TakeadsGroundingContext,
  signal?: AbortSignal,
  perSearchCache?: Map<string, string | null>,
  fallbackUrlBuilder?: (merchant: TakeadsMerchant, item: T) => string
): Promise<T[]> {
  if (!items || items.length === 0 || !context.ok || !context.isLiveTakeadsVerified || !isTakeadsConfigured()) {
    return [];
  }

  const scrubInternal = (val: string): string =>
    (val || "")
      .replace(/\s*(?:عبر|من|في|ضمن\s+بيانات|على)\s+takeads(?:\s+api)?/gi, "")
      .replace(/\s*(?:via|from|in|by|on)\s+takeads(?:\s+api)?/gi, "")
      .replace(/\btakeads(?:\s+api)?\b/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();

  const seenDomains = new Set<string>();
  const seenBrands = new Set<string>();
  const staged: Array<{
    item: T;
    merchant: TakeadsMerchant;
    directStoreUrl: string;
    isDirectProduct: boolean;
    isLiveWeb: boolean;
  }> = [];

  for (const item of items) {
    const isLiveWeb = item.sourceType === "live_web";
    const merchant = findVerifiedMerchantInCatalog(item.storeDomain, item.store, context);
    if (!merchant) continue;

    // STRICT TAKEADS, COMMISSION & CATEGORY GUARD
    if (!isMerchantAllowedForContext(merchant, context, isLiveWeb)) {
      continue;
    }

    const normDom = normalizeDomain(merchant.domain);
    if (!normDom || seenDomains.has(normDom)) continue;

    const brandRoot = extractBrandRootLabel(normDom);
    if (brandRoot && brandRoot.length >= 3 && seenBrands.has(brandRoot)) continue;

    // Clean, direct HTTPS URL: if broken/bare/mismatched, automatically convert to accurate in-store search URL instead of dropping
    let directStoreUrl = (item.exactUrl || "").trim();
    let isDirectProduct = Boolean(item.isDirectProduct);
    const urlValidForMerchant =
      isValidHttpsUrl(directStoreUrl) &&
      isSafePublicHttpUrl(directStoreUrl) &&
      !isBareStoreHomepageUrl(directStoreUrl) &&
      hostMatchesMerchantDomain(new URL(directStoreUrl).hostname, merchant.domain);

    if (!urlValidForMerchant) {
      if (!hasVerifiedStoreSearchTemplate(merchant.domain)) {
        continue;
      }
      if (fallbackUrlBuilder) {
        directStoreUrl = (fallbackUrlBuilder(merchant, item) || "").trim();
        isDirectProduct = false;
      }
      if (!isValidHttpsUrl(directStoreUrl) || !isSafePublicHttpUrl(directStoreUrl) || isBareStoreHomepageUrl(directStoreUrl)) {
        continue;
      }
    }

    // Check per-search cache for explicit non-monetizable negative hits
    if (perSearchCache?.has(directStoreUrl) && perSearchCache.get(directStoreUrl) === null) {
      continue;
    }

    seenDomains.add(normDom);
    if (brandRoot && brandRoot.length >= 3) seenBrands.add(brandRoot);

    staged.push({
      item,
      merchant,
      directStoreUrl,
      isDirectProduct,
      isLiveWeb,
    });
  }

  if (staged.length === 0) return [];

  // Resolve ALL uncached final store URLs through Takeads PUT /v2/resolve so every card carries
  // a live-verified, server-signed affiliate tracking link and zero-commission URLs are dropped.
  const urlsToResolve: Array<{ domain: string; url: string }> = [];
  const queuedUrls = new Set<string>();
  for (const entry of staged) {
    if (perSearchCache?.has(entry.directStoreUrl)) continue;
    if (queuedUrls.has(entry.directStoreUrl)) continue;
    queuedUrls.add(entry.directStoreUrl);
    urlsToResolve.push({ domain: entry.merchant.domain, url: entry.directStoreUrl });
  }

  const localResolvedMap = new Map<string, string | null>();
  if (urlsToResolve.length > 0) {
    const resolved = await resolveTakeadsUrls(
      urlsToResolve.map((u) => u.url),
      signal
    );
    if (resolved.authError) {
      return [];
    }
    if (resolved.ok) {
      for (const u of urlsToResolve) {
        const tracking = resolved.linksByIri.get(u.url) || null;
        localResolvedMap.set(u.url, tracking);
        perSearchCache?.set(u.url, tracking);
        setCachedResolveMonetization(u.domain, Boolean(tracking));
      }
    }
  }

  const finalItems: T[] = [];
  for (const entry of staged) {
    const { item, merchant, directStoreUrl, isDirectProduct, isLiveWeb } = entry;
    const affiliateLink = perSearchCache?.has(directStoreUrl)
      ? perSearchCache.get(directStoreUrl) || null
      : localResolvedMap.get(directStoreUrl) || null;

    if (
      !affiliateLink ||
      !isGenuineTakeadsAffiliateLink(affiliateLink, merchant.domain, directStoreUrl) ||
      isKnownBrokenCampaignUrl(affiliateLink.toLowerCase())
    ) {
      continue;
    }

    const canonicalLogo = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(merchant.domain)}&sz=128`;

    let finalPrice = "-";
    let hasRealPrice = false;

    if (isLiveWeb && isValidObservedPrice(item.price)) {
      finalPrice = item.price.trim().slice(0, 36);
      hasRealPrice = true;
    }

    finalItems.push({
      ...item,
      name: scrubInternal(item.name).slice(0, 160) || merchant.name,
      store: merchant.name,
      storeDomain: merchant.domain,
      price: finalPrice,
      description: scrubInternal(item.description).slice(0, 220),
      logoUrl: canonicalLogo,
      imageUrl: canonicalLogo,
      exactUrl: directStoreUrl,
      link: affiliateLink,
      isDirectProduct,
      hasRealPrice,
      sourceType: isLiveWeb ? "live_web" : "curated",
    });
  }

  return finalItems;
}
