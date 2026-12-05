import { ProductCategory } from '../types';
import {
  getSmartSizeOptionsForProduct,
  stripExternalStoreNames,
} from './pricing';
import { ensureFourProductImages, getDefaultVariantsForCategory } from './storage';

export interface ParsedShareResult {
  title: string;
  category: Exclude<ProductCategory, 'All'>;
  raw_source_price?: number | null;
  supplier_base_price: number | null;
  markup_44_applied?: boolean;
  discount_percent?: number | null;
  product_link: string;
  suggested_image_url: string;
  images: string[];
  sizes: string[];
  colors: string[];
  prose: string;
  source_platform: string;
  aiGeneratedCount?: number;
  syncedFromServer?: boolean;
  needsPaidKeyForAiImages?: boolean;
}

export interface ShoppingAppPreset {
  id: string;
  name: string;
  domain: string;
  categoryHint: Exclude<ProductCategory, 'All'>;
  shareText: string;
}

export const SHOPPING_APP_PRESETS: ShoppingAppPreset[] = [
  { id: 'amazon', name: 'Amazon', domain: 'amazon.in', categoryHint: 'Electronics', shareText: 'Boat Rockerz 255 Pro Bluetooth Neckband Black & Orange ₹899 https://www.amazon.in/boat-rockerz-255-pro/dp/B08TV2P1N8' },
  { id: 'flipkart', name: 'Flipkart', domain: 'flipkart.com', categoryHint: 'Home & Kitchen', shareText: 'Pigeon 1.8L Stainless Steel Electric Kettle Silver Navy Rs. 649 https://www.flipkart.com/pigeon-favourite-electric-kettle/p/itm123' },
  { id: 'meesho', name: 'Meesho', domain: 'meesho.com', categoryHint: 'Kurti', shareText: 'Stylish Rayon Printed Kurti Set S M L XL ₹449 https://www.meesho.com/stylish-rayon-printed-kurti/p/5xyz' },
  { id: 'myntra', name: 'Myntra', domain: 'myntra.com', categoryHint: 'Fashion', shareText: 'Roadster Breathable Knit Sneakers UK 8 9 10 ₹1199 https://www.myntra.com/casual-shoes/roadster-knit-sneakers/21459/buy' },
  { id: 'ajio', name: 'Ajio', domain: 'ajio.com', categoryHint: 'Kurti', shareText: 'Avaasa Cotton Straight Kurti & Tote Green Pink ₹749 https://www.ajio.com/avaasa-printed-cotton-kurti/p/441234' },
  { id: 'nykaa', name: 'Nykaa', domain: 'nykaa.com', categoryHint: 'Beauty', shareText: 'Minimalist 10% Vitamin C Facial Serum 30ml ₹545 https://www.nykaa.com/minimalist-vitamin-c-face-serum/p/10542' },
  { id: 'tatacliq', name: 'Tata CLiQ', domain: 'tatacliq.com', categoryHint: 'Electronics', shareText: 'Noise Pulse AMOLED Smartwatch Navy Blue ₹1599 https://www.tatacliq.com/noise-pulse-amoled-smartwatch/p-mp00001' },
  { id: 'jiomart', name: 'JioMart', domain: 'jiomart.com', categoryHint: 'Daily Essentials', shareText: '6-Piece Airtight Pantry Storage Container Set ₹489 https://www.jiomart.com/p/home-kitchen/pantry-storage-container-set/590123' },
  { id: 'snapdeal', name: 'Snapdeal', domain: 'snapdeal.com', categoryHint: 'Daily Essentials', shareText: 'Milton Thermosteel 1L Vacuum Flask ₹620 https://www.snapdeal.com/product/milton-thermosteel-vacuum-flask/628910' },
  { id: 'shopsy', name: 'Shopsy', domain: 'shopsy.in', categoryHint: 'Fashion', shareText: 'Structured Vegan Leather Office Tote Bag ₹499 https://www.shopsy.in/structured-vegan-leather-tote-bag/p/itm882' },
  { id: 'glowroad', name: 'GlowRoad', domain: 'glowroad.com', categoryHint: 'Fashion', shareText: 'Anti-Theft Water-Repellent Office Backpack ₹799 https://glowroad.com/supplier/anti-theft-office-backpack/p/9012' },
  { id: 'indiamart', name: 'IndiaMART', domain: 'indiamart.com', categoryHint: 'Home & Kitchen', shareText: 'AeroBoil 1.8L Wholesale Electric Kettle ₹580 https://www.indiamart.com/proddetail/aeroboil-electric-kettle-284910.html' },
  { id: 'tradeindia', name: 'TradeIndia', domain: 'tradeindia.com', categoryHint: 'Daily Essentials', shareText: 'Copper-Insulated 1L Vacuum Bottle Bulk ₹420 https://www.tradeindia.com/products/copper-insulated-vacuum-bottle-7123.html' },
  { id: 'udaan', name: 'Udaan', domain: 'udaan.com', categoryHint: 'Daily Essentials', shareText: 'NeatNest Modular Fridge Organizer Box ₹390 https://udaan.com/products/neatnest-fridge-organizer-set' },
  { id: 'bigbasket', name: 'BigBasket', domain: 'bigbasket.com', categoryHint: 'Daily Essentials', shareText: 'Kitchen Pantry Airtight Jar Pack ₹510 https://www.bigbasket.com/pd/401928/pantry-airtight-container-set/' },
  { id: 'blinkit', name: 'Blinkit', domain: 'blinkit.com', categoryHint: 'Home & Kitchen', shareText: 'USB Portable Smoothie Blender Jar ₹680 https://blinkit.com/prn/usb-portable-smoothie-blender/prid/49281' },
  { id: 'zepto', name: 'Zepto', domain: 'zeptonow.com', categoryHint: 'Electronics', shareText: 'TWS Wireless Bluetooth Earbuds Case ₹799 https://www.zeptonow.com/pn/tws-wireless-earbuds/pvid/9182' },
  { id: 'instamart', name: 'Swiggy Instamart', domain: 'swiggy.com', categoryHint: 'Beauty', shareText: 'GlowDrop Niacinamide + Vitamin C Serum ₹379 https://www.swiggy.com/instamart/item/glowdrop-vitamin-c-serum' },
  { id: 'purplle', name: 'Purplle', domain: 'purplle.com', categoryHint: 'Beauty', shareText: 'Good Vibes Brightening Facial Serum ₹325 https://www.purplle.com/product/good-vibes-vitamin-c-serum' },
  { id: 'mamaearth', name: 'Mamaearth', domain: 'mamaearth.in', categoryHint: 'Beauty', shareText: 'Vitamin C Daily Glow Face Serum ₹460 https://mamaearth.in/product/vitamin-c-daily-glow-serum' },
  { id: 'boat', name: 'boAt Lifestyle', domain: 'boat-lifestyle.com', categoryHint: 'Electronics', shareText: 'boAt Airdopes 141 ANC Wireless Earbuds ₹1099 https://www.boat-lifestyle.com/products/airdopes-141-anc' },
  { id: 'croma', name: 'Croma', domain: 'croma.com', categoryHint: 'Beauty', shareText: 'Croma Titanium Beard & Grooming Trimmer ₹749 https://www.croma.com/croma-titanium-beard-trimmer/p/268190' },
  { id: 'reliancedigital', name: 'Reliance Digital', domain: 'reliancedigital.in', categoryHint: 'Electronics', shareText: 'Fire-Boltt AMOLED Calling Smartwatch ₹1399 https://www.reliancedigital.in/fire-boltt-amoled-smartwatch/p/49382' },
  { id: 'vijaysales', name: 'Vijay Sales', domain: 'vijaysales.com', categoryHint: 'Home & Kitchen', shareText: 'Philips Touch LED Study Desk Lamp ₹890 https://www.vijaysales.com/philips-led-study-lamp/21904' },
  { id: 'pepperfry', name: 'Pepperfry', domain: 'pepperfry.com', categoryHint: 'Home & Kitchen', shareText: 'LumaDesk Minimalist Touch LED Table Lamp ₹720 https://www.pepperfry.com/product/lumadesk-touch-led-lamp-19823' },
  { id: 'urbanladder', name: 'Urban Ladder', domain: 'urbanladder.com', categoryHint: 'Home & Kitchen', shareText: 'Nordic Bedside Touch Study Lamp ₹950 https://www.urbanladder.com/products/nordic-bedside-led-lamp' },
  { id: 'firstcry', name: 'FirstCry', domain: 'firstcry.com', categoryHint: 'Kids', shareText: 'JuniorJoy Cotton Kids Summer Set 2-6Y ₹410 https://www.firstcry.com/kids-cotton-summer-combo/12894/product-detail' },
  { id: 'hopscotch', name: 'Hopscotch', domain: 'hopscotch.in', categoryHint: 'Kids', shareText: 'Boys Printed Hoodie Winter Jacket ₹690 https://www.hopscotch.in/product/boys-winter-hoodie-jacket-8821' },
  { id: 'bewakoof', name: 'Bewakoof', domain: 'bewakoof.com', categoryHint: 'Men', shareText: 'Men Oversized Graphic Cotton T-Shirt ₹580 https://www.bewakoof.com/p/men-oversized-cotton-tshirt' },
  { id: 'lenskart', name: 'Lenskart', domain: 'lenskart.com', categoryHint: 'Fashion', shareText: 'Vincent Chase Polarized Aviator Sunglasses ₹750 https://www.lenskart.com/vincent-chase-polarized-sunglasses.html' },
  { id: 'zivame', name: 'Zivame', domain: 'zivame.com', categoryHint: 'Night Wear', shareText: 'Soft Satin & Cotton Printed Night Wear Set ₹640 https://www.zivame.com/printed-cotton-night-wear-set.html' },
  { id: 'clovia', name: 'Clovia', domain: 'clovia.com', categoryHint: 'Night Wear', shareText: 'Comfy Pyjama Night Suit Sleepwear Set ₹590 https://www.clovia.com/product/cotton-pyjama-nightwear-set/' },
  { id: 'limeroad', name: 'LimeRoad', domain: 'limeroad.com', categoryHint: 'Kurti', shareText: 'Jaipur Embroidered Ethnic Straight Kurti ₹580 https://www.limeroad.com/jaipur-embroidered-kurti-p19281' },
  { id: 'shopclues', name: 'ShopClues', domain: 'shopclues.com', categoryHint: 'Home & Kitchen', shareText: 'Portable USB Juicer Smoothie Jar ₹520 https://www.shopclues.com/portable-usb-juicer-smoothie-jar-15239.html' },
  { id: 'paytmmall', name: 'Paytm Mall', domain: 'paytmmall.com', categoryHint: 'Beauty', shareText: 'Syska Precision Beard Trimmer Kit ₹690 https://paytmmall.com/syska-beard-trimmer-kit-pdp' },
  { id: 'decathlon', name: 'Decathlon', domain: 'decathlon.in', categoryHint: 'Fashion', shareText: 'Kalenji Breathable Running Sneakers ₹1290 https://www.decathlon.in/p/855912/kalenji-running-sneakers' },
  { id: 'nike', name: 'Nike', domain: 'nike.com', categoryHint: 'Fashion', shareText: 'StrideLite Running Knit Trainers ₹2490 https://www.nike.com/in/t/stridelite-running-knit-sneakers/dx123' },
  { id: 'puma', name: 'Puma', domain: 'puma.com', categoryHint: 'Winter', shareText: 'Puma Fleece Zip Winter Hoodie Jacket ₹1350 https://in.puma.com/in/en/pd/winter-fleece-hoodie/079123' },
  { id: 'zara', name: 'Zara', domain: 'zara.com', categoryHint: 'Women', shareText: 'Women Floral Belted Midi Dress Red ₹1690 https://www.zara.com/in/en/women-floral-midi-dress-p06123.html' },
  { id: 'hm', name: 'H&M', domain: 'hm.com', categoryHint: 'Jeans', shareText: 'Slim Fit Mid-Rise Stretch Blue Jeans ₹899 https://www2.hm.com/en_in/slim-fit-blue-jeans-109283.html' },
  { id: 'nykaafashion', name: 'Nykaa Fashion', domain: 'nykaafashion.com', categoryHint: 'Artificial', shareText: 'Royal Kundan Gold-Plated Necklace Earring Set ₹550 https://www.nykaafashion.com/kundan-gold-necklace-jhumka-set/p/9921' },
  { id: 'pharmeasy', name: 'PharmEasy', domain: 'pharmeasy.in', categoryHint: 'Beauty', shareText: 'Cetaphil Hydrating Facial Serum ₹495 https://pharmeasy.in/health-care/products/hydrating-facial-serum-2910' },
  { id: 'tata1mg', name: 'Tata 1mg', domain: '1mg.com', categoryHint: 'Beauty', shareText: 'Minimalist Niacinamide Skincare Serum ₹510 https://www.1mg.com/otc/niacinamide-skincare-serum-otc7129' },
  { id: 'sugar', name: 'SUGAR Cosmetics', domain: 'sugarcosmetics.com', categoryHint: 'Beauty', shareText: 'Citrus Got Real Vitamin C Serum ₹475 https://in.sugarcosmetics.com/products/vitamin-c-glow-serum' },
  { id: 'beardo', name: 'Beardo', domain: 'beardo.in', categoryHint: 'Beauty', shareText: 'Beardo Titanium Grooming Trimmer ₹840 https://beardo.in/products/titanium-grooming-trimmer' },
  { id: 'ustraa', name: 'Ustraa', domain: 'ustraa.com', categoryHint: 'Beauty', shareText: 'Ustraa Chrome Lithium Beard Trimmer ₹920 https://www.ustraa.com/chrome-beard-trimmer/p' },
  { id: 'alibaba', name: 'Alibaba', domain: 'alibaba.com', categoryHint: 'Electronics', shareText: 'Wholesale ANC Wireless Earbuds Factory ₹460 https://www.alibaba.com/product-detail/wholesale-anc-wireless-earbuds_160091.html' },
  { id: 'aliexpress', name: 'AliExpress', domain: 'aliexpress.com', categoryHint: 'Home & Kitchen', shareText: 'Touch Dimming Minimalist LED Lamp ₹590 https://www.aliexpress.com/item/1005006123/led-desk-lamp.html' },
  { id: 'ebay', name: 'eBay', domain: 'ebay.com', categoryHint: 'Shirt', shareText: 'Oxford Casual Checked Cotton Shirt M L XL ₹650 https://www.ebay.com/itm/oxford-casual-checked-shirt/2958123' },
  { id: 'etsy', name: 'Etsy', domain: 'etsy.com', categoryHint: 'Artificial', shareText: 'Handcrafted Gold-Plated Pearl Jhumka Necklace Set ₹720 https://www.etsy.com/in-en/listing/1492810/handcrafted-kundan-necklace' },
];

