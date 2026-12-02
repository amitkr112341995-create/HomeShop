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

function extractTitleFromUrlServer(rawUrl: string): string {
  if (!/^https?:\/\//i.test(rawUrl)) return '';
  try {
    const parsed = new URL(rawUrl);
    const ignore = new Set([
      'dp', 'gp', 'product', 'products', 'proddetail', 'product-detail',
      'p', 'pd', 'pn', 'prn', 'prid', 'pvid', 's', 'item', 'itm',
      'wholesale', 'ref', 'store', 'in', 'en', 'en_in', 'in-en',
      'com', 'www', 'shop', 'buy', 'detail', 'details', 'listing',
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
        if (/^\d+$/.test(seg)) return false;
        if (/^[a-z0-9]{4,10}$/i.test(seg) && !seg.includes('-')) return false;
        return seg.includes('-') || seg.includes('_') || seg.length >= 5;
      });
    const best = segments.sort((a, b) => b.length - a.length)[0];
    if (best) {
      const cleaned = best
        .replace(/\.(html|php|htm)$/i, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\d{5,}\b/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned.length >= 3) {
        return cleaned
          .split(/\s+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ')
          .slice(0, 90);
      }
    }
    const q =
      parsed.searchParams.get('k') ||
      parsed.searchParams.get('q') ||
      parsed.searchParams.get('keywords') ||
      parsed.searchParams.get('title');
    if (q) {
      return q.replace(/[+_-]+/g, ' ').trim().slice(0, 90);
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

  return {
    fetchedOk: !blocked && (Boolean(pageTitle) || images.size > 0),
    pageTitle: pageTitle.slice(0, 140),
    description: description.slice(0, 600),
    price,
    discountPercent,
    images: Array.from(images).slice(0, 6),
    sizes: Array.from(sizes).slice(0, 6),
    colors: Array.from(colors).slice(0, 6),
    rawTextSnippet: strippedText,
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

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
        scraped.pageTitle ||
        clientScraped?.title ||
        urlFallbackTitle ||
        '';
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
      } else if (/\b(shoe|sneaker|bag|backpack|tote|fashion|sunglass)\b/.test(catSignal)) {
        category = 'Fashion';
      }
      let price: number | null = scraped.price ?? clientScraped?.price ?? null;
      let discountPercent: number | null =
        scraped.discountPercent ?? clientScraped?.discountPercent ?? null;
      let sizes: string[] =
        scraped.sizes.length > 0 ? scraped.sizes : clientScraped?.sizes || [];
      let colors: string[] =
        scraped.colors.length > 0 ? scraped.colors : clientScraped?.colors || [];
      let prose = scraped.description || clientScraped?.description || '';
      let photoQueries: string[] = [];

      if (ai) {
        try {
          const prompt = [
            `Extract and structure e-commerce product details from the URL and scraped page data below for an Indian shopping app named HomeShop.`,
            `Even if scraping was blocked, infer the exact realistic product Title, Category, Price in INR, sizes, colors, and persuasive 2-3 sentence product Prose from the URL slug, keywords, and domain.`,
            `Category MUST be strictly one of: ${VALID_CATEGORIES.join(', ')}.`,
            `Also provide 2 concise English photography search queries in photo_queries to find real studio photos (never cartoon).`,
            `URL: ${trimmedUrl || 'N/A'}`,
            `URL Slug Title Hint: ${urlFallbackTitle || 'N/A'}`,
            `User Share Text: ${trimmedText || 'N/A'}`,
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
              title = parsed.title.trim();
            }
            if (
              typeof parsed.category === 'string' &&
              (VALID_CATEGORIES as readonly string[]).includes(parsed.category)
            ) {
              category = parsed.category;
            }
            if (
              typeof parsed.supplier_base_price === 'number' &&
              parsed.supplier_base_price > 0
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
              prose = parsed.prose.trim();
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

      if (!title) {
        title = urlFallbackTitle || 'Verified Quality Shopping Product';
      }
      if (!prose) {
        prose = `${title} featuring durable build quality, modern finish, Cash on Delivery availability, and 7 Days Easy Return protection on HomeShop.`;
      }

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
        supplier_base_price: price,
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

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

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

    app.use(vite.middlewares);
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

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HomeShop full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
