import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers,
  LayoutGrid,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import {
  ALL_CATEGORY_TABS,
  CATEGORY_GROUPS,
  Product,
  ProductCategory,
} from '../types';
import {
  calculateThanksCardsEarned,
  formatINR,
  getCustomerProductPricing,
  getSmartSizeOptionsForProduct,
  stripExternalStoreNames,
} from '../utils/pricing';
import { ensureFourProductImages, storage } from '../utils/storage';
import { ProductIllustration } from './ProductIllustration';
import { TimeBanner } from './TimeBanner';
import { TrustHighlightsBar } from './TrustHighlightsBar';
import {
  FALLBACK_CATEGORY_THUMB,
  getCategoryPhoto,
} from '../utils/categoryPhotos';

interface StorefrontProps {
  products: Product[];
  markupPercent: number;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (
    productId: string,
    quantity?: number,
    selectedSize?: string,
    selectedColor?: string
  ) => void;
  onBuyNow: (
    productId: string,
    quantity?: number,
    selectedSize?: string,
    selectedColor?: string
  ) => void;
  onSyncLatestItems: () => void;
  wishlistOnly?: boolean;
  onBackToStore?: () => void;
  onOpenAdmin?: () => void;
  onOpenPartners?: () => void;
  onProductModalOpenChange?: (isOpen: boolean) => void;
}

const COLOR_DOT_MAP: Record<string, string> = {
  navy: 'bg-blue-900',
  blue: 'bg-blue-600',
  sky: 'bg-sky-400',
  orange: 'bg-orange-500',
  tangerine: 'bg-orange-400',
  rust: 'bg-orange-700',
  red: 'bg-rose-600',
  crimson: 'bg-rose-600',
  ruby: 'bg-rose-700',
  pink: 'bg-pink-500',
  rose: 'bg-rose-400',
  green: 'bg-emerald-600',
  emerald: 'bg-emerald-500',
  mint: 'bg-teal-400',
  teal: 'bg-teal-600',
  yellow: 'bg-amber-400',
  gold: 'bg-amber-500',
  mustard: 'bg-yellow-600',
  black: 'bg-slate-900',
  charcoal: 'bg-slate-700',
  white: 'bg-slate-100 border border-slate-300',
  silver: 'bg-slate-300',
  violet: 'bg-violet-600',
  purple: 'bg-purple-600',
};

function getColorSwatchClass(colorName: string): string {
  const lower = colorName.toLowerCase();
  for (const [key, cls] of Object.entries(COLOR_DOT_MAP)) {
    if (lower.includes(key)) return cls;
  }
  return 'bg-gradient-to-tr from-orange-500 to-indigo-600';
}

const CATEGORY_BADGE_COLORS: Record<string, string> = {
  Kids: 'bg-amber-100 text-amber-800 border-amber-200',
  Men: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  Women: 'bg-rose-100 text-rose-800 border-rose-200',
  Winter: 'bg-orange-100 text-orange-800 border-orange-200',
  Grocery: 'bg-lime-100 text-lime-800 border-lime-200',
  Electronics: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  'Mobile & Laptops': 'bg-blue-100 text-blue-900 border-blue-200',
  Fashion: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
  Artificial: 'bg-pink-100 text-pink-800 border-pink-200',
  Jeans: 'bg-blue-100 text-blue-800 border-blue-200',
  Shirt: 'bg-sky-100 text-sky-800 border-sky-200',
  'Night Wear': 'bg-violet-100 text-violet-800 border-violet-200',
  Kurti: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Home & Kitchen': 'bg-orange-100 text-orange-800 border-orange-200',
  'Daily Essentials': 'bg-teal-100 text-teal-800 border-teal-200',
  Beauty: 'bg-rose-100 text-rose-800 border-rose-200',
};