const NOISE_SEGMENTS = new Set([
  'dp', 'gp', 'product', 'products', 'proddetail', 'product-detail',
  'p', 'pd', 'pn', 'prn', 'prid', 'pvid', 's', 'item', 'itm',
  'wholesale', 'ref', 'store', 'in', 'en', 'en_in', 'in-en',
  'com', 'www', 'shop', 'buy', 'detail', 'details', 'listing',
  'otc', 'health-care', 'home-kitchen', 'casual-shoes', 'supplier',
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
      const cleaned = stripExternalStoreNames(
        bestSlug
          .replace(/\.(html|php|htm)$/i, '')
          .replace(/[-_]+/g, ' ')
          .replace(/\b\d{5,}\b/g, '')
          .replace(/\s+/g, ' ')
          .trim()
      );
      if (cleaned.length >= 4) {
        return toTitleCase(cleaned).slice(0, 140);
      }
    }

    const q =
      parsed.searchParams.get('keywords') ||
      parsed.searchParams.get('q') ||
      parsed.searchParams.get('title');
    if (q) {
      return toTitleCase(stripExternalStoreNames(q.replace(/[+_-]+/g, ' '))).slice(0, 140);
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

  working = stripExternalStoreNames(
    working
      .replace(/(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d{1,2})?/gi, ' ')
      .replace(
        /\b(check this out|check out|limited time deal|deal of the day|price|only|at just|at|buy now|shop now|order now|mrp|off|discount|link)\b[:\-–]*/gi,
        ' '
      )
  );

  const lines = working
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s\-–•*|]+|[\s\-–•*|]+$/g, '').trim())
    .filter((line) => line.length >= 4 && !/^https?:\/\//i.test(line));

  if (lines.length === 0) return '';

  const candidate = stripExternalStoreNames(lines[0].replace(/\s+/g, ' ').trim());
  return candidate.length >= 4 ? toTitleCase(candidate).slice(0, 140) : '';
}

