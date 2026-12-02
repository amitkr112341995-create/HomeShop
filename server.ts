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
  'Jeans',
  'Shirt',
  'Night Wear',
  'Winter',
  'Kurti',
  'Artificial',
  'Electronics',
  'Home & Kitchen',
  'Fashion',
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
    /\b(logo|icon|favicon|sprite|pixel|spacer|badge|avatar|banner-ad|ads|transparent|1x1|svg)\b/.test(
      lower
    )
  ) {
    return false;
  }
  if (lower.endsWith('.svg') || lower.endsWith('.ico')) return false;
  return /\.(jpe?g|png|webp|avif)(\?|$|#)/i.test(lower) || /images|img|media|cdn|rukminim|m\.media-amazon|assets/i.test(lower);
}

interface ScrapedPageData {
  fetchedOk: boolean;
  pageTitle: string;
  description: string;
  price: number | null;
  images: string[];
  sizes: string[];
  colors: string[];
  rawTextSnippet: string;
}

async function scrapeProductPage(targetUrl: string): Promise<ScrapedPageData> {
  const empty: ScrapedPageData = {
    fetchedOk: false,
    pageTitle: '',
    description: '',
    price: null,
    images: [],
    sizes: [],
    colors: [],
    rawTextSnippet: '',
  };

  if (!/^https?:\/\//i.test(targetUrl)) return empty;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);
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

    if (!resp.ok) return empty;
    const html = (await resp.text()).slice(0, 350000);
    if (!html) return empty;

    const images = new Set<string>();
    const sizes = new Set<string>();
    const colors = new Set<string>();

    // Extract title & meta tags
    const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    let pageTitle = titleTagMatch ? decodeHtmlEntities(titleTagMatch[1]) : '';

    const ogTitleMatch =
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
    if (ogTitleMatch?.[1]) {
      pageTitle = decodeHtmlEntities(ogTitleMatch[1]);
    }

    const ogDescMatch =
      html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    let description = ogDescMatch?.[1] ? decodeHtmlEntities(ogDescMatch[1]) : '';

    const metaPriceMatch =
      html.match(/<meta[^>]+property=["'](?:product:price:amount|og:price:amount)["'][^>]+content=["']([\d,.]+)["']/i) ||
      html.match(/"price"\s*:\s*"?([\d,.]+)"?/i);
    let price: number | null = null;
    if (metaPriceMatch?.[1]) {
      const n = Math.round(Number(metaPriceMatch[1].replace(/,/g, '')));
      if (Number.isFinite(n) && n > 10 && n < 500000) {
        price = n;
      }
    }

    // Extract og:image & twitter:image
    const metaImgMatches = html.matchAll(
      /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image|og:image:secure_url)["'][^>]+content=["']([^"']+)["']/gi
    );
    for (const m of metaImgMatches) {
      const abs = resolveUrl(m[1], targetUrl);
      if (abs && isLikelyProductImage(abs)) images.add(abs);
    }

    // Parse JSON-LD Product schemas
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

    // Extract <img> src/data-src product gallery candidates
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

    // Also look for embedded hiRes image URLs in JSON scripts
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
      fetchedOk: true,
      pageTitle: pageTitle.slice(0, 140),
      description: description.slice(0, 600),
      price,
      images: Array.from(images).slice(0, 6),
      sizes: Array.from(sizes).slice(0, 6),
      colors: Array.from(colors).slice(0, 6),
      rawTextSnippet: strippedText,
    };
  } catch {
    return empty;
  }
}

