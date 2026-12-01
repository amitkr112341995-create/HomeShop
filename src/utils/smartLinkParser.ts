import { ProductCategory } from '../types';

export interface ParsedShareResult {
  title: string;
  category: Exclude<ProductCategory, 'All'>;
  supplier_base_price: number | null;
  product_link: string;
  suggested_image_url: string;
  source_platform: string;
}

export interface ShoppingAppPreset {
  id: string;
  name: string;
  domain: string;
  categoryHint: Exclude<ProductCategory, 'All'>;
  shareText: string;
}

export const SHOPPING_APP_PRESETS: ShoppingAppPreset[] = [
  { id: 'amazon', name: 'Amazon', domain: 'amazon.in', categoryHint: 'Electronics', shareText: 'Boat Rockerz 255 Pro Bluetooth Neckband ₹899 https://www.amazon.in/boat-rockerz-255-pro/dp/B08TV2P1N8' },
  { id: 'flipkart', name: 'Flipkart', domain: 'flipkart.com', categoryHint: 'Home & Kitchen', shareText: 'Pigeon 1.8L Stainless Steel Electric Kettle Rs. 649 https://www.flipkart.com/pigeon-favourite-electric-kettle/p/itm123' },
  { id: 'meesho', name: 'Meesho', domain: 'meesho.com', categoryHint: 'Fashion', shareText: 'Stylish Rayon Printed Kurti Set ₹449 https://www.meesho.com/stylish-rayon-printed-kurti/p/5xyz' },
  { id: 'myntra', name: 'Myntra', domain: 'myntra.com', categoryHint: 'Fashion', shareText: 'Roadster Breathable Knit Sneakers ₹1199 https://www.myntra.com/casual-shoes/roadster-knit-sneakers/21459/buy' },
  { id: 'ajio', name: 'Ajio', domain: 'ajio.com', categoryHint: 'Fashion', shareText: 'Avaasa Cotton Straight Kurti & Tote ₹749 https://www.ajio.com/avaasa-printed-cotton-kurti/p/441234' },
  { id: 'nykaa', name: 'Nykaa', domain: 'nykaa.com', categoryHint: 'Beauty', shareText: 'Minimalist 10% Vitamin C Facial Serum ₹545 https://www.nykaa.com/minimalist-vitamin-c-face-serum/p/10542' },
  { id: 'tatacliq', name: 'Tata CLiQ', domain: 'tatacliq.com', categoryHint: 'Electronics', shareText: 'Noise Pulse AMOLED Smartwatch ₹1599 https://www.tatacliq.com/noise-pulse-amoled-smartwatch/p-mp00001' },
  { id: 'jiomart', name: 'JioMart', domain: 'jiomart.com', categoryHint: 'Daily Essentials', shareText: '6-Piece Airtight Pantry Storage Container Set ₹489 https://www.jiomart.com/p/home-kitchen/pantry-storage-container-set/590123' },
  { id: 'snapdeal', name: 'Snapdeal', domain: 'snapdeal.com', categoryHint: 'Home & Kitchen', shareText: 'Milton Thermosteel 1L Vacuum Flask ₹620 https://www.snapdeal.com/product/milton-thermosteel-vacuum-flask/628910' },
  { id: 'shopsy', name: 'Shopsy', domain: 'shopsy.in', categoryHint: 'Fashion', shareText: 'Structured Vegan Leather Office Tote Bag ₹499 https://www.shopsy.in/structured-vegan-leather-tote-bag/p/itm882' },
  { id: 'glowroad', name: 'GlowRoad', domain: 'glowroad.com', categoryHint: 'Fashion', shareText: 'Anti-Theft Water-Repellent Office Backpack ₹799 https://glowroad.com/supplier/anti-theft-office-backpack/p/9012' },
  { id: 'indiamart', name: 'IndiaMART', domain: 'indiamart.com', categoryHint: 'Home & Kitchen', shareText: 'AeroBoil 1.8L Wholesale Electric Kettle ₹580 https://www.indiamart.com/proddetail/aeroboil-electric-kettle-284910.html' },
  { id: 'tradeindia', name: 'TradeIndia', domain: 'tradeindia.com', categoryHint: 'Daily Essentials', shareText: 'Copper-Insulated 1L Vacuum Bottle Bulk ₹420 https://www.tradeindia.com/products/copper-insulated-vacuum-bottle-7123.html' },
  { id: 'udaan', name: 'Udaan', domain: 'udaan.com', categoryHint: 'Daily Essentials', shareText: 'NeatNest Modular Fridge Organizer Box ₹390 https://udaan.com/products/neatnest-fridge-organizer-set' },
  { id: 'bigbasket', name: 'BigBasket', domain: 'bigbasket.com', categoryHint: 'Daily Essentials', shareText: 'Kitchen Pantry Airtight Jar Pack ₹510 https://www.bigbasket.com/pd/401928/pantry-airtight-container-set/' },
  { id: 'blinkit', name: 'Blinkit', domain: 'blinkit.com', categoryHint: 'Daily Essentials', shareText: 'USB Portable Smoothie Blender Jar ₹680 https://blinkit.com/prn/usb-portable-smoothie-blender/prid/49281' },
  { id: 'zepto', name: 'Zepto', domain: 'zeptonow.com', categoryHint: 'Electronics', shareText: 'TWS Wireless Bluetooth Earbuds Case ₹799 https://www.zeptonow.com/pn/tws-wireless-earbuds/pvid/9182' },
  { id: 'instamart', name: 'Swiggy Instamart', domain: 'swiggy.com', categoryHint: 'Beauty', shareText: 'GlowDrop Niacinamide + Vitamin C Serum ₹379 https://www.swiggy.com/instamart/item/glowdrop-vitamin-c-serum' },
  { id: 'purplle', name: 'Purplle', domain: 'purplle.com', categoryHint: 'Beauty', shareText: 'Good Vibes Brightening Facial Serum ₹325 https://www.purplle.com/product/good-vibes-vitamin-c-serum' },
  { id: 'mamaearth', name: 'Mamaearth', domain: 'mamaearth.in', categoryHint: 'Beauty', shareText: 'Vitamin C Daily Glow Face Serum ₹460 https://mamaearth.in/product/vitamin-c-daily-glow-serum' },
  { id: 'boat', name: 'boAt Lifestyle', domain: 'boat-lifestyle.com', categoryHint: 'Electronics', shareText: 'boAt Airdopes 141 ANC Wireless Earbuds ₹1099 https://www.boat-lifestyle.com/products/airdopes-141-anc' },
  { id: 'croma', name: 'Croma', domain: 'croma.com', categoryHint: 'Electronics', shareText: 'Croma Titanium Beard & Grooming Trimmer ₹749 https://www.croma.com/croma-titanium-beard-trimmer/p/268190' },
  { id: 'reliancedigital', name: 'Reliance Digital', domain: 'reliancedigital.in', categoryHint: 'Electronics', shareText: 'Fire-Boltt AMOLED Calling Smartwatch ₹1399 https://www.reliancedigital.in/fire-boltt-amoled-smartwatch/p/49382' },
  { id: 'vijaysales', name: 'Vijay Sales', domain: 'vijaysales.com', categoryHint: 'Home & Kitchen', shareText: 'Philips Touch LED Study Desk Lamp ₹890 https://www.vijaysales.com/philips-led-study-lamp/21904' },
  { id: 'pepperfry', name: 'Pepperfry', domain: 'pepperfry.com', categoryHint: 'Home & Kitchen', shareText: 'LumaDesk Minimalist Touch LED Table Lamp ₹720 https://www.pepperfry.com/product/lumadesk-touch-led-lamp-19823' },
  { id: 'urbanladder', name: 'Urban Ladder', domain: 'urbanladder.com', categoryHint: 'Home & Kitchen', shareText: 'Nordic Bedside Touch Study Lamp ₹950 https://www.urbanladder.com/products/nordic-bedside-led-lamp' },
  { id: 'firstcry', name: 'FirstCry', domain: 'firstcry.com', categoryHint: 'Daily Essentials', shareText: 'Insulated Stainless Steel Kids Sipper Bottle ₹410 https://www.firstcry.com/insulated-stainless-steel-bottle/12894/product-detail' },
  { id: 'hopscotch', name: 'Hopscotch', domain: 'hopscotch.in', categoryHint: 'Fashion', shareText: 'Lightweight Travel School Backpack ₹690 https://www.hopscotch.in/product/lightweight-travel-backpack-8821' },
  { id: 'bewakoof', name: 'Bewakoof', domain: 'bewakoof.com', categoryHint: 'Fashion', shareText: 'Urban Streetwear Laptop Backpack ₹880 https://www.bewakoof.com/p/urban-streetwear-laptop-backpack' },
  { id: 'lenskart', name: 'Lenskart', domain: 'lenskart.com', categoryHint: 'Fashion', shareText: 'Vincent Chase Polarized Aviator Sunglasses ₹750 https://www.lenskart.com/vincent-chase-polarized-sunglasses.html' },
  { id: 'zivame', name: 'Zivame', domain: 'zivame.com', categoryHint: 'Fashion', shareText: 'Everyday Lounge & Tote Travel Bag ₹640 https://www.zivame.com/everyday-tote-travel-bag.html' },
  { id: 'clovia', name: 'Clovia', domain: 'clovia.com', categoryHint: 'Fashion', shareText: 'Breathable Activewear Knit Sneakers ₹990 https://www.clovia.com/product/activewear-knit-sneakers/' },
  { id: 'limeroad', name: 'LimeRoad', domain: 'limeroad.com', categoryHint: 'Fashion', shareText: 'Structured Tote Handbag Ethnic Edition ₹580 https://www.limeroad.com/structured-tote-handbag-p19281' },
  { id: 'shopclues', name: 'ShopClues', domain: 'shopclues.com', categoryHint: 'Home & Kitchen', shareText: 'Portable USB Juicer Smoothie Jar ₹520 https://www.shopclues.com/portable-usb-juicer-smoothie-jar-15239.html' },
  { id: 'paytmmall', name: 'Paytm Mall', domain: 'paytmmall.com', categoryHint: 'Electronics', shareText: 'Syska Precision Beard Trimmer Kit ₹690 https://paytmmall.com/syska-beard-trimmer-kit-pdp' },
  { id: 'decathlon', name: 'Decathlon', domain: 'decathlon.in', categoryHint: 'Fashion', shareText: 'Kalenji Breathable Running Sneakers ₹1290 https://www.decathlon.in/p/855912/kalenji-running-sneakers' },
  { id: 'nike', name: 'Nike', domain: 'nike.com', categoryHint: 'Fashion', shareText: 'StrideLite Running Knit Trainers ₹2490 https://www.nike.com/in/t/stridelite-running-knit-sneakers/dx123' },
  { id: 'puma', name: 'Puma', domain: 'puma.com', categoryHint: 'Fashion', shareText: 'Puma Everyday Gym Duffel & Backpack ₹1350 https://in.puma.com/in/en/pd/everyday-backpack/079123' },
  { id: 'zara', name: 'Zara', domain: 'zara.com', categoryHint: 'Fashion', shareText: 'Minimalist Vegan Leather Tote Bag ₹1690 https://www.zara.com/in/en/vegan-leather-tote-bag-p06123.html' },
  { id: 'hm', name: 'H&M', domain: 'hm.com', categoryHint: 'Fashion', shareText: 'Canvas Structured Shopper Tote ₹899 https://www2.hm.com/en_in/productpage.109283.html' },
  { id: 'nykaafashion', name: 'Nykaa Fashion', domain: 'nykaafashion.com', categoryHint: 'Fashion', shareText: 'RSVP Structured Work Tote Bag ₹1050 https://www.nykaafashion.com/rsvp-structured-work-tote-bag/p/9921' },
  { id: 'pharmeasy', name: 'PharmEasy', domain: 'pharmeasy.in', categoryHint: 'Beauty', shareText: 'Cetaphil Hydrating Facial Serum ₹495 https://pharmeasy.in/health-care/products/hydrating-facial-serum-2910' },
  { id: 'tata1mg', name: 'Tata 1mg', domain: '1mg.com', categoryHint: 'Beauty', shareText: 'Minimalist Niacinamide Skincare Serum ₹510 https://www.1mg.com/otc/niacinamide-skincare-serum-otc7129' },
  { id: 'sugar', name: 'SUGAR Cosmetics', domain: 'sugarcosmetics.com', categoryHint: 'Beauty', shareText: 'Citrus Got Real Vitamin C Serum ₹475 https://in.sugarcosmetics.com/products/vitamin-c-glow-serum' },
  { id: 'beardo', name: 'Beardo', domain: 'beardo.in', categoryHint: 'Beauty', shareText: 'Beardo Titanium Grooming Trimmer ₹840 https://beardo.in/products/titanium-grooming-trimmer' },
  { id: 'ustraa', name: 'Ustraa', domain: 'ustraa.com', categoryHint: 'Beauty', shareText: 'Ustraa Chrome Lithium Beard Trimmer ₹920 https://www.ustraa.com/chrome-beard-trimmer/p' },
  { id: 'alibaba', name: 'Alibaba', domain: 'alibaba.com', categoryHint: 'Electronics', shareText: 'Wholesale ANC Wireless Earbuds Factory ₹460 https://www.alibaba.com/product-detail/wholesale-anc-wireless-earbuds_160091.html' },
  { id: 'aliexpress', name: 'AliExpress', domain: 'aliexpress.com', categoryHint: 'Home & Kitchen', shareText: 'Touch Dimming Minimalist LED Lamp ₹590 https://www.aliexpress.com/item/1005006123/led-desk-lamp.html' },
  { id: 'ebay', name: 'eBay', domain: 'ebay.com', categoryHint: 'Electronics', shareText: 'ChronoFit AMOLED Smartwatch Edition ₹1450 https://www.ebay.com/itm/chronofit-amoled-smartwatch/2958123' },
  { id: 'etsy', name: 'Etsy', domain: 'etsy.com', categoryHint: 'Fashion', shareText: 'Handcrafted Vegan Leather Tote Bag ₹1120 https://www.etsy.com/in-en/listing/1492810/vegan-leather-tote-bag' },
];