function extractSizesFromText(
  text: string,
  category: Exclude<ProductCategory, 'All'>,
  title = ''
): string[] {
  const smartDefaults = getSmartSizeOptionsForProduct(category, title);
  const found: string[] = [];
  const sizeTokens = text.match(
    /\b(XXS|XS|S|M|L|XL|XXL|3XL|XXXL|28|30|32|34|36|38|40|UK\s*\d{1,2}|\d{1,3}\s*ml|\d\.\d\s*L|\d-\d\s*Y(?:ears?)?)\b/gi
  );
  if (sizeTokens) {
    for (const s of sizeTokens) {
      const clean = s.toUpperCase().replace(/\s+/g, ' ');
      if (!found.includes(clean)) found.push(clean);
    }
  }
  if (found.length >= 2) return found.slice(0, 6);
  return smartDefaults;
}

function extractColorsFromText(
  text: string,
  category: Exclude<ProductCategory, 'All'>
): string[] {
  if (
    category === 'Beauty' ||
    category === 'Grocery' ||
    /\b(medicine|tablet|capsule|syrup|ayurvedic|vitamin|supplement|serum|cream|lotion|shampoo|soap|perfume)\b/i.test(
      text
    )
  ) {
    return [];
  }
  const colorKeywords = [
    'Black', 'Navy', 'Blue', 'Orange', 'Red', 'Pink', 'Rose',
    'Green', 'Emerald', 'Yellow', 'Gold', 'Silver', 'White',
    'Purple', 'Violet', 'Grey', 'Brown', 'Maroon', 'Teal', 'Beige',
  ];
  const lower = text.toLowerCase();
  const matched = colorKeywords.filter((c) => lower.includes(c.toLowerCase()));
  const defaults = getDefaultVariantsForCategory(category, text).colors;
  const merged = Array.from(new Set([...matched, ...defaults]));
  return merged.slice(0, 4);
}

