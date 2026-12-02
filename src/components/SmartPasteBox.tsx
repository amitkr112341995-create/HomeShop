import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  Loader2,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { ProductCategory } from '../types';
import {
  ParsedShareResult,
  SHOPPING_APP_PRESETS,
  ShoppingAppPreset,
  parseSmartShareInput,
} from '../utils/smartLinkParser';
import { ensureFourProductImages } from '../utils/storage';

interface SmartPasteBoxProps {
  onAutoFill: (result: ParsedShareResult) => void;
}

export const SmartPasteBox: React.FC<SmartPasteBoxProps> = ({ onAutoFill }) => {
  const [rawText, setRawText] = useState('');
  const [appSearch, setAppSearch] = useState('');
  const [showAllApps, setShowAllApps] = useState(false);
  const [isSyncingLink, setIsSyncingLink] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [detectedApp, setDetectedApp] = useState('');

  const filteredApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    if (!q) {
      return showAllApps
        ? SHOPPING_APP_PRESETS
        : SHOPPING_APP_PRESETS.slice(0, 10);
    }
    return SHOPPING_APP_PRESETS.filter(
      (app) =>
        app.name.toLowerCase().includes(q) ||
        app.domain.toLowerCase().includes(q) ||
        app.categoryHint.toLowerCase().includes(q)
    );
  }, [appSearch, showAllApps]);

  const triggerAutoFill = async (input: string) => {
    if (!input.trim()) return;
    const localParsed = parseSmartShareInput(input);
    onAutoFill(localParsed);
    setDetectedApp(localParsed.source_platform);
    setIsSyncingLink(true);
    setToastMessage('Syncing product details, sizes, colours, prose & 4+ images...');

    try {
      const resp = await fetch('/api/sync-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: localParsed.product_link,
          rawText: input,
          generateAiImages: true,
        }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as {
          title?: string;
          category?: Exclude<ProductCategory, 'All'>;
          supplier_base_price?: number | null;
          sizes?: string[];
          colors?: string[];
          prose?: string;
          images?: string[];
          aiGeneratedCount?: number;
          needsPaidKeyForAiImages?: boolean;
        };

        const mergedImages = ensureFourProductImages(
          data.images?.[0] || localParsed.suggested_image_url,
          data.images && data.images.length > 0
            ? data.images
            : localParsed.images,
          localParsed.suggested_image_url
        );

        const mergedResult: ParsedShareResult = {
          ...localParsed,
          title: data.title && data.title.length >= 3 ? data.title : localParsed.title,
          category: data.category || localParsed.category,
          supplier_base_price:
            data.supplier_base_price ?? localParsed.supplier_base_price,
          suggested_image_url: mergedImages[0],
          images: mergedImages,
          sizes:
            data.sizes && data.sizes.length > 0 ? data.sizes : localParsed.sizes,
          colors:
            data.colors && data.colors.length > 0
              ? data.colors
              : localParsed.colors,
          prose: data.prose || localParsed.prose,
          aiGeneratedCount: data.aiGeneratedCount || 0,
          syncedFromServer: true,
          needsPaidKeyForAiImages: data.needsPaidKeyForAiImages,
        };

        onAutoFill(mergedResult);

        if ((data.aiGeneratedCount || 0) > 0) {
          setToastMessage(
            `Synced sizes, colours, prose & generated ${data.aiGeneratedCount} AI similar product image(s)!`
          );
        } else {
          setToastMessage(
            'All details (Title, Size, Colour, Prose & 4+ Photos) synced to HomeShop!'
          );
        }
      } else {
        setToastMessage(
          'Details auto-filled from link! Please verify sizes, colours & 4 images before publishing.'
        );
      }
    } catch {
      setToastMessage(
        'Details auto-filled locally! Sizes, colours, prose & 4 studio views ready.'
      );
    } finally {
      setIsSyncingLink(false);
      window.setTimeout(() => setToastMessage(''), 5500);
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
      // Fallback to first preset if clipboard permission denied
    }
    const fallback = SHOPPING_APP_PRESETS[0].shareText;
    setRawText(fallback);
    void triggerAutoFill(fallback);
  };

  const handleSelectSampleApp = (preset: ShoppingAppPreset) => {
    setRawText(preset.shareText);
    void triggerAutoFill(preset.shareText);
  };

  return (
    <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-50 via-rose-50/40 to-indigo-50/60 border border-orange-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="smart-paste-textarea"
          className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5"
        >
          <Sparkles className="w-4 h-4 text-orange-500" />
          <span>Full Product Link Sync (Size, Colour, Prose &amp; 4+ AI Images)</span>
          {detectedApp && (
            <span className="text-[11px] font-bold text-orange-600">
              · {detectedApp}
            </span>
          )}
        </label>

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
        placeholder="Paste URL from ANY shopping site (Amazon, Flipkart, Meesho, Myntra, Ajio, Nykaa...) to sync Size, Colour, Prose & 4+ Images (with AI similar image fallback)!"
        className="w-full p-3 rounded-xl border border-orange-200 bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none"
      />

      {/* Searchable 50 Shopping Apps Quick Test */}
      <div className="space-y-2 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={appSearch}
              onChange={(e) => setAppSearch(e.target.value)}
              placeholder={`Search Quick Test (${SHOPPING_APP_PRESETS.length} shopping apps)...`}
              aria-label="Search 50 shopping apps for quick test"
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
                ? 'Show Top 10'
                : `View All ${SHOPPING_APP_PRESETS.length} Apps`}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
          {filteredApps.length === 0 ? (
            <span className="text-[11px] text-slate-500 py-1">
              No matching shopping app found for &ldquo;{appSearch}&rdquo;. You can still paste any custom URL above!
            </span>
          ) : (
            filteredApps.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectSampleApp(preset)}
                className="px-2.5 py-1 rounded-lg bg-white border border-orange-200 hover:border-orange-500 hover:bg-orange-100/50 text-[11px] font-semibold text-navy-900 transition-colors cursor-pointer"
              >
                {preset.name}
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