const NOISE_SEGMENTS = new Set([
  'dp',
  'gp',
  'product',
  'products',
  'proddetail',
  'product-detail',
  'p',
  'pd',
  'pn',
  'prn',
  'prid',
  'pvid',
  's',
  'item',
  'itm',
  'wholesale',
  'ref',
  'store',
  'in',
  'en',
  'en_in',
  'in-en',
  'com',
  'www',
  'shop',
  'buy',
  'detail',
  'details',
  'listing',
  'otc',
  'health-care',
  'home-kitchen',
  'casual-shoes',
  'supplier',
]);

function toTitleCase(input: string): string {
  return input
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      if (/^\d+$/.test(word)) return word;
      if (word.length <= 2 && /^[A-Z0-9]+$/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function detectPlatform(url: string): string {
  const lower = url.toLowerCase();
  const matched = SHOPPING_APP_PRESETS.find((app) =>
    lower.includes(app.domain.toLowerCase())
  );
  if (matched) return matched.name;

  try {
    const hostname = new URL(url).hostname.replace(/^www\./, '');
    const base = hostname.split('.')[0];
    return base ? toTitleCase(base) : 'External Store';
  } catch {
    return 'External Store';
  }
}

function extractTitleFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const segments = parsed.pathname
      .split('/')
      .map((s) => decodeURIComponent(s).trim())
      .filter(Boolean);

    const candidates = segments.filter((seg) => {
      const lower = seg.toLowerCase();
      if (NOISE_SEGMENTS.has(lower)) return false;
      if (/^b0[a-z0-9]{8}$/i.test(seg)) return false;
      if (/^itm[a-z0-9]+$/i.test(seg)) return false;
      if (/^p-mp\d+$/i.test(seg)) return false;
      if (/^\d+$/.test(seg)) return false;
      if (/^[a-z0-9]{4,10}$/i.test(seg) && !seg.includes('-')) return false;
      return seg.includes('-') || seg.includes('_') || seg.length >= 6;
    });

    const bestSlug = candidates.sort((a, b) => b.length - a.length)[0];
    if (bestSlug) {
      const cleaned = bestSlug
        .replace(/\.(html|php|htm)$/i, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\d{5,}\b/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned.length >= 3) {
        return toTitleCase(cleaned).slice(0, 85);
      }
    }

    const q =
      parsed.searchParams.get('keywords') ||
      parsed.searchParams.get('q') ||
      parsed.searchParams.get('title');
    if (q) {
      return toTitleCase(q.replace(/[+_-]+/g, ' ')).slice(0, 85);
    }
  } catch {
    // Ignore malformed URL
  }
  return '';
}

