import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ParsedShareResult,
  SHOPPING_APP_PRESETS,
  ShoppingAppPreset,
  parseSmartShareInput,
} from '../utils/smartLinkParser';

interface SmartPasteBoxProps {
  onAutoFill: (result: ParsedShareResult) => void;
}

export const SmartPasteBox: React.FC<SmartPasteBoxProps> = ({ onAutoFill }) => {
  const [rawText, setRawText] = useState('');
  const [appSearch, setAppSearch] = useState('');
  const [showAllApps, setShowAllApps] = useState(false);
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

  const triggerAutoFill = (input: string) => {
    if (!input.trim()) return;
    const parsed = parseSmartShareInput(input);
    onAutoFill(parsed);
    setDetectedApp(parsed.source_platform);
    setToastMessage(
      'Details auto-filled from link! Please verify price & image before publishing.'
    );
    window.setTimeout(() => setToastMessage(''), 5000);
  };

  const handlePasteAndFill = async () => {
    if (rawText.trim()) {
      triggerAutoFill(rawText);
      return;
    }
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText && clipText.trim()) {
        setRawText(clipText.trim());
        triggerAutoFill(clipText.trim());
        return;
      }
    } catch {
      // Fallback to first preset if clipboard permission denied
    }
    const fallback = SHOPPING_APP_PRESETS[0].shareText;
    setRawText(fallback);
    triggerAutoFill(fallback);
  };

  const handleSelectSampleApp = (preset: ShoppingAppPreset) => {
    setRawText(preset.shareText);
    triggerAutoFill(preset.shareText);
  };

  return (
    <div className="p-4 rounded-2xl bg-orange-50/75 border border-orange-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="smart-paste-textarea"
          className="text-xs font-bold text-navy-900 flex items-center gap-1.5"
        >
          <Sparkles className="w-4 h-4 text-orange-500" />
          <span>Paste Product Link or App Share Text</span>
          {detectedApp && (
            <span className="text-[11px] font-semibold text-orange-600">
              · Detected: {detectedApp}
            </span>
          )}
        </label>

        <button
          type="button"
          onClick={handlePasteAndFill}
          className="px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
        >
          <ClipboardPaste className="w-3.5 h-3.5" />
          <span>Paste &amp; Auto-Fill</span>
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
            window.setTimeout(() => triggerAutoFill(pasted), 20);
          }
        }}
        placeholder="Paste URL or WhatsApp share text from any of 50+ shopping apps (Amazon, Flipkart, Meesho, Myntra, Nykaa, IndiaMART, Croma, Ajio...)"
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

        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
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
          className="p-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