function buildFallbackStudioSvgDataUris(
  title: string,
  category: string,
  colors: string[],
  count: number
): string[] {
  const palettes = [
    ['#f97316', '#0f214d', '#fff7ed'],
    ['#ec4899', '#1e3a8a', '#fdf2f8'],
    ['#0ea5e9', '#0f214d', '#f0f9ff'],
    ['#10b981', '#1e293b', '#ecfdf5'],
  ];
  const angleLabels = ['Hero View', 'Side Profile', 'Colour Finish', 'Studio Zoom'];
  const shortTitle = (title || category || 'HomeShop Item').slice(0, 24);
  const results: string[] = [];

  for (let i = 0; i < Math.min(4, Math.max(1, count)); i++) {
    const [primary, secondary, bg] = palettes[i % palettes.length];
    const colLabel = colors[i % Math.max(1, colors.length)] || 'Signature';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="bg${i}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg}"/>
          <stop offset="100%" stop-color="#ffffff"/>
        </linearGradient>
        <linearGradient id="prod${i}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${primary}"/>
          <stop offset="100%" stop-color="${secondary}"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#bg${i})"/>
      <circle cx="200" cy="185" r="130" fill="#ffffff" opacity="0.85"/>
      <ellipse cx="200" cy="312" rx="108" ry="18" fill="#cbd5e1" opacity="0.55"/>
      <g transform="${i === 1 ? 'translate(200 185) rotate(-8) scale(1.04) translate(-200 -185)' : i === 2 ? 'translate(200 185) rotate(8) scale(1.04) translate(-200 -185)' : i === 3 ? 'translate(200 185) scale(1.1) translate(-200 -185)' : ''}">
        <rect x="112" y="88" width="176" height="196" rx="34" fill="url(#prod${i})"/>
        <rect x="132" y="108" width="136" height="128" rx="22" fill="#ffffff" opacity="0.18"/>
        <path d="M138 110 L170 256" stroke="#ffffff" stroke-width="10" stroke-linecap="round" opacity="0.28"/>
        <circle cx="200" cy="178" r="36" fill="#ffffff" opacity="0.92"/>
        <text x="200" y="186" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="800" fill="${secondary}">HS</text>
      </g>
      <rect x="24" y="340" width="352" height="38" rx="12" fill="${secondary}" opacity="0.92"/>
      <text x="200" y="364" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="#ffffff">${shortTitle.replace(/[<>&'"]/g, '')} · ${angleLabels[i]} (${colLabel.replace(/[<>&'"]/g, '')})</text>
    </svg>`;
    results.push(`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`);
  }
  return results;
}

async function generateSimilarAiImages(
  ai: GoogleGenAI | null,
  title: string,
  category: string,
  colors: string[],
  count: number
): Promise<{ generated: string[]; paidKeyRequired: boolean }> {
  const targetCount = Math.min(4, Math.max(1, count));

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate ${targetCount} distinct, crisp, glossy commercial e-commerce SVG product illustrations (viewBox="0 0 400 400") for the product "${title}" (Category: ${category}, Colors: ${colors.join(', ') || 'Navy, Orange'}).
Each SVG must show a realistic stylized illustration of the actual product on a bright studio pedestal with soft shadow, glossy light highlight, and NO text watermarks — representing 4 angles: 1=Front Hero, 2=3/4 Side Angle, 3=Colorway Variant, 4=Detail Closeup.
Return valid JSON matching the schema.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              svgs: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['svgs'],
          },
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text) as { svgs?: string[] };
        const valid = (parsed.svgs || [])
          .filter((s) => typeof s === 'string' && s.includes('<svg'))
          .slice(0, targetCount)
          .map((rawSvg) => {
            const cleaned = rawSvg.includes('xmlns=')
              ? rawSvg
              : rawSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
            return `data:image/svg+xml;base64,${Buffer.from(cleaned).toString('base64')}`;
          });
        if (valid.length > 0) {
          return { generated: valid, paidKeyRequired: false };
        }
      }
    } catch (err) {
      console.warn('Gemini SVG image fallback used:', err);
    }
  }

  return {
    generated: buildFallbackStudioSvgDataUris(title, category, colors, targetCount),
    paidKeyRequired: false,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Sync product details (Title, Category, Sizes, Colors, Prose, Price, 4+ Images + AI image fallback)
  app.post('/api/sync-product', async (req, res) => {
    try {
      const {
        url = '',
        rawText = '',
        generateAiImages = true,
      } = req.body as {
        url?: string;
        rawText?: string;
        generateAiImages?: boolean;
      };

      const trimmedUrl = String(url || '').trim();
      const trimmedText = String(rawText || '').trim();
      if (!trimmedUrl && !trimmedText) {
        res.status(400).json({ error: 'Please provide a product link or share text.' });
        return;
      }

      const scraped = trimmedUrl
        ? await scrapeProductPage(trimmedUrl)
        : await scrapeProductPage('');

      const ai = getGeminiClient();

      let title = scraped.pageTitle || '';
      let category: string = 'Daily Essentials';
      let price: number | null = scraped.price;
      let sizes: string[] = scraped.sizes;
      let colors: string[] = scraped.colors;
      let prose = scraped.description || '';

      if (ai) {
        try {
          const prompt = [
            `Extract and structure e-commerce product details from the input below for an Indian shopping app named HomeShop.`,
            `Return clean Title, best matching Category (strictly from: ${VALID_CATEGORIES.join(', ')}), supplier_base_price in INR (number, estimate realistic Indian wholesale/base price if missing), array of sizes (e.g. ["S","M","L","XL"] or ["28","30","32","34"] or ["Standard"]), array of colors (e.g. ["Royal Navy","Sunset Orange","Black","White"]), and persuasive 2-3 sentence product prose describing features, material, and benefits.`,
            `URL: ${trimmedUrl || 'N/A'}`,
            `User Share Text: ${trimmedText || 'N/A'}`,
            `Scraped Title: ${scraped.pageTitle || 'N/A'}`,
            `Scraped Description: ${scraped.description || 'N/A'}`,
            `Scraped Price: ${scraped.price ?? 'N/A'}`,
            `Scraped Sizes: ${scraped.sizes.join(', ') || 'N/A'}`,
            `Scraped Colors: ${scraped.colors.join(', ') || 'N/A'}`,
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
                  sizes: { type: Type.ARRAY, items: { type: Type.STRING } },
                  colors: { type: Type.ARRAY, items: { type: Type.STRING } },
                  prose: { type: Type.STRING },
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
          }
        } catch (aiErr) {
          console.warn('Gemini text extraction fallback:', aiErr);
        }
      }

      const finalImages = [...scraped.images];
      let aiGeneratedCount = 0;
      let needsPaidKeyForAiImages = false;

      if (generateAiImages && finalImages.length < 4) {
        const missing = 4 - finalImages.length;
        const effectiveTitle =
          title || trimmedText.slice(0, 60) || `${category} Product`;
        const aiImgs = await generateSimilarAiImages(
          ai,
          effectiveTitle,
          category,
          colors,
          missing
        );
        finalImages.push(...aiImgs.generated);
        aiGeneratedCount = aiImgs.generated.length;
        needsPaidKeyForAiImages = false;
      }

      res.json({
        syncedFromServer: true,
        scrapedPage: scraped.fetchedOk,
        title,
        category,
        supplier_base_price: price,
        sizes,
        colors,
        prose,
        images: finalImages,
        aiGeneratedCount,
        needsPaidKeyForAiImages,
      });
    } catch (error) {
      console.error('/api/sync-product error:', error);
      res.status(500).json({
        error: 'Unable to sync product link automatically.',
      });
    }
  });

  // Dedicated endpoint to generate similar product images (4 clear studio angles)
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
      const result = await generateSimilarAiImages(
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
      server: { middlewareMode: true },
      appType: 'spa',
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