function extractTitleFromShareText(text: string, urlToRemove: string): string {
  let working = text;
  if (urlToRemove) {
    working = working.replace(urlToRemove, ' ');
  }

  working = working
    .replace(/(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/gi, ' ')
    .replace(
      /\b(check this out|check out|limited time deal|deal of the day|price|only|at just|at|buy now|shop now|order now|mrp|off|discount|link)\b[:\-–]*/gi,
      ' '
    );

  const lines = working
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s\-–•*|]+|[\s\-–•*|]+$/g, '').trim())
    .filter((line) => line.length >= 4 && !/^https?:\/\//i.test(line));

  if (lines.length === 0) return '';

  const candidate = lines[0].replace(/\s+/g, ' ').trim();
  return candidate.length >= 4 ? toTitleCase(candidate).slice(0, 90) : '';
}

function detectCategoryAndImage(text: string): {
  category: Exclude<ProductCategory, 'All'>;
  image: string;
} {
  const lower = text.toLowerCase();

  if (
    /\b(earbud|earphone|headphone|airdopes|rockerz|boat|bluetooth|anc|tws|speaker|charger|powerbank|cable|mouse|keyboard|gadget|electronic)\b/.test(
      lower
    )
  ) {
    return { category: 'Electronics', image: 'svg:earbuds' };
  }
  if (/\b(smartwatch|watch|fitness band|amoled|fire-boltt|noise)\b/.test(lower)) {
    return { category: 'Electronics', image: 'svg:watch' };
  }
  if (/\b(lamp|desk light|bedside light|study lamp|table lamp)\b/.test(lower)) {
    return { category: 'Home & Kitchen', image: 'svg:lamp' };
  }
  if (/\b(blender|juicer|mixer|smoothie|grinder)\b/.test(lower)) {
    return { category: 'Home & Kitchen', image: 'svg:blender' };
  }
  if (/\b(kettle|boil|coffee|tea maker|cooker|pan|kitchen|home|appliances)\b/.test(lower)) {
    return { category: 'Home & Kitchen', image: 'svg:kettle' };
  }
  if (/\b(bottle|flask|thermos|tumbler|sipper|thermosteel)\b/.test(lower)) {
    return { category: 'Daily Essentials', image: 'svg:bottle' };
  }
  if (/\b(container|organizer|pantry|storage|fridge|jar|box|essential|daily)\b/.test(lower)) {
    return { category: 'Daily Essentials', image: 'svg:organizer' };
  }
  if (/\b(kid|kids|baby|boy|girl|toddler|children|romper|frock)\b/.test(lower)) {
    return { category: 'Kids', image: 'svg:kids' };
  }
  if (/\b(jeans|denim|trouser|chinos|jogger)\b/.test(lower)) {
    return { category: 'Jeans', image: 'svg:jeans' };
  }
  if (/\b(kurti|kurta|salwar|anarkali|ethnic|lehenga)\b/.test(lower)) {
    return { category: 'Kurti', image: 'svg:kurti' };
  }
  if (/\b(night|nightwear|nightdress|nighty|pyjama|pajama|sleepwear|lounge)\b/.test(lower)) {
    return { category: 'Night Wear', image: 'svg:nightwear' };
  }
  if (/\b(winter|hoodie|sweater|sweatshirt|jacket|cardigan|shawl|thermal|woolen|pullover)\b/.test(lower)) {
    return { category: 'Winter', image: 'svg:winter' };
  }
  if (/\b(artificial|jewellery|jewelry|jhumka|necklace|bangle|earring|kundan|mangalsutra|anklet|bracelet)\b/.test(lower)) {
    return { category: 'Artificial', image: 'svg:artificial' };
  }
  if (/\b(shirt|formal shirt|checked shirt|casual shirt)\b/.test(lower)) {
    return { category: 'Shirt', image: 'svg:shirt' };
  }
  if (/\b(men|mens|man|polo|t-shirt|tshirt)\b/.test(lower)) {
    return { category: 'Men', image: 'svg:men' };
  }
  if (/\b(women|womens|woman|lady|ladies|saree|dress|gown|skirt|top)\b/.test(lower)) {
    return { category: 'Women', image: 'svg:women' };
  }
  if (/\b(shoe|sneaker|footwear|loafer|running|trainer|kalenji)\b/.test(lower)) {
    return { category: 'Fashion', image: 'svg:shoes' };
  }
  if (/\b(backpack|rucksack|laptop bag|school bag|duffel)\b/.test(lower)) {
    return { category: 'Fashion', image: 'svg:backpack' };
  }
  if (/\b(tote|handbag|purse|fashion|apparel|sunglass)\b/.test(lower)) {
    return { category: 'Fashion', image: 'svg:tote' };
  }
  if (/\b(trimmer|shaver|grooming|razor|beardo|ustraa)\b/.test(lower)) {
    return { category: 'Beauty', image: 'svg:trimmer' };
  }
  if (
    /\b(serum|vitamin|niacinamide|cream|facewash|sunscreen|beauty|skin|lipstick|moisturizer|perfume|shampoo|hair oil|nykaa|purplle|mamaearth|cetaphil)\b/.test(
      lower
    )
  ) {
    return { category: 'Beauty', image: 'svg:serum' };
  }

  return { category: 'Daily Essentials', image: 'svg:organizer' };
}