export const Storefront: React.FC<StorefrontProps> = ({
  products,
  markupPercent,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onSyncLatestItems,
  wishlistOnly = false,
  onBackToStore,
  onOpenAdmin,
  onOpenPartners,
  onProductModalOpenChange,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'grouped'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Per-card active thumbnail index & expandable full description toggle
  const [cardImageIdx, setCardImageIdx] = useState<Record<string, number>>({});
  const [expandedDescIds, setExpandedDescIds] = useState<Record<string, boolean>>({});

  // Detail modal state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [modalImageIdx, setModalImageIdx] = useState(0);
  const [modalSize, setModalSize] = useState('');
  const [modalColor, setModalColor] = useState('');
  const [modalQty, setModalQty] = useState(1);

  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [isSyncingItems, setIsSyncingItems] = useState(false);
  const [syncDoneMsg, setSyncDoneMsg] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [categoryLayout, setCategoryLayout] = useState<'all-grid' | 'row'>('all-grid');
  const categoryStripRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateCategoryArrows = () => {
    const el = categoryStripRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateCategoryArrows();
    window.addEventListener('resize', updateCategoryArrows);
    return () => window.removeEventListener('resize', updateCategoryArrows);
  }, []);

  useEffect(() => {
    onProductModalOpenChange?.(Boolean(selectedProduct));
  }, [selectedProduct, onProductModalOpenChange]);

  useEffect(() => {
    const handleForceCloseModal = () => {
      setSelectedProduct(null);
    };
    window.addEventListener('homeshop:close-product-modal', handleForceCloseModal);
    return () =>
      window.removeEventListener('homeshop:close-product-modal', handleForceCloseModal);
  }, []);

  const scrollCategories = (direction: 'left' | 'right') => {
    const el = categoryStripRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'right' ? 220 : -220,
      behavior: 'smooth',
    });
  };

  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    storage.loadRecentSearches()
  );

  const recordSearchTerm = (rawTerm: string) => {
    const clean = rawTerm.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [
        clean,
        ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, 8);
      storage.saveRecentSearches(next);
      return next;
    });
  };

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) return;
    const handle = window.setTimeout(() => {
      recordSearchTerm(trimmed);
    }, 650);
    return () => window.clearTimeout(handle);
  }, [searchQuery]);

  const clearRecentSearches = () => {
    setRecentSearches([]);
    storage.saveRecentSearches([]);
  };

  const scoreProductBySearches = (product: Product, terms: string[]): number => {
    if (terms.length === 0) return 0;
    const haystack = `${product.title} ${product.category} ${product.description} ${
      product.prose || ''
    } ${(product.colors || []).join(' ')}`.toLowerCase();

    let score = 0;
    terms.forEach((term, idx) => {
      const weight = Math.max(1, terms.length - idx);
      const lowerTerm = term.toLowerCase();
      if (haystack.includes(lowerTerm)) {
        score += weight * 10;
      }
      const words = lowerTerm.split(/\s+/).filter((w) => w.length >= 2);
      for (const word of words) {
        if (product.title.toLowerCase().includes(word)) score += weight * 4;
        else if (product.category.toLowerCase().includes(word)) score += weight * 3;
        else if (haystack.includes(word)) score += weight * 2;
      }
    });
    return score;
  };

  const baseList = useMemo(() => {
    if (wishlistOnly) {
      return products.filter((p) => wishlistIds.includes(p.id));
    }
    return products;
  }, [products, wishlistIds, wishlistOnly]);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return baseList
      .filter((p) => {
        const matchesCat =
          selectedCategory === 'All' || p.category === selectedCategory;
        return (
          matchesCat &&
          (p.title.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q))
        );
      })
      .slice(0, 6);
  }, [baseList, searchQuery, selectedCategory]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = baseList.filter((p) => {
      const matchesCat =
        selectedCategory === 'All' || p.category === selectedCategory;
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.prose || '').toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    if (recentSearches.length === 0) return matched;
    return [...matched].sort(
      (a, b) =>
        scoreProductBySearches(b, recentSearches) -
        scoreProductBySearches(a, recentSearches)
    );
  }, [baseList, selectedCategory, searchQuery, recentSearches]);

  const suggestedProducts = useMemo(() => {
    if (baseList.length === 0) return [];
    if (recentSearches.length > 0) {
      const scored = baseList
        .map((p) => ({
          product: p,
          score: scoreProductBySearches(p, recentSearches),
        }))
        .sort((a, b) => b.score - a.score);
      return scored.slice(0, 8).map((s) => s.product);
    }
    return [...baseList]
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 8);
  }, [baseList, recentSearches]);

  const groupedSections = useMemo(() => {
    return CATEGORY_GROUPS.map((group) => ({
      ...group,
      items: filteredProducts.filter((p) =>
        group.categories.includes(p.category)
      ),
    })).filter((g) => g.items.length > 0);
  }, [filteredProducts]);

  const resolveProductSizes = (product: Product): string[] => {
    const cleanT = stripExternalStoreNames(product.title);
    const smart = getSmartSizeOptionsForProduct(product.category, cleanT);
    const existing = (product.sizes || []).filter((s) => s && s.trim() && s.toLowerCase() !== 'standard');
    if (existing.length === 0) return smart;
    const isFootwearOrKidsOrJeans =
      product.category === 'Kids' ||
      product.category === 'Jeans' ||
      /\b(shoe|sneaker|slipper|sandal|chappal|loafer|footwear)\b/i.test(`${product.category} ${cleanT}`);
    if (isFootwearOrKidsOrJeans) {
      const hasRightPattern = existing.some((s) =>
        /\b(year|y|uk|eu|\d{2})\b/i.test(s)
      );
      return hasRightPattern ? existing : smart;
    }
    return existing;
  };

  const handleQuickAdd = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    const smartSizes = resolveProductSizes(product);
    onAddToCart(
      product.id,
      1,
      smartSizes[0],
      product.colors?.[0]
    );
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === product.id ? null : prev));
    }, 1200);
  };

  const handleSyncItemsClick = () => {
    setIsSyncingItems(true);
    setSyncDoneMsg(false);
    window.setTimeout(() => {
      onSyncLatestItems();
      setIsSyncingItems(false);
      setSyncDoneMsg(true);
      window.setTimeout(() => setSyncDoneMsg(false), 2000);
    }, 450);
  };

  const openDetailModal = (product: Product) => {
    const smartSizes = resolveProductSizes(product);
    setSelectedProduct(product);
    setModalImageIdx(cardImageIdx[product.id] ?? 0);
    setModalSize(smartSizes[0] || '');
    setModalColor(product.colors?.[0] || '');
    setModalQty(1);
  };

  const renderColorfulProductCard = (product: Product, featuredTrending = false) => {
    const pricing = getCustomerProductPricing(product, markupPercent);
    const isWishlisted = wishlistIds.includes(product.id);
    const isOutOfStock = product.stock_quantity <= 0;
    const isAdded = recentlyAddedId === product.id;
    const cleanTitle = stripExternalStoreNames(product.title);
    const cleanProse = stripExternalStoreNames(
      product.prose ||
        product.description ||
        `${cleanTitle} — Genuine quality verified by The Meet Multi Business Hub Pvt. Ltd. with 15%–25% Extra Discount by This App.`
    );
    const smartSizes = resolveProductSizes(product);
    const isExpanded = Boolean(expandedDescIds[product.id]);

    const gallery = ensureFourProductImages(product.image_url, product.images);
    const activeIdx = Math.min(cardImageIdx[product.id] ?? 0, gallery.length - 1);
    const activeImage = gallery[activeIdx] || product.image_url;
    const badgeColor =
      CATEGORY_BADGE_COLORS[product.category] ||
      'bg-slate-100 text-navy-900 border-slate-200';

    const earnedCards = calculateThanksCardsEarned(pricing.finalPrice);

    return (
      <article
        key={product.id}
        onClick={() => openDetailModal(product)}
        className={`group min-w-0 bg-white border ${
          featuredTrending
            ? 'border-orange-300 ring-1 ring-orange-200/70 shadow-md'
            : 'border-orange-200/80 shadow-sm'
        } hover:border-orange-500 rounded-2xl overflow-hidden flex flex-col justify-between hover:shadow-xl hover:shadow-orange-500/15 transition-all cursor-pointer`}
      >
        <div className="min-w-0">
          {/* Big, Clear, Bright Product Image Stage (4 Showcase Grid) */}
          <div
            className={`relative ${
              featuredTrending ? 'h-52 sm:h-72' : 'h-48 sm:h-64'
            } border-b border-orange-100 overflow-hidden bg-gradient-to-b from-white via-amber-50/20 to-white`}
          >
            <ProductIllustration
              imageUrl={activeImage}
              title={cleanTitle}
              className="!p-2 sm:!p-3 brightness-[1.04] contrast-[1.03]"
            />

            {/* Top-Left Colorful Discount Pill */}
            <span className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded-lg bg-gradient-to-r from-orange-500 to-rose-500 text-white text-[10px] sm:text-xs font-black shadow-sm">
              {pricing.appDiscountPercent}% App OFF
            </span>

            {/* Top-Right Wishlist Button */}
            <button
              type="button"
              aria-label={
                isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'
              }
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist(product.id);
              }}
              className={`absolute top-2 right-2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border shadow-sm transition-colors cursor-pointer ${
                isWishlisted
                  ? 'bg-rose-500 border-rose-500 text-white'
                  : 'bg-white/95 border-orange-200 text-slate-600 hover:text-rose-500'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                  isWishlisted ? 'fill-current' : ''
                }`}
              />
            </button>

            {/* Bottom-Right Image Count Indicator */}
            <span className="absolute bottom-1.5 right-1.5 z-20 px-1.5 py-0.5 rounded-md bg-navy-900/80 text-white text-[9px] font-bold backdrop-blur-xs">
              {activeIdx + 1}/{gallery.length} Photos
            </span>
          </div>

          {/* Interactive 4+ Thumbnail Strip directly on card */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="grid grid-cols-4 gap-1 px-2 pt-2 bg-gradient-to-r from-orange-50/50 via-white to-sky-50/50"
          >
            {gallery.slice(0, 4).map((thumbUrl, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`View photo ${idx + 1} of ${cleanTitle}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setCardImageIdx((prev) => ({ ...prev, [product.id]: idx }));
                }}
                className={`h-9 sm:h-11 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                  activeIdx === idx
                    ? 'border-orange-500 ring-2 ring-orange-300/60 scale-[1.03]'
                    : 'border-slate-200 opacity-80 hover:opacity-100'
                }`}
              >
                <ProductIllustration
                  imageUrl={thumbUrl}
                  title={`${cleanTitle} view ${idx + 1}`}
                  className="!p-0.5 brightness-[1.03]"
                />
              </button>
            ))}
          </div>

          {/* Product Details & Deep Description in Clear Small Font */}
          <div className="p-2.5 sm:p-3.5 space-y-1.5 min-w-0">
            <div className="flex items-center justify-between gap-1 min-w-0">
              <span
                className={`inline-flex items-center gap-1 pl-0.5 pr-2 py-0.5 rounded-full border text-[9px] sm:text-[10px] font-bold truncate ${badgeColor}`}
              >
                <img
                  src={getCategoryPhoto(product.category)}
                  alt={product.category}
                  loading="eager"
                  className="w-3.5 h-3.5 rounded-full object-cover object-top shrink-0"
                />
                <span className="truncate">{product.category}</span>
              </span>
              <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-xs font-bold text-amber-600 tabular-nums shrink-0">
                <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                {product.rating.toFixed(1)}
              </span>
            </div>

            <h3 className="text-xs sm:text-sm font-black text-navy-900 leading-snug line-clamp-2 group-hover:text-orange-600 transition-colors">
              {cleanTitle}
            </h3>

            {/* Deep Full Description in Readable Small Font + Quick Expand */}
            <div onClick={(e) => e.stopPropagation()} className="space-y-0.5">
              <p
                className={`text-[10px] sm:text-[11px] text-slate-600 leading-snug ${
                  isExpanded ? '' : 'line-clamp-3'
                }`}
              >
                {cleanProse}
              </p>
              {cleanProse.length > 90 && (
                <button
                  type="button"
                  onClick={() =>
                    setExpandedDescIds((prev) => ({
                      ...prev,
                      [product.id]: !prev[product.id],
                    }))
                  }
                  className="text-[9.5px] font-extrabold text-orange-600 hover:underline cursor-pointer"
                >
                  {isExpanded ? 'Show less' : 'Read full details →'}
                </button>
              )}
            </div>

            {/* Category-Smart Sizes & Colors */}
            <div className="flex items-center justify-between gap-1.5 pt-0.5 min-w-0">
              {product.colors && product.colors.length > 0 && (
                <div className="flex items-center gap-1 shrink-0" title={product.colors.join(', ')}>
                  {product.colors.slice(0, 4).map((col, idx) => (
                    <span
                      key={idx}
                      className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full shadow-2xs ${getColorSwatchClass(col)}`}
                    />
                  ))}
                </div>
              )}
              {smartSizes.length > 0 && (
                <span className="text-[9px] sm:text-[10px] font-bold text-slate-600 truncate">
                  Size: {smartSizes.slice(0, 4).join(' · ')}
                </span>
              )}
            </div>

            {/* Bold Pricing & Thanks Cards Earned */}
            <div className="flex items-baseline justify-between gap-1 flex-wrap pt-0.5">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-base sm:text-lg font-black text-navy-900 tabular-nums">
                  {formatINR(pricing.finalPrice)}
                </span>
                <span className="text-[10px] sm:text-xs text-slate-400 line-through tabular-nums">
                  {formatINR(pricing.mrp)}
                </span>
              </div>
              <span className="text-[9px] sm:text-[10px] font-black text-emerald-700">
                {pricing.appDiscountPercent}% OFF
                {earnedCards > 0 ? ` · +${earnedCards} Cards` : ''}
              </span>
            </div>

            <p className="text-[9px] font-bold text-indigo-700 truncate">
              15%–25% Extra by This App · COD · 7 Days Return · {product.stock_quantity} left
            </p>
          </div>
        </div>

        {/* Raised, Generously Spaced Add Cart & Buy Now CTAs */}
        <div className="px-2 pb-4 sm:px-3.5 sm:pb-5 pt-1.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => handleQuickAdd(e, product)}
            className={`h-10 sm:h-11 px-2 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 shadow-sm transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap ${
              isAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-navy-900 hover:bg-indigo-800 text-white'
            }`}
          >
            {isAdded ? (
              <>
                <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>{isOutOfStock ? 'Out' : 'Add Cart'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => {
              e.stopPropagation();
              onBuyNow(
                product.id,
                1,
                smartSizes[0],
                product.colors?.[0]
              );
            }}
            className="h-10 sm:h-11 px-2 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white text-[11px] sm:text-xs font-black flex items-center justify-center shadow-sm transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            Buy Now
          </button>
        </div>
      </article>
    );
  };

  const showTopFourTrending =
    viewMode === 'grid' &&
    selectedCategory === 'All' &&
    !searchQuery.trim() &&
    !wishlistOnly &&
    filteredProducts.length > 0;
  const topFourTrendingProducts = showTopFourTrending
    ? filteredProducts.slice(0, 4)
    : [];
  const remainingGridProducts = showTopFourTrending
    ? filteredProducts.slice(4)
    : filteredProducts;

  return (
    <div className="space-y-3.5 sm:space-y-5 pb-32 lg:pb-16 w-full min-w-0">
      {/* Persistent Trust Highlights (COD, 7 Days Easy Return, Superfast Refund, 24x7 Support) */}
      <TrustHighlightsBar />

      {!wishlistOnly && (
        <TimeBanner onSelectCategory={(cat) => setSelectedCategory(cat)} />
      )}

      {wishlistOnly && (
        <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-rose-50 via-white to-orange-50 border border-rose-200 rounded-2xl p-3.5 sm:p-4">
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-extrabold text-navy-900 truncate">
              Saved Wishlist ({filteredProducts.length})
            </h1>
            <p className="text-xs text-rose-600 font-semibold truncate">
              15%–25% Extra Discount by This App ready on every item
            </p>
          </div>
          {onBackToStore && (
            <button
              type="button"
              onClick={onBackToStore}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 text-white text-xs font-bold hover:brightness-110 transition-all shrink-0 cursor-pointer"
            >
              Back to Store
            </button>
          )}
        </div>
      )}

      {/* Search Bar & Colorful Category Tabs */}
      <div className="bg-white/90 backdrop-blur-sm border border-orange-200/80 rounded-2xl p-2.5 sm:p-4 space-y-2.5 w-full min-w-0 shadow-xs">
        <div className="relative">
          <div className="flex items-center gap-2 bg-gradient-to-r from-orange-50/70 to-sky-50/70 border border-orange-200 focus-within:border-orange-500 focus-within:bg-white rounded-xl px-3 h-10 sm:h-11 transition-colors">
            <Search className="w-4 h-4 text-orange-500 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => {
                window.setTimeout(() => setShowSuggestions(false), 160);
              }}
              placeholder={
                selectedCategory === 'All'
                  ? 'Search kids, men, women, jeans, shirt, kurti, winter...'
                  : `Search in ${selectedCategory}...`
              }
              aria-label="Search products"
              className="w-full min-w-0 bg-transparent text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="w-6 h-6 rounded-md hover:bg-orange-100 flex items-center justify-center text-slate-500 shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {recentSearches.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1.5">
              <span className="text-[9px] sm:text-[10px] font-black text-emerald-700 whitespace-nowrap shrink-0">
                Your Searches:
              </span>
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setSearchQuery(term);
                    recordSearchTerm(term);
                  }}
                  className="px-2 py-0.5 rounded-lg bg-orange-50 border border-orange-200 hover:bg-orange-500 hover:text-white text-[9px] sm:text-[10px] font-bold text-navy-900 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {term}
                </button>
              ))}
              <button
                type="button"
                onClick={clearRecentSearches}
                className="text-[9px] font-bold text-slate-400 hover:text-rose-600 whitespace-nowrap shrink-0 ml-auto cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}

          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-30 bg-white border border-orange-200 rounded-xl shadow-xl overflow-hidden">
              <div className="px-3 py-1.5 bg-orange-50 border-b border-orange-100 text-[10px] font-bold text-orange-700">
                Top Matches ({suggestions.length})
              </div>
              <ul className="divide-y divide-slate-100">
                {suggestions.map((item) => {
                  const pricing = getCustomerProductPricing(item, markupPercent);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          recordSearchTerm(item.title);
                          setSearchQuery(item.title);
                          setShowSuggestions(false);
                          openDetailModal(item);
                        }}
                        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-orange-50/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-9 h-9 rounded-lg overflow-hidden border border-orange-200 shrink-0 bg-white">
                            <ProductIllustration
                              imageUrl={item.image_url}
                              title={item.title}
                              className="!p-1"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-navy-900 truncate">
                              {item.title}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate">
                              {item.category}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-orange-600 tabular-nums shrink-0">
                          {formatINR(pricing.finalPrice)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Animated Ultra-Realistic Round Category Photos — All 17 Visible Grid + Slide Strip Toggle */}
        <div className="relative group/catstrip">
          <div className="flex items-center justify-between px-0.5 pb-1.5 gap-2">
            <span className="text-[10px] sm:text-xs font-extrabold text-navy-900 uppercase tracking-wide flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-orange-500" />
              All Categories ({ALL_CATEGORY_TABS.length})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setCategoryLayout((prev) =>
                    prev === 'all-grid' ? 'row' : 'all-grid'
                  )
                }
                className="px-2 h-6 sm:h-7 rounded-full border border-orange-300 bg-orange-50 hover:bg-orange-500 hover:text-white text-orange-700 text-[10px] font-extrabold transition-colors cursor-pointer whitespace-nowrap"
              >
                {categoryLayout === 'all-grid' ? 'Slide Row' : 'Show All 17'}
              </button>
              {categoryLayout === 'row' && (
                <>
                  <button
                    type="button"
                    onClick={() => scrollCategories('left')}
                    disabled={!canScrollLeft}
                    aria-label="Scroll categories left"
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                      canScrollLeft
                        ? 'bg-white border-orange-300 text-orange-600 hover:bg-orange-500 hover:text-white shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-300 cursor-default'
                    }`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollCategories('right')}
                    disabled={!canScrollRight}
                    aria-label="Scroll categories right for more"
                    className={`px-2 h-6 sm:h-7 rounded-full border text-[10px] font-extrabold flex items-center gap-0.5 transition-all cursor-pointer ${
                      canScrollRight
                        ? 'bg-gradient-to-r from-orange-500 to-rose-500 border-orange-500 text-white shadow-sm animate-pulse'
                        : 'bg-slate-50 border-slate-200 text-slate-300 cursor-default'
                    }`}
                  >
                    <span className="hidden sm:inline">More</span>
                    <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {categoryLayout === 'row' && canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollCategories('left')}
              aria-label="Previous categories"
              className="flex absolute left-0 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 border border-orange-300 text-orange-600 shadow-md items-center justify-center hover:bg-orange-500 hover:text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          {categoryLayout === 'row' && canScrollRight && (
            <motion.button
              type="button"
              onClick={() => scrollCategories('right')}
              aria-label="Next categories"
              animate={{ x: [0, 3, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              className="flex absolute right-0 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-lg items-center justify-center ring-2 ring-white cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          )}

          <div
            ref={categoryStripRef}
            onScroll={updateCategoryArrows}
            role="tablist"
            aria-label="Product categories with ultra realistic photos"
            className={
              categoryLayout === 'all-grid'
                ? 'grid grid-cols-5 sm:grid-cols-6 md:grid-cols-9 gap-x-1.5 gap-y-2.5 pt-1 pb-1'
                : 'flex items-start gap-2.5 sm:gap-3.5 overflow-x-auto no-scrollbar pt-1 pb-1.5 px-1'
            }
          >
            {ALL_CATEGORY_TABS.map((cat, idx) => {
              const active = selectedCategory === cat;
              const photoSrc = getCategoryPhoto(cat);
              return (
                <motion.button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  whileHover={{ y: -2, scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className={`flex flex-col items-center gap-1 group cursor-pointer ${
                    categoryLayout === 'row' ? 'shrink-0 w-16 sm:w-20' : 'w-full min-w-0'
                  }`}
                >
                  <motion.div
                    animate={
                      active
                        ? { scale: [1.03, 1.08, 1.03], y: [0, -2, 0] }
                        : { y: [0, -1.5, 0] }
                    }
                    transition={{
                      duration: 2.8,
                      repeat: Infinity,
                      delay: (idx % 6) * 0.25,
                      ease: 'easeInOut',
                    }}
                    className={`w-12 h-12 sm:w-15 sm:h-15 aspect-square rounded-full p-0.5 overflow-hidden transition-all shadow-sm ${
                      active
                        ? 'bg-gradient-to-tr from-orange-500 via-rose-500 to-indigo-600 ring-2 ring-orange-300 shadow-orange-500/30 shadow-md'
                        : 'bg-gradient-to-tr from-orange-300 via-amber-200 to-sky-300 group-hover:from-orange-500 group-hover:to-rose-500'
                    }`}
                  >
                    <img
                      src={photoSrc}
                      alt={cat}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.src !== FALLBACK_CATEGORY_THUMB) {
                          img.src = FALLBACK_CATEGORY_THUMB;
                        }
                      }}
                      className="block w-full h-full rounded-full object-cover object-top bg-white brightness-[1.03] contrast-[1.03]"
                    />
                  </motion.div>
                  <span
                    className={`text-[9.5px] sm:text-[11px] font-bold leading-tight text-center line-clamp-2 ${
                      active ? 'text-orange-600 font-extrabold' : 'text-navy-900'
                    }`}
                  >
                    {cat}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact Mini Suggested Products Strip (triggered by your searches & top picks) */}
      {!wishlistOnly && suggestedProducts.length > 0 && (
        <section
          aria-label="Suggested Products"
          className="bg-gradient-to-r from-amber-50/90 via-white to-orange-50/90 border border-orange-200 rounded-2xl p-2.5 sm:p-3 space-y-2 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-orange-500 shrink-0 animate-pulse" />
              <h3 className="text-xs sm:text-sm font-black text-navy-900 truncate">
                {recentSearches.length > 0
                  ? `Suggested For Your Search: "${recentSearches[0]}"`
                  : 'Suggested Quick Picks'}
              </h3>
            </div>
            <span className="text-[9px] sm:text-[10px] font-black text-orange-600 shrink-0">
              Tap to View / Add →
            </span>
          </div>

          <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {suggestedProducts.map((item) => {
              const pricing = getCustomerProductPricing(item, markupPercent);
              const isAddedMini = recentlyAddedId === item.id;
              return (
                <div
                  key={`sug-${item.id}`}
                  onClick={() => openDetailModal(item)}
                  className="w-28 sm:w-32 shrink-0 bg-white border border-orange-200/80 hover:border-orange-500 rounded-xl p-1.5 flex flex-col justify-between gap-1 shadow-2xs hover:shadow-md transition-all cursor-pointer"
                >
                  <div>
                    <div className="relative h-20 sm:h-24 rounded-lg overflow-hidden bg-white border border-slate-100">
                      <ProductIllustration
                        imageUrl={item.image_url}
                        title={item.title}
                        className="!p-1 brightness-[1.03]"
                      />
                      <span className="absolute top-1 left-1 px-1 py-0.2 rounded bg-rose-500 text-white text-[8px] font-black">
                        {pricing.appDiscountPercent}% OFF
                      </span>
                    </div>
                    <p className="text-[10px] font-bold text-navy-900 line-clamp-1 mt-1">
                      {item.title}
                    </p>
                    <p className="text-[9px] text-slate-500 line-clamp-1">
                      {item.category}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-1 pt-0.5">
                    <span className="text-[11px] font-black text-navy-900 tabular-nums">
                      {formatINR(pricing.finalPrice)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleQuickAdd(e, item)}
                      aria-label={`Quick add ${item.title}`}
                      className={`px-1.5 py-0.5 rounded-md text-[9px] font-black cursor-pointer transition-colors ${
                        isAddedMini
                          ? 'bg-emerald-600 text-white'
                          : 'bg-orange-500 hover:bg-orange-600 text-white'
                      }`}
                    >
                      {isAddedMini ? '✓' : '+ Add'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Control Strip: Title + View Mode (4-Big-Showcase / Groups) + Sync */}
      <div className="flex items-center justify-between gap-1.5 px-1 min-w-0">
        <div className="min-w-0 flex items-baseline gap-2">
          <h2 className="text-sm sm:text-lg font-extrabold text-navy-900 truncate">
            {wishlistOnly
              ? 'Wishlist'
              : recentSearches.length > 0 && selectedCategory === 'All' && !searchQuery
              ? `Recommended · "${recentSearches[0]}"`
              : selectedCategory === 'All'
              ? 'Trending Storefront'
              : selectedCategory}
          </h2>
          <span className="text-[11px] sm:text-xs font-bold text-orange-600 tabular-nums shrink-0">
            ({filteredProducts.length} items)
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-white border border-orange-200 rounded-xl p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-bold flex items-center gap-1 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-gradient-to-r from-navy-900 to-indigo-700 text-white'
                  : 'text-slate-600'
              }`}
              title="4 Products Big Full-Screen Showcase"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>4 Big View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grouped')}
              className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-bold flex items-center gap-1 cursor-pointer ${
                viewMode === 'grouped'
                  ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white'
                  : 'text-slate-600'
              }`}
              title="Category Group View"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Groups</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleSyncItemsClick}
            disabled={isSyncingItems}
            className="px-2.5 py-1.5 rounded-xl bg-white border border-sky-200 hover:border-sky-500 text-navy-900 text-[10px] sm:text-xs font-bold flex items-center gap-1 shadow-2xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-sky-600 ${
                isSyncingItems ? 'animate-spin' : ''
              }`}
            />
            <span>{syncDoneMsg ? 'Synced' : 'Sync'}</span>
          </button>
        </div>
      </div>

      {/* Product Grid — 2x2 Big Clear Bright Showcase (4 products visible cleanly) */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white border border-orange-200 rounded-2xl p-6 sm:p-10 text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-100 to-rose-100 text-orange-600 flex items-center justify-center mx-auto">
            <Sparkles className="w-7 h-7" />
          </div>
          <p className="text-base font-extrabold text-navy-900">
            {wishlistOnly
              ? 'No items in your wishlist yet.'
              : products.length === 0
              ? 'Demo Products Deleted · Store Ready for Your Real Products!'
              : 'No matching products found.'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {products.length === 0
              ? 'Ab aap Admin Panel mein kisi bhi shopping app ka link paste karke ya Partner Portal se apne original products add kar sakte hain.'
              : 'Try clearing your search or category filter.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {products.length === 0 && !wishlistOnly ? (
              <>
                {onOpenAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 text-white text-xs font-bold hover:brightness-110 transition-all cursor-pointer shadow-sm"
                  >
                    + Add Product via Link Sync (Admin)
                  </button>
                )}
                {onOpenPartners && (
                  <button
                    type="button"
                    onClick={onOpenPartners}
                    className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-indigo-800 text-white text-xs font-bold transition-all cursor-pointer"
                  >
                    Reseller / Manufacturer Portal
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                  if (wishlistOnly && onBackToStore) onBackToStore();
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 text-white text-xs font-bold hover:brightness-110 transition-all cursor-pointer"
              >
                {wishlistOnly ? 'Explore Store' : 'Show All Products'}
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'grouped' ? (
        <div className="space-y-5">
          {groupedSections.map((group) => (
            <section
              key={group.id}
              className="space-y-3 bg-gradient-to-br from-white via-orange-50/30 to-sky-50/30 border border-orange-200/70 rounded-2xl p-2.5 sm:p-4"
            >
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={getCategoryPhoto(group.categories[0])}
                    alt={group.label}
                    loading="eager"
                    className="w-7 h-7 rounded-full object-cover object-top ring-2 ring-orange-300 shrink-0"
                  />
                  <h3 className="text-xs sm:text-base font-extrabold text-navy-900 truncate">
                    {group.label}
                  </h3>
                </div>
                <span className="text-[10px] sm:text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-rose-500 px-2.5 py-0.5 rounded-lg shrink-0">
                  {group.items.length} items
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
                {group.items.map((item) => renderColorfulProductCard(item, false))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Top 4 Trending Home Showcase (Large Bright Photos + Bold Price & Title + Smart Sizes + Full Details) */}
          {showTopFourTrending && (
            <section
              aria-label="Top 4 Trending Picks"
              className="rounded-3xl bg-gradient-to-br from-orange-50/80 via-white to-amber-50/70 border border-orange-300/80 p-2.5 sm:p-4 space-y-3 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-orange-500 to-rose-500 text-white text-[10px] font-black uppercase tracking-wide shrink-0">
                    Top 4 Trending
                  </span>
                  <h3 className="text-xs sm:text-base font-black text-navy-900 truncate">
                    Featured Bestsellers · 15%–25% Extra by This App
                  </h3>
                </div>
                <span className="text-[10px] font-bold text-emerald-700 shrink-0 hidden sm:inline">
                  COD · 7 Days Return
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
                {topFourTrendingProducts.map((item) =>
                  renderColorfulProductCard(item, true)
                )}
              </div>
            </section>
          )}

          {remainingGridProducts.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
              {remainingGridProducts.map((item) =>
                renderColorfulProductCard(item, false)
              )}
            </div>
          )}
        </div>
      )}

      {/* Rich Product Detail Modal (4+ Gallery Images, Category-Smart Sizes, Colors, Deep Details, Raised Sticky Buy Now) */}
      {selectedProduct && (() => {
        const gallery = ensureFourProductImages(
          selectedProduct.image_url,
          selectedProduct.images
        );
        const currentModalImg =
          gallery[Math.min(modalImageIdx, gallery.length - 1)] ||
          selectedProduct.image_url;
        const pricing = getCustomerProductPricing(
          selectedProduct,
          markupPercent
        );
        const cleanTitle = stripExternalStoreNames(selectedProduct.title);
        const cleanProse = stripExternalStoreNames(
          selectedProduct.prose || selectedProduct.description || ''
        );
        const sizes = resolveProductSizes(selectedProduct);
        const colors = selectedProduct.colors || ['Royal Navy', 'Sunset Orange'];
        const activeModalSize = sizes.includes(modalSize) ? modalSize : sizes[0];

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={cleanTitle}
            onClick={() => setSelectedProduct(null)}
            className="fixed inset-0 z-50 bg-navy-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl border border-orange-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-orange-50 via-white to-indigo-50 border-b border-orange-100 shrink-0">
                <span className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-orange-500" />
                  {selectedProduct.category}
                  {selectedProduct.ai_generated_images && (
                    <span className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-100 text-violet-800 text-[10px] font-bold">
                      <Sparkles className="w-3 h-3" />
                      AI Images
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  aria-label="Close product details"
                  onClick={() => setSelectedProduct(null)}
                  className="w-9 h-9 rounded-xl hover:bg-orange-100 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-5 flex-1">
                {/* Left: Big Clear Shining Gallery + 4+ Thumbnails */}
                <div className="space-y-3">
                  <div className="aspect-square rounded-2xl overflow-hidden border-2 border-orange-200 bg-white shadow-sm">
                    <ProductIllustration
                      imageUrl={currentModalImg}
                      title={cleanTitle}
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {gallery.slice(0, 6).map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setModalImageIdx(idx)}
                        className={`aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                          modalImageIdx === idx
                            ? 'border-orange-500 ring-2 ring-orange-200 scale-[1.03]'
                            : 'border-slate-200 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <ProductIllustration
                          imageUrl={imgUrl}
                          title={`${cleanTitle} ${idx + 1}`}
                          className="!p-1"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right: Title, Category-Smart Sizes, Colors, Deep Details & Price */}
                <div className="space-y-3.5">
                  <h2 className="text-lg sm:text-xl font-black text-navy-900 leading-snug">
                    {cleanTitle}
                  </h2>

                  <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {selectedProduct.rating.toFixed(1)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedProduct.reviews_count} verified ratings</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 font-bold">
                      {selectedProduct.stock_quantity} in stock
                    </span>
                  </div>

                  {/* Select Category-Smart Size */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-navy-900">
                      Select {selectedProduct.category} Size:{' '}
                      <span className="text-orange-600">{activeModalSize}</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {sizes.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setModalSize(sz)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            activeModalSize === sz
                              ? 'bg-navy-900 border-navy-900 text-white shadow-xs'
                              : 'bg-white border-slate-200 text-navy-900 hover:border-orange-400'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Select Color */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-navy-900">
                      Select Colour:{' '}
                      <span className="text-orange-600">{modalColor}</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {colors.map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setModalColor(col)}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-all cursor-pointer ${
                            modalColor === col
                              ? 'bg-orange-50 border-orange-500 text-orange-700 shadow-xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-orange-300'
                          }`}
                        >
                          <span
                            className={`w-3 h-3 rounded-full shrink-0 ${getColorSwatchClass(
                              col
                            )}`}
                          />
                          <span>{col}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Deep Full Product Details & Specifications */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <p className="text-[11px] font-black text-navy-900 uppercase tracking-wide">
                      Full Product Description &amp; Deep Details
                    </p>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {cleanProse}
                    </p>
                    <ul className="grid grid-cols-1 gap-1 pt-1 border-t border-slate-200/80 text-[11px] font-semibold text-navy-900">
                      <li>• Verified Quality Finish &amp; Multi-Point Dispatch Check</li>
                      <li>• Available Sizes ({sizes.join(', ')}) · Colours ({colors.join(', ')})</li>
                      <li>• 15%–25% Extra Discount by This App + 7 Days Easy Return &amp; Superfast Refund</li>
                    </ul>
                  </div>

                  {/* Pricing Card */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-orange-50 via-rose-50/70 to-amber-50 border border-orange-200 space-y-1.5">
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <span className="text-2xl font-black text-navy-900 tabular-nums">
                        {formatINR(pricing.finalPrice)}
                      </span>
                      <span className="text-sm text-slate-400 line-through tabular-nums">
                        {formatINR(pricing.listingPrice)}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-orange-500 text-white text-xs font-extrabold">
                        {pricing.appDiscountPercent}% OFF by This App
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-600">
                      MRP{' '}
                      <span className="line-through">
                        {formatINR(pricing.mrp)}
                      </span>{' '}
                      · 15%–25% Extra Discount by This App Applied
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Free Delivery · Cash on Delivery</span>
                    </div>
                    <div className="flex items-center gap-2 border border-slate-200 rounded-xl p-1">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                        className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold tabular-nums">
                        {modalQty}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() =>
                          setModalQty((q) =>
                            Math.min(selectedProduct.stock_quantity || 10, q + 1)
                          )
                        }
                        className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Raised Modal Bottom Bar (Safe Clearance Above Phone Back/Nav Buttons) */}
              <div className="px-4 sm:px-6 pt-3 pb-7 sm:pb-5 border-t border-orange-100 bg-white grid grid-cols-2 gap-3 shrink-0 shadow-[0_-4px_16px_rgba(15,27,76,0.06)]">
                <button
                  type="button"
                  disabled={selectedProduct.stock_quantity <= 0}
                  onClick={() => {
                    onAddToCart(
                      selectedProduct.id,
                      modalQty,
                      activeModalSize,
                      modalColor
                    );
                    setSelectedProduct(null);
                  }}
                  className="h-12 rounded-xl border-2 border-navy-900 text-navy-900 hover:bg-navy-900 hover:text-white text-xs sm:text-sm font-black transition-colors cursor-pointer disabled:opacity-50"
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  disabled={selectedProduct.stock_quantity <= 0}
                  onClick={() => {
                    const id = selectedProduct.id;
                    setSelectedProduct(null);
                    onBuyNow(id, modalQty, activeModalSize, modalColor);
                  }}
                  className="h-12 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white text-xs sm:text-sm font-black shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  Buy Now · {formatINR(pricing.finalPrice * modalQty)}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
