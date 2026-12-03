import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  ExternalLink,
  Loader2,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { ProductCategory } from '../types';
import {
  getSmartSizeOptionsForProduct,
  stripExternalStoreNames,
} from '../utils/pricing';
import {
  ParsedShareResult,
  SHOPPING_APP_PRESETS,
  ShoppingAppPreset,
  fetchAndExtractViaCorsProxy,
  parseSmartShareInput,
} from '../utils/smartLinkParser';
import { ensureFourProductImages } from '../utils/storage';

interface SmartPasteBoxProps {
  onAutoFill: (result: ParsedShareResult) => void;
  onResetForm?: () => void;
}

export const SmartPasteBox: React.FC<SmartPasteBoxProps> = ({
  onAutoFill,
  onResetForm,
}) => {
  const [rawText, setRawText] = useState('');
  const [appSearch, setAppSearch] = useState('');
  const [showAllApps, setShowAllApps] = useState(false);
  const [isSyncingLink, setIsSyncingLink] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [detectedApp, setDetectedApp] = useState('');
  const [activeStoreLink, setActiveStoreLink] = useState<{
    name: string;
    url: string;
  } | null>(null);

  const filteredApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    if (!q) {
      return showAllApps
        ? SHOPPING_APP_PRESETS
        : SHOPPING_APP_PRESETS.slice(0, 12);
    }
    return SHOPPING_APP_PRESETS.filter(
      (app) =>
        app.name.toLowerCase().includes(q) ||
        app.domain.toLowerCase().includes(q) ||
        app.categoryHint.toLowerCase().includes(q)
    );
  }, [appSearch, showAllApps]);

  const openUrlInNewTab = (targetUrl: string) => {
    try {
      const anchor = document.createElement('a');
      anchor.href = targetUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } catch {
      // Inline anchor link banner also lets user click directly
    }
  };

  const triggerAutoFill = async (input: string) => {
    const cleanInput = input.trim();
    if (!cleanInput) return;

    // Always clear previous product fields first so two products never mix
    onResetForm?.();

    const localParsed = parseSmartShareInput(cleanInput);
    onAutoFill(localParsed);
    setDetectedApp(localParsed.source_platform);
    setActiveStoreLink(null);
    setIsSyncingLink(true);
    setToastMessage(
      'Fetching OpenGraph metadata via free proxy & AI syncing Title, Price, Sizes, Colours & 4 Real Photos...'
    );

    try {
      // 1. Client-side 100% Free CORS Proxy Scraper (api.allorigins.win)
      const clientScraped = localParsed.product_link
        ? await fetchAndExtractViaCorsProxy(localParsed.product_link)
        : undefined;

      // Apply immediate proxy scrape data if useful (applying +44% once on raw scraped price)
      if (clientScraped?.fetchedOk) {
        const interimImgs =
          clientScraped.images.length > 0
            ? ensureFourProductImages(
                clientScraped.images[0],
                clientScraped.images,
                localParsed.suggested_image_url
              )
            : localParsed.images;
        const cleanScrapedTitle = stripExternalStoreNames(
          clientScraped.title || ''
        );
        const cleanScrapedDesc = stripExternalStoreNames(
          clientScraped.description || ''
        );
        const rawScrapedPrice =
          clientScraped.price && clientScraped.price > 0
            ? Math.round(clientScraped.price)
            : localParsed.raw_source_price ?? null;
        const priceWith44 =
          rawScrapedPrice && rawScrapedPrice > 0
            ? Math.round(rawScrapedPrice * 1.44)
            : localParsed.supplier_base_price;
        const smartSizes =
          clientScraped.sizes.length > 0
            ? clientScraped.sizes
            : localParsed.sizes && localParsed.sizes.length > 0
            ? localParsed.sizes
            : getSmartSizeOptionsForProduct(
                localParsed.category,
                cleanScrapedTitle || localParsed.title
              );

        onAutoFill({
          ...localParsed,
          title:
            cleanScrapedTitle.length >= 8
              ? cleanScrapedTitle
              : localParsed.title,
          raw_source_price: rawScrapedPrice,
          supplier_base_price: priceWith44,
          markup_44_applied: Boolean(priceWith44 && priceWith44 > 0),
          discount_percent:
            clientScraped.discountPercent ?? localParsed.discount_percent,
          sizes: smartSizes,
          colors:
            clientScraped.colors.length > 0
              ? clientScraped.colors
              : localParsed.colors,
          prose:
            cleanScrapedDesc.length > (localParsed.prose?.length || 0)
              ? cleanScrapedDesc
              : localParsed.prose,
          suggested_image_url: interimImgs[0],
          images: interimImgs,
        });
      }

      // 2. Server-side merge + Gemini free AI enrichment + real photo fallback (+44% calculated server-side from raw price)
      const resp = await fetch('/api/sync-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: localParsed.product_link,
          rawText: cleanInput,
          clientScraped,
          generateAiImages: true,
        }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as {
          scrapedPage?: boolean;
          title?: string;
          category?: Exclude<ProductCategory, 'All'>;
          raw_source_price?: number | null;
          supplier_base_price?: number | null;
          markup_44_applied?: boolean;
          discount_percent?: number | null;
          sizes?: string[];
          colors?: string[];
          prose?: string;
          images?: string[];
          aiGeneratedCount?: number;
        };

        const mergedImages = ensureFourProductImages(
          data.images?.[0] ||
            clientScraped?.images?.[0] ||
            localParsed.suggested_image_url,
          data.images && data.images.length > 0
            ? data.images
            : clientScraped?.images && clientScraped.images.length > 0
            ? clientScraped.images
            : localParsed.images,
          localParsed.suggested_image_url
        );

        const resolvedCategory = data.category || localParsed.category;
        const cleanDataTitle = stripExternalStoreNames(data.title || '');
        const cleanClientTitle = stripExternalStoreNames(clientScraped?.title || '');
        const finalTitle =
          cleanDataTitle.length >= 6
            ? cleanDataTitle
            : cleanClientTitle.length >= 6
            ? cleanClientTitle
            : localParsed.title;

        const rawPriceResolved =
          data.raw_source_price ??
          (clientScraped?.price && clientScraped.price > 0
            ? Math.round(clientScraped.price)
            : localParsed.raw_source_price ?? null);

        const finalPriceWith44 =
          data.supplier_base_price ??
          (clientScraped?.price && clientScraped.price > 0
            ? Math.round(clientScraped.price * 1.44)
            : localParsed.supplier_base_price);

        const mergedResult: ParsedShareResult = {
          ...localParsed,
          title: finalTitle,
          category: resolvedCategory,
          raw_source_price: rawPriceResolved,
          supplier_base_price: finalPriceWith44,
          markup_44_applied: Boolean(finalPriceWith44 && finalPriceWith44 > 0),
          discount_percent:
            data.discount_percent ??
            clientScraped?.discountPercent ??
            localParsed.discount_percent,
          suggested_image_url: mergedImages[0],
          images: mergedImages,
          sizes:
            data.sizes && data.sizes.length > 0
              ? data.sizes
              : clientScraped?.sizes && clientScraped.sizes.length > 0
              ? clientScraped.sizes
              : getSmartSizeOptionsForProduct(resolvedCategory, finalTitle),
          colors:
            data.colors && data.colors.length > 0
              ? data.colors
              : clientScraped?.colors && clientScraped.colors.length > 0
              ? clientScraped.colors
              : localParsed.colors,
          prose: stripExternalStoreNames(
            data.prose ||
              clientScraped?.description ||
              localParsed.prose
          ),
          aiGeneratedCount: data.aiGeneratedCount || 0,
          syncedFromServer: true,
          needsPaidKeyForAiImages: false,
        };

        onAutoFill(mergedResult);

        if (data.scrapedPage || clientScraped?.fetchedOk) {
          setToastMessage(
            `Synced live product! Full Title, Deep Details, +44% Price (₹${finalPriceWith44 || 0}) & Smart Sizes ready.`
          );
        } else {
          setToastMessage(
            `AI auto-filled Full Title, Deep Description, +44% Price (₹${finalPriceWith44 || 0}) & matching photos!`
          );
        }
      } else {
        setToastMessage(
          'Auto-filled details from link keywords! Please verify price & photos before publishing.'
        );
      }
    } catch {
      setToastMessage(
        'Auto-filled details locally from your link! Verify fields & publish.'
      );
    } finally {
      setIsSyncingLink(false);
      window.setTimeout(() => setToastMessage(''), 6000);
    }
  };

  const handlePasteAndFill = async () => {
    if (rawText.trim()) {
      void triggerAutoFill(rawText);
      return;
    }
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText && clipText.trim()) {
        setRawText(clipText.trim());
        void triggerAutoFill(clipText.trim());
        return;
      }
    } catch {
      // Clipboard blocked by browser permissions
    }
    setToastMessage(
      'Clipboard empty or blocked — please paste a product link in the box above and tap Sync!'
    );
    window.setTimeout(() => setToastMessage(''), 4000);
  };

  // Fix: Never auto-paste old sample URL! Clear box -> paste fresh clipboard OR open site in new tab
  const handleShoppingAppClick = async (preset: ShoppingAppPreset) => {
    const storeUrl = `https://www.${preset.domain}`;
    setRawText('');
    setDetectedApp(preset.name);
    onResetForm?.();

    try {
      const clipText = await navigator.clipboard.readText();
      const trimmedClip = (clipText || '').trim();
      const hasUrl = /https?:\/\/[^\s]+/i.test(trimmedClip);
      if (
        hasUrl &&
        trimmedClip.toLowerCase().includes(preset.domain.toLowerCase())
      ) {
        setRawText(trimmedClip);
        setToastMessage(
          `Found copied ${preset.name} link in your clipboard — syncing now!`
        );
        void triggerAutoFill(trimmedClip);
        return;
      }
    } catch {
      // Clipboard read unavailable; open shopping site in new tab below
    }

    setActiveStoreLink({ name: preset.name, url: storeUrl });
    openUrlInNewTab(storeUrl);
    setToastMessage(
      `Cleared old fields & opened ${preset.name} — copy any product link there and paste above!`
    );
    window.setTimeout(() => setToastMessage(''), 5500);
  };

  return (
    <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-50 via-rose-50/40 to-indigo-50/60 border border-orange-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="smart-paste-textarea"
          className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5"
        >
          <Sparkles className="w-4 h-4 text-orange-500" />
          <span>100% Free Product Link Scraper &amp; AI Auto-Fill</span>
          {detectedApp && (
            <span className="text-[11px] font-bold text-orange-600">
              · {detectedApp}
            </span>
          )}
        </label>

        <div className="flex items-center gap-1.5">
          {rawText && (
            <button
              type="button"
              onClick={() => {
                setRawText('');
                setDetectedApp('');
                setActiveStoreLink(null);
                onResetForm?.();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-rose-300 text-slate-600 hover:text-rose-600 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
          <button
            type="button"
            onClick={handlePasteAndFill}
            disabled={isSyncingLink}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-70"
          >
            {isSyncingLink ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ClipboardPaste className="w-3.5 h-3.5" />
            )}
            <span>{isSyncingLink ? 'Syncing...' : 'Paste & Sync All Details'}</span>
          </button>
        </div>
      </div>

      <textarea
        id="smart-paste-textarea"
        rows={2}
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        onPaste={(e) => {
          const pasted = e.clipboardData.getData('text');
          if (pasted) {
            window.setTimeout(() => void triggerAutoFill(pasted), 30);
          }
        }}
        placeholder="Paste ANY product link from Amazon, Flipkart, Meesho, Myntra, Ajio, Nykaa, etc. Scrapes live OpenGraph/HTML + AI auto-fills all columns!"
        className="w-full p-3 rounded-xl border border-orange-200 bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none"
      />

      {activeStoreLink && (
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs">
          <span className="font-semibold text-navy-900">
            Browse <strong>{activeStoreLink.name}</strong> &amp; copy a product URL:
          </span>
          <a
            href={activeStoreLink.url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1 rounded-lg bg-navy-900 hover:bg-orange-500 text-white font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <span>Open {activeStoreLink.name}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {/* Searchable 50 Shopping Apps — Clears box & opens site or syncs fresh clipboard */}
      <div className="space-y-2 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={appSearch}
              onChange={(e) => setAppSearch(e.target.value)}
              placeholder={`Search ${SHOPPING_APP_PRESETS.length} Shopping Apps (Open site or paste copied link)...`}
              aria-label="Search 50 shopping apps"
              className="w-full h-9 pl-8 pr-8 rounded-xl border border-orange-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none"
            />
            {appSearch && (
              <button
                type="button"
                aria-label="Clear app search"
                onClick={() => setAppSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {!appSearch.trim() && (
            <button
              type="button"
              onClick={() => setShowAllApps((s) => !s)}
              className="px-3 h-9 rounded-xl bg-white border border-orange-200 hover:border-orange-400 text-[11px] font-bold text-navy-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showAllApps
                ? 'Show Top 12'
                : `View All ${SHOPPING_APP_PRESETS.length} Apps`}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
          {filteredApps.length === 0 ? (
            <span className="text-[11px] text-slate-500 py-1">
              No matching shopping app found for &ldquo;{appSearch}&rdquo;. You can still paste any store URL above!
            </span>
          ) : (
            filteredApps.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => void handleShoppingAppClick(preset)}
                className="px-2.5 py-1 rounded-lg bg-white border border-orange-200 hover:border-orange-500 hover:bg-orange-100/50 text-[11px] font-semibold text-navy-900 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>{preset.name}</span>
                <ExternalLink className="w-2.5 h-2.5 text-orange-500" />
              </button>
            ))
          )}
        </div>
      </div>

      {toastMessage && (
        <div
          role="status"
          className="p-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-semibold flex items-center gap-2 shadow-xs"
        >
          {isSyncingLink ? (
            <Wand2 className="w-4 h-4 shrink-0 animate-pulse" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