export function parseSmartShareInput(rawInput: string): ParsedShareResult {
  const input = rawInput.trim();

  const urlMatch = input.match(/https?:\/\/[^\s"'<>]+/i);
  const extractedUrl = urlMatch ? urlMatch[0].replace(/[),.;]+$/, '') : '';

  const priceMatch = input.match(
    /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  let extractedPrice: number | null = null;
  if (priceMatch && priceMatch[1]) {
    const parsedNum = Math.round(Number(priceMatch[1].replace(/,/g, '')));
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      extractedPrice = parsedNum;
    }
  }

  const urlTitle = extractedUrl ? extractTitleFromUrl(extractedUrl) : '';
  const textTitle = extractTitleFromShareText(input, extractedUrl);
  const finalTitle =
    textTitle.length >= 4
      ? textTitle
      : urlTitle || 'Trending Wholesale Product';

  const combinedSignal = `${finalTitle} ${extractedUrl} ${input}`;
  const detected = detectCategoryAndImage(combinedSignal);

  return {
    title: finalTitle,
    category: detected.category,
    supplier_base_price: extractedPrice,
    product_link: extractedUrl,
    suggested_image_url: detected.image,
    source_platform: extractedUrl ? detectPlatform(extractedUrl) : 'Share Text',
  };
}
