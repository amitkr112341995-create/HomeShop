import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_CATEGORIES = [
  'Kids',
  'Men',
  'Women',
  'Winter',
  'Grocery',
  'Electronics',
  'Mobile & Laptops',
  'Fashion',
  'Artificial',
  'Jeans',
  'Shirt',
  'Night Wear',
  'Kurti',
  'Home & Kitchen',
  'Daily Essentials',
  'Beauty',
] as const;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .trim();
}

function resolveUrl(candidate: string, baseUrl: string): string {
  try {
    const clean = candidate.replace(/\\u002F/gi, '/').replace(/\\\//g, '/').trim();
    if (!clean || clean.startsWith('data:') || clean.startsWith('javascript:')) return '';
    const abs = new URL(clean, baseUrl).toString();
    if (!/^https?:\/\//i.test(abs)) return '';
    return abs;
  } catch {
    return '';
  }
}

function isLikelyProductImage(url: string): boolean {
  const lower = url.toLowerCase();
  if (!/^https?:\/\//i.test(lower)) return false;
  if (
    /\b(logo|icon|favicon|sprite|pixel|spacer|badge|avatar|banner-ad|ads|transparent|1x1|svg|cartoon|clipart|drawing)\b/.test(
      lower
    )
  ) {
    return false;
  }
  if (lower.endsWith('.svg') || lower.endsWith('.ico')) return false;
  return (
    /\.(jpe?g|png|webp|avif)(\?|$|#)/i.test(lower) ||
    /images|img|media|cdn|rukminim|m\.media-amazon|assets|openverse|wikimedia/i.test(
      lower
    )
  );
}

const EXTERNAL_STORE_PATTERNS = [
  /\b(?:on|at|from|via|buy\s+on|shop\s+at|available\s+on)\s+(?:amazon(?:\.in|\.com)?|flipkart(?:\.com)?|meesho(?:\.com)?|myntra(?:\.com)?|ajio(?:\.com)?|nykaa(?:\.com|fashion)?|snapdeal(?:\.com)?|shopsy(?:\.in)?|jiomart(?:\.com)?|tatacliq(?:\.com)?|firstcry(?:\.com)?|bigbasket(?:\.com)?|blinkit(?:\.com)?|zepto(?:now)?(?:\.com)?|swiggy\s*instamart|instamart|indiamart(?:\.com)?|tradeindia(?:\.com)?|glowroad(?:\.com)?|udaan(?:\.com)?|purplle(?:\.com)?|croma(?:\.com)?|reliance\s*digital|vijay\s*sales|pepperfry(?:\.com)?|urban\s*ladder|hopscotch(?:\.in)?|bewakoof(?:\.com)?|lenskart(?:\.com)?|zivame(?:\.com)?|clovia(?:\.com)?|limeroad(?:\.com)?|shopclues(?:\.com)?|paytm\s*mall|decathlon(?:\.in)?|pharmeasy(?:\.in)?|1mg(?:\.com)?|alibaba(?:\.com)?|aliexpress(?:\.com)?|ebay(?:\.com)?|etsy(?:\.com)?|amazon\s*fresh|flipkart\s*grocery)\b/gi,
  /\b(?:amazon\.in|amazon\.com|amazon|flipkart\.com|flipkart|meesho\.com|meesho|myntra\.com|myntra|ajio\.com|ajio|nykaa(?:fashion)?\.com|nykaa|snapdeal\.com|snapdeal|shopsy\.in|shopsy|jiomart\.com|jiomart|tatacliq\.com|tatacliq|firstcry\.com|firstcry|bigbasket\.com|bigbasket|blinkit\.com|blinkit|zeptonow\.com|zepto|instamart|indiamart\.com|indiamart|tradeindia\.com|tradeindia|glowroad\.com|glowroad|udaan\.com|udaan|purplle\.com|purplle|shopclues\.com|shopclues|paytmmall\.com|paytmmall|alibaba\.com|alibaba|aliexpress\.com|aliexpress|ebay\.com|ebay|etsy\.com|etsy|limeroad|hopscotch|bewakoof)\b/gi,
  /\b(?:online\s+shopping\s+india|best\s+prices\s+in\s+india|buy\s+online\s+in\s+india)\b/gi,
];

function stripExternalStoreNamesServer(text: string): string {
  let clean = String(text || '');
  for (const rx of EXTERNAL_STORE_PATTERNS) {
    clean = clean.replace(rx, ' ');
  }
  return clean
    .replace(/^[\s\-:|–—•,/]+|[\s\-:|–—•,/]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\(\s*\)/g, '')
    .trim();
}

function getSmartSizesServer(category: string, title: string): string[] {
  const signal = `${category} ${title}`.toLowerCase();
  if (/\b(shoe|sneaker|slipper|sandal|chappal|loafer|boot|heel|footwear|trainer|crocs|jutti|flip\s*flop)\b/.test(signal)) {
    return ['UK 5 (39)', 'UK 6 (40)', 'UK 7 (41)', 'UK 8 (42)', 'UK 9 (43)', 'UK 10 (44)'];
  }
  if (category === 'Kids' || /\b(kid|kids|baby|child|children|toddler|boy|girl|frock|romper)\b/.test(signal)) {
    return ['1-2 Years', '2-3 Years', '4-5 Years', '6-7 Years', '8-9 Years', '10-12 Years'];
  }
  if (category === 'Jeans' || /\b(jeans|denim|trouser|chinos)\b/.test(signal)) {
    return ['28', '30', '32', '34', '36', '38', '40'];
  }
  if (['Men', 'Women', 'Shirt', 'Kurti', 'Night Wear', 'Winter', 'Fashion'].includes(category)) {
    return ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
  }
  if (category === 'Artificial') {
    return ['Free Size', 'Adjustable Fit'];
  }
  if (category === 'Grocery') {
    return ['250g', '500g', '1 Kg', '2 Kg', '5 Kg Pack'];
  }
  if (category === 'Beauty') {
    return ['30 ml', '50 ml', '100 ml', '200 ml'];
  }
  if (category === 'Mobile & Laptops') {
    return ['64 GB', '128 GB', '256 GB', '512 GB SSD'];
  }
  if (category === 'Electronics') {
    return ['Standard Edition', 'Pro Edition'];
  }
  return ['Small (Compact)', 'Standard (Medium)', 'Large (Family Size)'];
}

function extractTitleFromUrlServer(rawUrl: string): string {
  if (!/^https?:\/\//i.test(rawUrl)) return '';
  try {
    const parsed = new URL(rawUrl);
    const ignore = new Set([
      'dp', 'gp', 'product', 'products', 'proddetail', 'product-detail',
      'p', 'pd', 'pn', 'prn', 'prid', 'pvid', 's', 'item', 'itm',
      'wholesale', 'ref', 'store', 'in', 'en', 'en_in', 'in-en',
      'com', 'www', 'shop', 'buy', 'detail', 'details', 'listing',
      'mens', 'womens', 'kids', 'clothing', 'fashion', 'electronics',
    ]);
    const segments = parsed.pathname
      .split('/')
      .map((s) => decodeURIComponent(s).trim())
      .filter(Boolean)
      .filter((seg) => {
        const lower = seg.toLowerCase();
        if (ignore.has(lower)) return false;
        if (/^b0[a-z0-9]{8}$/i.test(seg)) return false;
        if (/^itm[a-z0-9]+$/i.test(seg)) return false;
        if (/^p-mp\d+$/i.test(seg)) return false;
        if (/^\d+$/.test(seg)) return false;
        if (/^[a-z0-9]{4,10}$/i.test(seg) && !seg.includes('-')) return false;
        return seg.includes('-') || seg.includes('_') || seg.length >= 6;
      });
    const best = segments.sort((a, b) => b.length - a.length)[0];
    if (best) {
      const cleaned = stripExternalStoreNamesServer(
        best
          .replace(/\.(html|php|htm)$/i, '')
          .replace(/[-_]+/g, ' ')
          .replace(/\b\d{5,}\b/g, '')
          .replace(/\s+/g, ' ')
          .trim()
      );
      if (cleaned.length >= 4) {
        return cleaned
          .split(/\s+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ')
          .slice(0, 140);
      }
    }
    const q =
      parsed.searchParams.get('k') ||
      parsed.searchParams.get('q') ||
      parsed.searchParams.get('keywords') ||
      parsed.searchParams.get('title');
    if (q) {
      return stripExternalStoreNamesServer(q.replace(/[+_-]+/g, ' ')).slice(0, 140);
    }
  } catch {
    // ignore malformed url
  }
  return '';
}

interface ScrapedPageData {
  fetchedOk: boolean;
  pageTitle: string;
  description: string;
  price: number | null;
  discountPercent: number | null;
  images: string[];
  sizes: string[];
  colors: string[];
  rawTextSnippet: string;
}

function parseHtmlString(html: string, targetUrl: string): ScrapedPageData {
  const images = new Set<string>();
  const sizes = new Set<string>();
  const colors = new Set<string>();

  const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  let pageTitle = titleTagMatch ? decodeHtmlEntities(titleTagMatch[1]) : '';

  const ogTitleMatch =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  if (ogTitleMatch?.[1]) {
    pageTitle = decodeHtmlEntities(ogTitleMatch[1]);
  }

  const blocked =
    /robot|captcha|access denied|attention required|just a moment|cloudflare|page not found|404|oops/i.test(
      pageTitle
    ) ||
    /^(?:amazon\.in|amazon\.com|flipkart\.com|flipkart|meesho|myntra|ajio|nykaa|snapdeal|shopsy|jiomart|tatacliq)$/i.test(
      pageTitle.trim()
    );
  if (blocked) {
    pageTitle = '';
  }

  const ogDescMatch =
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
  let description = ogDescMatch?.[1] ? decodeHtmlEntities(ogDescMatch[1]) : '';

  const metaPriceMatch =
    html.match(/<meta[^>]+property=["'](?:product:price:amount|og:price:amount)["'][^>]+content=["']([\d,.]+)["']/i) ||
    html.match(/"price"\s*:\s*"?([\d,.]+)"?/i) ||
    html.match(/(?:₹|&#8377;)\s*([\d,]{2,6})/);
  let price: number | null = null;
  if (metaPriceMatch?.[1]) {
    const n = Math.round(Number(metaPriceMatch[1].replace(/,/g, '')));
    if (Number.isFinite(n) && n > 10 && n < 500000) {
      price = n;
    }
  }

  let discountPercent: number | null = null;
  const discMatch = html.match(/(\d{1,2})\s*%\s*off/i);
  if (discMatch?.[1]) {
    const d = Number(discMatch[1]);
    if (d > 0 && d <= 90) discountPercent = d;
  }

  const metaImgMatches = html.matchAll(
    /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image|og:image:secure_url)["'][^>]+content=["']([^"']+)["']/gi
  );
  for (const m of metaImgMatches) {
    const abs = resolveUrl(m[1], targetUrl);
    if (abs && isLikelyProductImage(abs)) images.add(abs);
  }

  const ldJsonMatches = html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  for (const m of ldJsonMatches) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (item && (item['@type'] === 'Product' || item.name)) {
          if (typeof item.name === 'string' && item.name.length > 3) {
            pageTitle = item.name;
          }
          if (typeof item.description === 'string' && item.description.length > 10) {
            description = item.description;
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
              const imUrl = typeof im === 'string' ? im : im?.url;
              if (typeof imUrl === 'string') {
                const abs = resolveUrl(imUrl, targetUrl);
                if (abs && isLikelyProductImage(abs)) images.add(abs);
              }
            }
          }
          const offerPrice = item.offers?.price || item.offers?.[0]?.price;
          if (offerPrice && !price) {
            const n = Math.round(Number(String(offerPrice).replace(/,/g, '')));
            if (Number.isFinite(n) && n > 10) price = n;
          }
        }
      }
    } catch {
      // Ignore invalid JSON-LD
    }
  }

  const imgMatches = html.matchAll(
    /<img[^>]+(?:src|data-src|data-old-hires)=["']([^"']+)["']/gi
  );
  for (const m of imgMatches) {
    if (images.size >= 8) break;
    const abs = resolveUrl(m[1], targetUrl);
    if (abs && isLikelyProductImage(abs)) {
      images.add(abs);
    }
  }

  const hiResMatches = html.matchAll(
    /"(?:hiRes|large|mainUrl|imageUrl)"\s*:\s*"(https?:[^"]+)"/gi
  );
  for (const m of hiResMatches) {
    if (images.size >= 8) break;
    const abs = resolveUrl(m[1], targetUrl);
    if (abs && isLikelyProductImage(abs)) {
      images.add(abs);
    }
  }

  const strippedText = decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
  ).slice(0, 3500);

  const cleanTitle = stripExternalStoreNamesServer(pageTitle);
  const cleanDescription = stripExternalStoreNamesServer(description);

  return {
    fetchedOk: !blocked && (Boolean(cleanTitle) || images.size > 0),
    pageTitle: cleanTitle.slice(0, 160),
    description: cleanDescription.slice(0, 1200),
    price,
    discountPercent,
    images: Array.from(images).slice(0, 6),
    sizes: Array.from(sizes).slice(0, 6),
    colors: Array.from(colors).slice(0, 6),
    rawTextSnippet: stripExternalStoreNamesServer(strippedText),
  };
}

async function scrapeProductPage(targetUrl: string): Promise<ScrapedPageData> {
  const empty: ScrapedPageData = {
    fetchedOk: false,
    pageTitle: '',
    description: '',
    price: null,
    discountPercent: null,
    images: [],
    sizes: [],
    colors: [],
    rawTextSnippet: '',
  };

  if (!/^https?:\/\//i.test(targetUrl)) return empty;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5500);
    const resp = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-IN,en;q=0.9,hi;q=0.8',
      },
    });
    clearTimeout(timeout);

    if (resp.ok) {
      const html = (await resp.text()).slice(0, 350000);
      const parsed = parseHtmlString(html, targetUrl);
      if (parsed.fetchedOk) return parsed;
    }
  } catch {
    // Fall through to free CORS proxy fallback
  }

  // Fallback via api.allorigins.win free proxy
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(
      targetUrl
    )}`;
    const resp = await fetch(proxyUrl, { signal: controller.signal });
    clearTimeout(timeout);
    if (resp.ok) {
      const data = (await resp.json()) as { contents?: string };
      if (data.contents && data.contents.length > 200) {
        return parseHtmlString(data.contents.slice(0, 350000), targetUrl);
      }
    }
  } catch {
    // Return empty cleanly
  }

  return empty;
}

async function queryOpenversePhotos(query: string): Promise<string[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
      query
    )}&page_size=6`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'HomeShopApp/1.0' },
    });
    clearTimeout(timer);
    if (!resp.ok) return [];
    const json = (await resp.json()) as {
      results?: Array<{ thumbnail?: string; url?: string }>;
    };
    const out: string[] = [];
    for (const item of json.results || []) {
      const imgUrl = item.thumbnail || item.url || '';
      if (
        imgUrl.startsWith('https://') &&
        !/\.(svg|ico)(\?|$)/i.test(imgUrl)
      ) {
        out.push(imgUrl);
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function queryWikimediaPhotos(query: string): Promise<string[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|mime&format=json&origin=*&gsrsearch=${encodeURIComponent(
      query
    )}`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'HomeShopApp/1.0' },
    });
    clearTimeout(timer);
    if (!resp.ok) return [];
    const json = (await resp.json()) as {
      query?: {
        pages?: Record<
          string,
          { imageinfo?: Array<{ url?: string; mime?: string }> }
        >;
      };
    };
    const pages = Object.values(json.query?.pages || {});
    const out: string[] = [];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      const imgUrl = info?.url || '';
      const mime = (info?.mime || '').toLowerCase();
      if (
        imgUrl.startsWith('https://') &&
        (mime.includes('jpeg') || mime.includes('png') || mime.includes('webp')) &&
        !/\.(svg|ico|pdf|ogv|webm)(\?|$)/i.test(imgUrl)
      ) {
        out.push(imgUrl);
      }
    }
    return out;
  } catch {
    return [];
  }
}

function buildSearchTermsFromTitle(title: string, category: string): string[] {
  const stopWords = new Set([
    'with', 'and', 'for', 'the', 'set', 'pack', 'new', 'best', 'only', 'item',
    'wholesale', 'trending', 'product', 'homeshop', 'inches', 'inch', 'combo',
  ]);
  const words = (title || '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !stopWords.has(w.toLowerCase()));

  const primary = words.slice(0, 3).join(' ');
  const fallbackCat = category === 'Artificial' ? 'indian gold jewelry necklace' : `${category} product`;
  return Array.from(
    new Set([primary, words.slice(0, 2).join(' '), fallbackCat].filter(Boolean))
  );
}

async function fetchRealProductPhotos(
  ai: GoogleGenAI | null,
  title: string,
  category: string,
  colors: string[],
  count: number,
  aiQueries?: string[]
): Promise<{ generated: string[]; paidKeyRequired: boolean }> {
  const targetCount = Math.min(4, Math.max(1, count));
  const queries: string[] = [...(aiQueries || [])];

  if (queries.length === 0 && ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Return 2 concise English photographic search queries (2-4 words each) to find real product photos of "${title}" (Category: ${category}, Color: ${colors[0] || ''}). No brand spam, just clear visual product keywords.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              queries: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['queries'],
          },
        },
      });
      if (response.text) {
        const parsed = JSON.parse(response.text) as { queries?: string[] };
        if (Array.isArray(parsed.queries)) {
          queries.push(...parsed.queries.filter((q) => typeof q === 'string' && q.trim()));
        }
      }
    } catch {
      // Fallback to keyword queries below
    }
  }

  queries.push(...buildSearchTermsFromTitle(title, category));
  const uniqueQueries = Array.from(new Set(queries.map((q) => q.trim()).filter(Boolean))).slice(0, 3);

  const collected = new Set<string>();
  for (const q of uniqueQueries) {
    if (collected.size >= targetCount) break;
    const [ovPhotos, wmPhotos] = await Promise.all([
      queryOpenversePhotos(q),
      queryWikimediaPhotos(q),
    ]);
    for (const u of [...ovPhotos, ...wmPhotos]) {
      collected.add(u);
      if (collected.size >= targetCount) break;
    }
  }

  // If still fewer than targetCount, do a broad category real photo query
  if (collected.size < targetCount) {
    const broad = category === 'Kids'
      ? 'kids clothing fashion'
      : category === 'Grocery'
      ? 'spices rice grocery'
      : category === 'Mobile & Laptops'
      ? 'smartphone laptop'
      : category;
    const more = await queryOpenversePhotos(broad);
    for (const u of more) {
      collected.add(u);
      if (collected.size >= targetCount) break;
    }
  }

  return {
    generated: Array.from(collected).slice(0, targetCount),
    paidKeyRequired: false,
  };
}

// Shared persistent multi-device store (products, orders, settings)
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'homeshop-db.json');

interface StoreDbShape {
  catalogVersion: number;
  products: Record<string, unknown>[];
  orders: Record<string, unknown>[];
  settings: Record<string, unknown> | null;
}

function loadStoreDb(): StoreDbShape {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreDbShape>;
      return {
        catalogVersion:
          typeof parsed.catalogVersion === 'number' ? parsed.catalogVersion : Date.now(),
        products: Array.isArray(parsed.products) ? parsed.products : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : null,
      };
    }
  } catch (err) {
    console.warn('Could not read store DB file, initializing fresh:', err);
  }
  return {
    catalogVersion: Date.now(),
    products: [],
    orders: [],
    settings: null,
  };
}

let storeDb: StoreDbShape = loadStoreDb();

function saveStoreDb(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(storeDb), 'utf8');
  } catch (err) {
    console.warn('Failed to persist store DB:', err);
  }
}

function bumpCatalogVersion(): void {
  storeDb.catalogVersion = Math.max(Date.now(), storeDb.catalogVersion + 1);
  saveStoreDb();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // Live Multi-Device Catalog & Orders Sync Endpoint (no cache)
  app.get('/api/store-sync', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const since = Number(req.query.since || 0);
    if (since > 0 && since === storeDb.catalogVersion) {
      res.json({
        ok: true,
        unchanged: true,
        catalogVersion: storeDb.catalogVersion,
      });
      return;
    }
    res.json({
      ok: true,
      unchanged: false,
      catalogVersion: storeDb.catalogVersion,
      products: storeDb.products,
      orders: storeDb.orders,
      settings: storeDb.settings,
    });
  });

  // Publish single product or bulk XLS/CSV products to shared backend catalog
  app.post('/api/products', (req, res) => {
    const body = req.body as {
      product?: Record<string, unknown>;
      products?: Record<string, unknown>[];
    };
    const incoming: Record<string, unknown>[] = [];
    if (body.product && typeof body.product === 'object') {
      incoming.push(body.product);
    }
    if (Array.isArray(body.products)) {
      for (const item of body.products) {
        if (item && typeof item === 'object') incoming.push(item);
      }
    }
    if (incoming.length === 0) {
      res.status(400).json({ error: 'No valid products supplied.' });
      return;
    }

    const existingIds = new Set(storeDb.products.map((p) => String(p.id || '')));
    const mergedNew: Record<string, unknown>[] = [];
    for (const item of incoming) {
      const id = String(item.id || `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
      if (!existingIds.has(id)) {
        existingIds.add(id);
        mergedNew.push({ ...item, id });
      }
    }
    if (mergedNew.length > 0) {
      storeDb.products = [...mergedNew, ...storeDb.products];
      bumpCatalogVersion();
    }
    res.json({
      ok: true,
      addedCount: mergedNew.length,
      catalogVersion: storeDb.catalogVersion,
      products: storeDb.products,
    });
  });

  app.delete('/api/products/:id', (req, res) => {
    const targetId = String(req.params.id || '');
    const before = storeDb.products.length;
    storeDb.products = storeDb.products.filter((p) => String(p.id || '') !== targetId);
    if (storeDb.products.length !== before) {
      bumpCatalogVersion();
    }
    res.json({
      ok: true,
      catalogVersion: storeDb.catalogVersion,
      products: storeDb.products,
    });
  });

  app.post('/api/orders', (req, res) => {
    const { order } = req.body as { order?: Record<string, unknown> };
    if (!order || typeof order !== 'object') {
      res.status(400).json({ error: 'Order payload required.' });
      return;
    }
    const orderId = String(order.id || '');
    if (!storeDb.orders.some((o) => String(o.id || '') === orderId)) {
      storeDb.orders = [order, ...storeDb.orders];
      const items = Array.isArray(order.items)
        ? (order.items as Array<{ productId?: string; quantity?: number }>)
        : [];
      for (const item of items) {
        if (!item.productId) continue;
        storeDb.products = storeDb.products.map((p) => {
          if (String(p.id || '') !== item.productId) return p;
          const currentStock = Number(p.stock_quantity || 0);
          return {
            ...p,
            stock_quantity: Math.max(0, currentStock - (Number(item.quantity) || 1)),
          };
        });
      }
      bumpCatalogVersion();
    }
    res.json({
      ok: true,
      catalogVersion: storeDb.catalogVersion,
      order,
    });
  });

  app.patch('/api/orders/:id/status', (req, res) => {
    const targetId = String(req.params.id || '');
    const { status } = req.body as { status?: string };
    if (!status) {
      res.status(400).json({ error: 'Status is required.' });
      return;
    }
    let updated = false;
    storeDb.orders = storeDb.orders.map((o) => {
      if (String(o.id || '') !== targetId) return o;
      updated = true;
      return { ...o, status, is_new_for_admin: false };
    });
    if (updated) {
      bumpCatalogVersion();
    }
    res.json({
      ok: true,
      catalogVersion: storeDb.catalogVersion,
    });
  });

  app.put('/api/admin-settings', (req, res) => {
    const { settings } = req.body as { settings?: Record<string, unknown> };
    if (!settings || typeof settings !== 'object') {
      res.status(400).json({ error: 'Settings payload required.' });
      return;
    }
    storeDb.settings = settings;
    bumpCatalogVersion();
    res.json({
      ok: true,
      catalogVersion: storeDb.catalogVersion,
      settings: storeDb.settings,
    });
  });

  // Sync product details (Title, Category, Sizes, Colors, Prose, Price, Discount, 4+ Real Photos)
  app.post('/api/sync-product', async (req, res) => {
    try {
      const {
        url = '',
        rawText = '',
        generateAiImages = true,
        clientScraped,
      } = req.body as {
        url?: string;
        rawText?: string;
        generateAiImages?: boolean;
        clientScraped?: {
          title?: string;
          description?: string;
          price?: number | null;
          discountPercent?: number | null;
          images?: string[];
          sizes?: string[];
          colors?: string[];
        };
      };

      const trimmedText = String(rawText || '').trim();
      const extractedUrlMatch = trimmedText.match(/https?:\/\/[^\s"'<>]+/i);
      const trimmedUrl =
        String(url || '').trim() ||
        (extractedUrlMatch ? extractedUrlMatch[0].replace(/[),.;]+$/, '') : '');

      if (!trimmedUrl && !trimmedText) {
        res.status(400).json({ error: 'Please provide a product link or share text.' });
        return;
      }

      const hasUsefulClientScrape = Boolean(
        clientScraped &&
          ((clientScraped.title && clientScraped.title.length > 3) ||
            (clientScraped.images && clientScraped.images.length > 0))
      );

      const scraped =
        trimmedUrl && !hasUsefulClientScrape
          ? await scrapeProductPage(trimmedUrl)
          : {
              fetchedOk: hasUsefulClientScrape,
              pageTitle: clientScraped?.title || '',
              description: clientScraped?.description || '',
              price: clientScraped?.price ?? null,
              discountPercent: clientScraped?.discountPercent ?? null,
              images: clientScraped?.images || [],
              sizes: clientScraped?.sizes || [],
              colors: clientScraped?.colors || [],
              rawTextSnippet: clientScraped?.description || '',
            };

      const urlFallbackTitle = trimmedUrl ? extractTitleFromUrlServer(trimmedUrl) : '';
      const ai = getGeminiClient();

      let title =
        stripExternalStoreNamesServer(
          scraped.pageTitle || clientScraped?.title || urlFallbackTitle || ''
        );
      const catSignal = `${title} ${trimmedUrl} ${trimmedText}`.toLowerCase();
      let category: string = 'Daily Essentials';
      if (/\b(mobile|smartphone|phone|iphone|samsung|redmi|realme|oneplus|laptop|macbook|tablet)\b/.test(catSignal)) {
        category = 'Mobile & Laptops';
      } else if (/\b(grocery|atta|rice|dal|oil|ghee|spice|masala|coffee|tea|pantry)\b/.test(catSignal)) {
        category = 'Grocery';
      } else if (/\b(winter|hoodie|sweater|sweatshirt|jacket|fleece|woolen)\b/.test(catSignal)) {
        category = 'Winter';
      } else if (/\b(earbud|headphone|bluetooth|smartwatch|watch|speaker|electronic)\b/.test(catSignal)) {
        category = 'Electronics';
      } else if (/\b(kid|kids|baby|boy|girl|toddler|frock)\b/.test(catSignal)) {
        category = 'Kids';
      } else if (/\b(jeans|denim|trouser|jogger)\b/.test(catSignal)) {
        category = 'Jeans';
      } else if (/\b(kurti|kurta|anarkali|ethnic|salwar)\b/.test(catSignal)) {
        category = 'Kurti';
      } else if (/\b(night|nightwear|pyjama|sleepwear)\b/.test(catSignal)) {
        category = 'Night Wear';
      } else if (/\b(artificial|jewel|necklace|jhumka|kundan|earring)\b/.test(catSignal)) {
        category = 'Artificial';
      } else if (/\b(shirt|t-shirt|tshirt)\b/.test(catSignal)) {
        category = 'Shirt';
      } else if (/\b(women|ladies|saree|dress|gown)\b/.test(catSignal)) {
        category = 'Women';
      } else if (/\b(men|mens|man|polo)\b/.test(catSignal)) {
        category = 'Men';
      } else if (/\b(kettle|lamp|blender|juicer|kitchen|mixer)\b/.test(catSignal)) {
        category = 'Home & Kitchen';
      } else if (/\b(serum|cream|trimmer|beauty|lipstick|shampoo)\b/.test(catSignal)) {
        category = 'Beauty';
      } else if (/\b(shoe|sneaker|slipper|sandal|chappal|bag|backpack|tote|fashion|sunglass)\b/.test(catSignal)) {
        category = 'Fashion';
      }
      const rawTextPriceMatch = trimmedText.match(
        /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i
      );
      const rawTextParsedPrice = rawTextPriceMatch
        ? Math.round(Number(rawTextPriceMatch[1].replace(/,/g, '')))
        : null;
      let price: number | null =
        scraped.price ??
        clientScraped?.price ??
        (rawTextParsedPrice && rawTextParsedPrice > 0 ? rawTextParsedPrice : null);
      let discountPercent: number | null =
        scraped.discountPercent ?? clientScraped?.discountPercent ?? null;
      let sizes: string[] =
        scraped.sizes.length > 0 ? scraped.sizes : clientScraped?.sizes || [];
      let colors: string[] =
        scraped.colors.length > 0 ? scraped.colors : clientScraped?.colors || [];
      let prose = stripExternalStoreNamesServer(
        scraped.description || clientScraped?.description || ''
      );
      let photoQueries: string[] = [];

      if (ai) {
        try {
          const prompt = [
            `Extract and enrich e-commerce product details from the URL and scraped page data below for HomeShop.`,
            `STRICT RULES:`,
            `1. "title" MUST be the FULL descriptive product title (6 to 14 words including product type, material/feature, fit/spec) — NEVER collapse the title to just the category name like "Shirt" or "Kids".`,
            `2. NEVER mention any external shopping site or app name (never write Amazon, Flipkart, Meesho, Myntra, Ajio, Nykaa, Snapdeal, Shopsy, etc.) anywhere in "title" or "prose".`,
            `3. "prose" MUST be a deep, detailed 4-5 sentence product description covering build quality, materials, dimensions/fit, daily usage benefits, care notes, Cash on Delivery, 7 Days Easy Return, and 15%-25% Extra Discount by This App.`,
            `4. "category" MUST strictly be one of: ${VALID_CATEGORIES.join(', ')}.`,
            `5. Choose category-realistic sizes: Kids in Years (e.g. 2-3 Years, 4-5 Years), Shoes/Slippers in UK numeric (UK 6, UK 7, UK 8), Adult clothes in S/M/L/XL/XXL, Jeans in 28/30/32/34/36, Beauty in ml, Grocery in g/Kg, Mobiles/Laptops in GB/SSD.`,
            `6. Provide realistic INR supplier price if missing and 2 concise English studio photo search queries in "photo_queries" (never cartoons).`,
            `URL: ${trimmedUrl || 'N/A'}`,
            `URL Slug Title Hint: ${urlFallbackTitle || 'N/A'}`,
            `User Share Text: ${stripExternalStoreNamesServer(trimmedText) || 'N/A'}`,
            `Scraped Title: ${scraped.pageTitle || clientScraped?.title || 'N/A'}`,
            `Scraped Description: ${scraped.description || clientScraped?.description || 'N/A'}`,
            `Scraped Price: ${price ?? 'N/A'}`,
            `Scraped Discount: ${discountPercent ?? 'N/A'}`,
            `Scraped Sizes: ${sizes.join(', ') || 'N/A'}`,
            `Scraped Colors: ${colors.join(', ') || 'N/A'}`,
            `Page Snippet: ${scraped.rawTextSnippet.slice(0, 1500) || 'N/A'}`,
          ].join('\n');

          const geminiRes = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  supplier_base_price: { type: Type.NUMBER },
                  discount_percent: { type: Type.NUMBER },
                  sizes: { type: Type.ARRAY, items: { type: Type.STRING } },
                  colors: { type: Type.ARRAY, items: { type: Type.STRING } },
                  prose: { type: Type.STRING },
                  photo_queries: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['title', 'category', 'sizes', 'colors', 'prose'],
              },
            },
          });

          const rawJson = geminiRes.text;
          if (rawJson) {
            const parsed = JSON.parse(rawJson);
            if (typeof parsed.title === 'string' && parsed.title.trim()) {
              const cleanedAiTitle = stripExternalStoreNamesServer(parsed.title);
              if (cleanedAiTitle.length >= 4) {
                title = cleanedAiTitle;
              }
            }
            if (
              typeof parsed.category === 'string' &&
              (VALID_CATEGORIES as readonly string[]).includes(parsed.category)
            ) {
              category = parsed.category;
            }
            if (
              typeof parsed.supplier_base_price === 'number' &&
              parsed.supplier_base_price > 0 &&
              !price
            ) {
              price = Math.round(parsed.supplier_base_price);
            }
            if (
              typeof parsed.discount_percent === 'number' &&
              parsed.discount_percent > 0 &&
              parsed.discount_percent <= 90
            ) {
              discountPercent = Math.round(parsed.discount_percent);
            }
            if (Array.isArray(parsed.sizes) && parsed.sizes.length > 0) {
              sizes = parsed.sizes
                .map((s: unknown) => String(s).trim())
                .filter(Boolean)
                .slice(0, 6);
            }
            if (Array.isArray(parsed.colors) && parsed.colors.length > 0) {
              colors = parsed.colors
                .map((c: unknown) => String(c).trim())
                .filter(Boolean)
                .slice(0, 6);
            }
            if (typeof parsed.prose === 'string' && parsed.prose.trim()) {
              prose = stripExternalStoreNamesServer(parsed.prose);
            }
            if (Array.isArray(parsed.photo_queries)) {
              photoQueries = parsed.photo_queries
                .map((q: unknown) => String(q).trim())
                .filter(Boolean)
                .slice(0, 3);
            }
          }
        } catch (aiErr) {
          console.warn('Gemini text extraction fallback:', aiErr);
        }
      }

      // Guard against title accidentally collapsing to just a bare category name
      const isTitleJustCategory =
        !title ||
        title.trim().toLowerCase() === category.toLowerCase() ||
        title.trim().split(/\s+/).length < 2;
      if (isTitleJustCategory) {
        if (urlFallbackTitle && urlFallbackTitle.split(/\s+/).length >= 2) {
          title = urlFallbackTitle;
        } else {
          title = `Premium ${category} Signature Collection Item`;
        }
      }
      title = stripExternalStoreNamesServer(title);

      if (sizes.length === 0) {
        sizes = getSmartSizesServer(category, title);
      }
      if (colors.length === 0) {
        colors = ['Royal Navy', 'Sunset Orange', 'Jet Black', 'Emerald'];
      }
      if (!prose || prose.length < 90) {
        prose = `${title} is crafted with reliable everyday materials and verified HomeShop quality inspection for long-lasting comfort and performance. Ideal for daily and festive use, this ${category} essential includes neat finishing, verified colour options (${colors.slice(0, 3).join(', ')}), and tailored sizing (${sizes.slice(0, 3).join(', ')}). Enjoy 15%–25% Extra Discount by This App along with Cash on Delivery, 7 Days Easy Return Policy, Superfast Refund, and 24x7 Customer Support.`;
      } else {
        prose = stripExternalStoreNamesServer(prose);
      }

      // Compute source price + 44% markup for external shopping site links
      const rawSourcePrice = price;
      const priceWith44Percent =
        rawSourcePrice && rawSourcePrice > 0
          ? Math.round(rawSourcePrice * 1.44)
          : null;

      const mergedScrapedImages = Array.from(
        new Set([...(clientScraped?.images || []), ...scraped.images])
      ).slice(0, 6);

      const finalImages = [...mergedScrapedImages];
      let aiGeneratedCount = 0;

      if (generateAiImages && finalImages.length < 4) {
        const missing = 4 - finalImages.length;
        const realPhotos = await fetchRealProductPhotos(
          ai,
          title,
          category,
          colors,
          missing,
          photoQueries
        );
        for (const pUrl of realPhotos.generated) {
          if (!finalImages.includes(pUrl)) {
            finalImages.push(pUrl);
          }
        }
        aiGeneratedCount = realPhotos.generated.length;
      }

      res.json({
        syncedFromServer: true,
        scrapedPage: scraped.fetchedOk || hasUsefulClientScrape,
        title,
        category,
        raw_source_price: rawSourcePrice,
        supplier_base_price: priceWith44Percent,
        markup_44_applied: Boolean(priceWith44Percent),
        discount_percent: discountPercent,
        sizes,
        colors,
        prose,
        images: finalImages,
        aiGeneratedCount,
        needsPaidKeyForAiImages: false,
      });
    } catch (error) {
      console.error('/api/sync-product error:', error);
      res.status(500).json({
        error: 'Unable to sync product link automatically.',
      });
    }
  });

  // Dedicated endpoint to fetch 4 real photographic product images (not cartoons)
  app.post('/api/generate-product-images', async (req, res) => {
    try {
      const {
        title = 'Trending Product',
        category = 'Daily Essentials',
        colors = ['Royal Navy', 'Sunset Orange'],
        count = 4,
      } = req.body as {
        title?: string;
        category?: string;
        colors?: string[];
        count?: number;
      };

      const ai = getGeminiClient();
      const result = await fetchRealProductPhotos(
        ai,
        title,
        category,
        colors,
        Math.min(4, Math.max(1, Number(count) || 4))
      );

      res.json({
        images: result.generated,
        paidKeyRequired: false,
      });
    } catch (error) {
      console.error('/api/generate-product-images error:', error);
      res.status(500).json({ error: 'Failed to generate product images.' });
    }
  });

  // Gemini Vision Endpoint: Analyze uploaded manual product photo -> auto-generate Full Title, Category, Deep Description, Smart Sizes, Colors & Price
  app.post('/api/analyze-product-image', async (req, res) => {
    try {
      const { imageDataUrl = '', hintCategory = '' } = req.body as {
        imageDataUrl?: string;
        hintCategory?: string;
      };

      if (!imageDataUrl || !imageDataUrl.startsWith('data:image/')) {
        res.status(400).json({ error: 'Valid base64 imageDataUrl is required.' });
        return;
      }

      const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) {
        res.status(400).json({ error: 'Invalid data URI image format.' });
        return;
      }
      const [, mimeType, base64Data] = match;

      const ai = getGeminiClient();
      const fallbackCat =
        (VALID_CATEGORIES as readonly string[]).includes(hintCategory)
          ? hintCategory
          : 'Fashion';

      if (!ai) {
        res.json({
          analyzedByAi: false,
          title: `Signature ${fallbackCat} Studio Collection Item`,
          category: fallbackCat,
          description: `Carefully inspected ${fallbackCat} item with durable finishing, attractive colour tones, and comfortable everyday design. Ready for fast dispatch with 15%–25% Extra Discount by This App, Cash on Delivery, 7 Days Easy Return Policy, Superfast Refund, and 24x7 Customer Support.`,
          sizes: getSmartSizesServer(fallbackCat, fallbackCat),
          colors: ['Royal Navy', 'Sunset Orange', 'Jet Black', 'Emerald'],
          estimated_price: 599,
        });
        return;
      }

      let parsed: Record<string, unknown> = {};
      let usedGemini = false;
      try {
        const visionPromise = ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
              {
                text: [
                  `Inspect this uploaded product photograph carefully for an Indian online shopping catalog (HomeShop).`,
                  `Generate accurate e-commerce listing fields:`,
                  `1. "title": FULL descriptive product title (6 to 14 words describing material, style, color, fit/product type — NEVER just a single category word).`,
                  `2. "category": MUST strictly be one of: ${VALID_CATEGORIES.join(', ')}.`,
                  `3. "description": Deep, rich 4-5 sentence product description detailing visible craftsmanship, material, styling/utility, care tips, fit guide, Cash on Delivery, 7 Days Easy Return, Superfast Refund, and 15%-25% Extra Discount by This App. NEVER mention Amazon, Flipkart, Meesho, Myntra, Ajio, or any external site.`,
                  `4. "sizes": Category-appropriate size list (Kids in Years like "2-3 Years", Shoes/Slippers in UK numeric like "UK 7 (41)", Adult clothes in S/M/L/XL/XXL, Jeans in 28/30/32/34/36, Beauty in ml, Grocery in g/Kg).`,
                  `5. "colors": Visible colour(s) + complementary options (2-4 values).`,
                  `6. "estimated_price": Realistic Indian retail price in INR (integer).`,
                ].join('\n'),
              },
            ],
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                category: { type: Type.STRING },
                description: { type: Type.STRING },
                sizes: { type: Type.ARRAY, items: { type: Type.STRING } },
                colors: { type: Type.ARRAY, items: { type: Type.STRING } },
                estimated_price: { type: Type.NUMBER },
              },
              required: ['title', 'category', 'description', 'sizes', 'colors', 'estimated_price'],
            },
          },
        });
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Gemini vision timeout')), 10000)
        );
        const geminiRes = await Promise.race([visionPromise, timeoutPromise]);
        parsed = geminiRes.text ? (JSON.parse(geminiRes.text) as Record<string, unknown>) : {};
        usedGemini = true;
      } catch (visionErr) {
        console.warn('Gemini vision fallback used:', visionErr);
      }

      const finalCategory =
        typeof parsed.category === 'string' &&
        (VALID_CATEGORIES as readonly string[]).includes(parsed.category)
          ? parsed.category
          : fallbackCat;
      const finalTitle = stripExternalStoreNamesServer(
        typeof parsed.title === 'string' && parsed.title.trim().split(/\s+/).length >= 2
          ? parsed.title
          : `Signature ${finalCategory} Quality Collection Product`
      );
      const finalSizes =
        Array.isArray(parsed.sizes) && parsed.sizes.length > 0
          ? parsed.sizes.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 6)
          : getSmartSizesServer(finalCategory, finalTitle);
      const finalColors =
        Array.isArray(parsed.colors) && parsed.colors.length > 0
          ? parsed.colors.map((c: unknown) => String(c).trim()).filter(Boolean).slice(0, 5)
          : ['Royal Navy', 'Sunset Orange', 'Jet Black'];
      const finalDesc = stripExternalStoreNamesServer(
        typeof parsed.description === 'string' && parsed.description.trim()
          ? parsed.description
          : `${finalTitle} — Carefully inspected ${finalCategory} essential crafted with durable finishing, attractive colour options (${finalColors.slice(0, 3).join(', ')}), and tailored sizing (${finalSizes.slice(0, 3).join(', ')}). Includes 15%–25% Extra Discount by This App along with Cash on Delivery, 7 Days Easy Return Policy, Superfast Refund, and 24x7 Customer Support.`
      );
      const estPrice =
        typeof parsed.estimated_price === 'number' && parsed.estimated_price > 40
          ? Math.round(parsed.estimated_price)
          : 599;

      res.json({
        analyzedByAi: usedGemini,
        title: finalTitle,
        category: finalCategory,
        description: finalDesc,
        sizes: finalSizes,
        colors: finalColors,
        estimatedPrice: estPrice,
        estimated_price: estPrice,
      });
    } catch (error) {
      console.error('/api/analyze-product-image error:', error);
      res.status(500).json({ error: 'Unable to analyze uploaded product image.' });
    }
  });

  // Reliable Location Auto-Detect Endpoint (GPS reverse-geocode + IP geolocation fallback)
  app.get('/api/detect-location', async (req, res) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);

    if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const geoResp = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=en`,
          {
            signal: controller.signal,
            headers: {
              'User-Agent': 'HomeShopIndiaApp/1.0 (support@homeshop.local)',
              Accept: 'application/json',
            },
          }
        );
        clearTimeout(timer);
        if (geoResp.ok) {
          const geoJson = (await geoResp.json()) as {
            address?: {
              city?: string;
              town?: string;
              village?: string;
              suburb?: string;
              county?: string;
              state_district?: string;
              state?: string;
              postcode?: string;
            };
          };
          const a = geoJson.address || {};
          const city = a.city || a.town || a.village || a.suburb || a.county || '';
          const state = a.state || '';
          const district = a.state_district || a.county || city;
          const label = [city, state].filter(Boolean).join(', ');
          if (label) {
            res.json({
              ok: true,
              source: 'gps-reverse',
              location: label,
              city,
              district,
              state,
              pincode: a.postcode || '',
            });
            return;
          }
        }
      } catch {
        // Try BigDataCloud reverse geocode next
      }

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        const bdcResp = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
          { signal: controller.signal }
        );
        clearTimeout(timer);
        if (bdcResp.ok) {
          const bdc = (await bdcResp.json()) as {
            city?: string;
            locality?: string;
            principalSubdivision?: string;
            postcode?: string;
          };
          const city = bdc.city || bdc.locality || '';
          const state = bdc.principalSubdivision || '';
          const label = [city, state].filter(Boolean).join(', ');
          if (label) {
            res.json({
              ok: true,
              source: 'gps-reverse',
              location: label,
              city,
              district: city,
              state,
              pincode: bdc.postcode || '',
            });
            return;
          }
        }
      } catch {
        // Fall through to IP geolocation
      }
    }

    // IP-based fallback using real forwarded client IP headers
    const rawForwarded =
      String(req.headers['cf-connecting-ip'] || '') ||
      String(req.headers['x-real-ip'] || '') ||
      String(req.headers['x-forwarded-for'] || '').split(',')[0] ||
      '';
    const cleanIp = rawForwarded.replace(/^::ffff:/, '').trim();
    const isPrivateIp =
      !cleanIp ||
      cleanIp === '127.0.0.1' ||
      cleanIp === '::1' ||
      /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(cleanIp);
    const ipParam = !isPrivateIp ? encodeURIComponent(cleanIp) : '';

    const providers = [
      ipParam ? `https://ipwho.is/${ipParam}` : 'https://ipwho.is/',
      ipParam ? `https://ipapi.co/${ipParam}/json/` : 'https://ipapi.co/json/',
      ipParam ? `https://freeipapi.com/api/json/${ipParam}` : 'https://freeipapi.com/api/json',
    ];

    for (const url of providers) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        const resp = await fetch(url, {
          signal: controller.signal,
          headers: { 'User-Agent': 'HomeShopIndiaApp/1.0' },
        });
        clearTimeout(timer);
        if (!resp.ok) continue;
        const data = (await resp.json()) as {
          success?: boolean;
          city?: string;
          cityName?: string;
          region?: string;
          regionName?: string;
          postal?: string;
          zip?: string;
          zipCode?: string;
        };
        if (data.success === false) continue;
        const city = data.city || data.cityName || '';
        const state = data.region || data.regionName || '';
        const label = [city, state].filter(Boolean).join(', ');
        if (label) {
          res.json({
            ok: true,
            source: 'ip-geo',
            location: label,
            city,
            district: city,
            state,
            pincode: data.postal || data.zip || (data.zipCode && data.zipCode !== '-' ? data.zipCode : '') || '',
          });
          return;
        }
      } catch {
        // try next provider
      }
    }

    res.json({
      ok: true,
      source: 'default-india',
      location: '',
      city: '',
      district: '',
      state: '',
      pincode: '',
    });
  });

  const isProd = process.env.NODE_ENV === 'production';

  const argPortIndex = process.argv.findIndex((a) => a === '--port');
  const cliPort =
    argPortIndex >= 0 && process.argv[argPortIndex + 1]
      ? Number(process.argv[argPortIndex + 1])
      : Number(process.argv.find((a) => a.startsWith('--port='))?.split('=')[1]);
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT) || 3000;
  const PORT =
    (Number.isFinite(cliPort) && cliPort > 0 ? cliPort : 0) ||
    (Number.isFinite(envPort) && envPort > 0 && envPort !== nginxPort ? envPort : 0) ||
    defaultAppPort;

  if (!isProd) {
    // HMR is disabled in AI Studio: serve Vite's CSS & hot-context helpers without opening a WebSocket
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export class ErrorOverlay {}
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
`);
    });

    const vitePromise = createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    vitePromise.catch((err) => {
      console.error('Vite dev middleware failed to initialize:', err);
    });

    app.use((req, res, next) => {
      vitePromise
        .then((vite) => vite.middlewares(req, res, next))
        .catch(next);
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`HomeShop full-stack server running on http://0.0.0.0:${PORT}`);
  });

  server.on('error', (err) => {
    console.error(`Failed to bind server on port ${PORT}:`, err);
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