export function detectCategoryAndImage(text: string): {
  category: Exclude<ProductCategory, 'All'>;
  image: string;
} {
  const lower = text.toLowerCase();

  if (/\b(mobile|smartphone|phone|iphone|samsung|redmi|realme|oneplus|vivo|oppo|poco|laptop|macbook|notebook|ipad|tablet|thinkpad)\b/.test(lower)) {
    return { category: 'Mobile & Laptops', image: 'svg:watch' };
  }
  if (/\b(grocery|atta|rice|dal|oil|ghee|sugar|tea|coffee|spice|masala|biscuit|noodle|almond|dry fruit|pantry|flour)\b/.test(lower)) {
    return { category: 'Grocery', image: 'svg:organizer' };
  }
  if (/\b(earbud|earphone|headphone|airdopes|rockerz|boat|bluetooth|anc|tws|speaker|charger|powerbank|cable|mouse|keyboard|gadget|electronic|fan|iron|tv)\b/.test(lower)) {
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
  if (/\b(serum|vitamin|niacinamide|cream|facewash|sunscreen|beauty|skin|lipstick|moisturizer|perfume|shampoo|hair oil|nykaa|purplle|mamaearth|cetaphil)\b/.test(lower)) {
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
  let finalTitle = stripExternalStoreNames(
    textTitle.length >= 5 && textTitle.split(/\s+/).length >= 2
      ? textTitle
      : urlTitle || textTitle || 'Trending Signature Collection Product'
  );

  const combinedSignal = `${finalTitle} ${extractedUrl} ${input}`;
  const detected = detectCategoryAndImage(combinedSignal);
  if (
    !finalTitle ||
    finalTitle.toLowerCase() === detected.category.toLowerCase() ||
    finalTitle.split(/\s+/).length < 2
  ) {
    finalTitle =
      urlTitle && urlTitle.split(/\s+/).length >= 2
        ? urlTitle
        : `Premium ${detected.category} Signature Collection`;
  }

  const platform = extractedUrl ? detectPlatform(extractedUrl) : 'Share Text';
  const sizes = extractSizesFromText(combinedSignal, detected.category, finalTitle);
  const colors = extractColorsFromText(combinedSignal, detected.category);
  const images = ensureFourProductImages(detected.image, [], detected.image);

  const priceWith44 =
    extractedPrice && extractedPrice > 0
      ? Math.round(extractedPrice * 1.44)
      : null;

  const prose = `${finalTitle} is carefully designed for everyday comfort, reliable performance, and modern styling in our ${detected.category} collection. Crafted with durable quality materials and neat finishing, it is available in ${sizes.join(', ')} size options and ${colors.join(', ')} colour tones. Ideal for regular wear, gifting, and daily household convenience with easy maintenance. Backed by 25%–40% Extra Discount by This App, Cash on Delivery, 7 Days Easy Return Policy, Superfast Refund, and 24x7 Customer Support.`;

  return {
    title: finalTitle,
    category: detected.category,
    raw_source_price: extractedPrice,
    supplier_base_price: priceWith44,
    markup_44_applied: Boolean(priceWith44),
    product_link: extractedUrl,
    suggested_image_url: detected.image,
    images,
    sizes,
    colors,
    prose,
    source_platform: platform,
  };
}

export interface ProxyScrapedData {
  fetchedOk: boolean;
  title: string;
  description: string;
  price: number | null;
  discountPercent: number | null;
  images: string[];
  sizes: string[];
  colors: string[];
}

function decodeHtml(str: string): string {
  const txt = document.createElement('textarea');
  txt.innerHTML = str;
  return txt.value.trim();
}

function isGoodImageCandidate(url: string): boolean {
  const lower = url.toLowerCase();
  if (!/^https?:\/\//i.test(lower)) return false;
  if (
    /\b(logo|icon|favicon|sprite|pixel|spacer|badge|avatar|1x1|transparent)\b/.test(
      lower
    )
  ) {
    return false;
  }
  if (lower.endsWith('.svg') || lower.endsWith('.ico')) return false;
  return true;
}

/**
 * 100% Free Client-Side HTML & OpenGraph Scraper using api.allorigins.win CORS proxy
 */
export async function fetchAndExtractViaCorsProxy(
  targetUrl: string
): Promise<ProxyScrapedData> {
  const empty: ProxyScrapedData = {
    fetchedOk: false,
    title: '',
    description: '',
    price: null,
    discountPercent: null,
    images: [],
    sizes: [],
    colors: [],
  };
  if (!/^https?:\/\//i.test(targetUrl)) return empty;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(
      targetUrl
    )}`;
    const resp = await fetch(proxyUrl, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!resp.ok) return empty;

    const payload = (await resp.json()) as { contents?: string };
    const html = payload.contents || '';
    if (!html || html.length < 200) return empty;

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    const ogTitle =
      doc.querySelector('meta[property="og:title"]')?.getAttribute('content') ||
      doc.querySelector('meta[name="twitter:title"]')?.getAttribute('content') ||
      doc.querySelector('title')?.textContent ||
      '';
    let title = stripExternalStoreNames(decodeHtml(ogTitle)).slice(0, 160);

    const ogDesc =
      doc
        .querySelector('meta[property="og:description"]')
        ?.getAttribute('content') ||
      doc.querySelector('meta[name="description"]')?.getAttribute('content') ||
      '';
    let description = stripExternalStoreNames(decodeHtml(ogDesc)).slice(0, 1200);

    let price: number | null = null;
    const priceMeta =
      doc
        .querySelector('meta[property="product:price:amount"]')
        ?.getAttribute('content') ||
      doc
        .querySelector('meta[property="og:price:amount"]')
        ?.getAttribute('content') ||
      '';
    if (priceMeta) {
      const n = Math.round(Number(priceMeta.replace(/,/g, '')));
      if (Number.isFinite(n) && n > 10 && n < 500000) price = n;
    }

    const images = new Set<string>();
    const sizes = new Set<string>();
    const colors = new Set<string>();

    // OpenGraph & Twitter images
    doc
      .querySelectorAll(
        'meta[property="og:image"], meta[property="og:image:secure_url"], meta[name="twitter:image"]'
      )
      .forEach((m) => {
        const val = m.getAttribute('content');
        if (val) {
          try {
            const abs = new URL(val, targetUrl).toString();
            if (isGoodImageCandidate(abs)) images.add(abs);
          } catch {
            // ignore
          }
        }
      });

    // JSON-LD Product data
    doc.querySelectorAll('script[type="application/ld+json"]').forEach((sc) => {
      try {
        const parsed = JSON.parse(sc.textContent || '');
        const items = Array.isArray(parsed) ? parsed : [parsed];
        for (const item of items) {
          if (item && (item['@type'] === 'Product' || item.name)) {
            if (typeof item.name === 'string' && item.name.length > 3) {
              title = item.name.trim();
            }
            if (
              typeof item.description === 'string' &&
              item.description.length > 10
            ) {
              description = item.description.trim();
            }
            if (item.color) {
              const cols = Array.isArray(item.color) ? item.color : [item.color];
              cols.forEach((c: unknown) => typeof c === 'string' && colors.add(c.trim()));
            }
            if (item.size) {
              const szs = Array.isArray(item.size) ? item.size : [item.size];
              szs.forEach((s: unknown) => typeof s === 'string' && sizes.add(s.trim()));
            }
            if (item.image) {
              const imgs = Array.isArray(item.image) ? item.image : [item.image];
              for (const im of imgs) {
                const rawIm = typeof im === 'string' ? im : im?.url;
                if (typeof rawIm === 'string') {
                  try {
                    const abs = new URL(rawIm, targetUrl).toString();
                    if (isGoodImageCandidate(abs)) images.add(abs);
                  } catch {
                    // ignore
                  }
                }
              }
            }
            const offerPrice = item.offers?.price || item.offers?.[0]?.price;
            if (offerPrice && !price) {
              const n = Math.round(Number(String(offerPrice).replace(/,/g, '')));
              if (Number.isFinite(n) && n > 10 && n < 500000) price = n;
            }
          }
        }
      } catch {
        // ignore invalid JSON-LD
      }
    });

    // Fallback price & discount regex in HTML
    if (!price) {
      const m = html.match(/(?:₹|&#8377;|"price"\s*:\s*"?)(\d[\d,]{1,6})/);
      if (m?.[1]) {
        const n = Math.round(Number(m[1].replace(/,/g, '')));
        if (Number.isFinite(n) && n > 10 && n < 500000) price = n;
      }
    }
    let discountPercent: number | null = null;
    const discMatch = html.match(/(\d{1,2})\s*%\s*off/i);
    if (discMatch?.[1]) {
      const d = Number(discMatch[1]);
      if (d > 0 && d <= 90) discountPercent = d;
    }

    // Collect product <img> tags
    doc.querySelectorAll('img').forEach((img) => {
      if (images.size >= 8) return;
      const src =
        img.getAttribute('data-old-hires') ||
        img.getAttribute('data-src') ||
        img.getAttribute('src') ||
        '';
      if (src) {
        try {
          const abs = new URL(src, targetUrl).toString();
          if (
            isGoodImageCandidate(abs) &&
            (/\.(jpe?g|png|webp|avif)/i.test(abs) ||
              /rukminim|m\.media-amazon|meesho|myntassets|ajio|nykaa|cdn/i.test(
                abs
              ))
          ) {
            images.add(abs);
          }
        } catch {
          // ignore
        }
      }
    });

    const isBlockedPage =
      /robot|captcha|access denied|attention required|just a moment|page not found|404/i.test(
        title
      ) ||
      /^(?:amazon\.in|amazon\.com|flipkart\.com|flipkart|meesho|myntra|ajio|nykaa|snapdeal|shopsy|jiomart|tatacliq)$/i.test(
        title.trim()
      );

    return {
      fetchedOk: !isBlockedPage && (Boolean(title) || images.size > 0),
      title: isBlockedPage ? '' : stripExternalStoreNames(title),
      description: stripExternalStoreNames(description),
      price,
      discountPercent,
      images: Array.from(images).slice(0, 6),
      sizes: Array.from(sizes).slice(0, 6),
      colors: Array.from(colors).slice(0, 6),
    };
  } catch {
    return empty;
  }
}
