import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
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
import { formatINR, getCustomerProductPricing } from '../utils/pricing';
import { ensureFourProductImages } from '../utils/storage';
import { ProductIllustration } from './ProductIllustration';
import { TimeBanner } from './TimeBanner';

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
  Jeans: 'bg-blue-100 text-blue-800 border-blue-200',
  Shirt: 'bg-sky-100 text-sky-800 border-sky-200',
  'Night Wear': 'bg-violet-100 text-violet-800 border-violet-200',
  Winter: 'bg-orange-100 text-orange-800 border-orange-200',
  Kurti: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Artificial: 'bg-pink-100 text-pink-800 border-pink-200',
  Electronics: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  'Home & Kitchen': 'bg-orange-100 text-orange-800 border-orange-200',
  Fashion: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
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
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'grouped'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Per-card active thumbnail index (for 4+ image switcher directly on card)
  const [cardImageIdx, setCardImageIdx] = useState<Record<string, number>>({});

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
    return baseList.filter((p) => {
      const matchesCat =
        selectedCategory === 'All' || p.category === selectedCategory;
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [baseList, selectedCategory, searchQuery]);

  const groupedSections = useMemo(() => {
    return CATEGORY_GROUPS.map((group) => ({
      ...group,
      items: filteredProducts.filter((p) =>
        group.categories.includes(p.category)
      ),
    })).filter((g) => g.items.length > 0);
  }, [filteredProducts]);

  const handleQuickAdd = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    onAddToCart(
      product.id,
      1,
      product.sizes?.[0],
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
    setSelectedProduct(product);
    setModalImageIdx(cardImageIdx[product.id] ?? 0);
    setModalSize(product.sizes?.[0] || '');
    setModalColor(product.colors?.[0] || '');
    setModalQty(1);
  };

  const renderColorfulProductCard = (product: Product) => {
    const pricing = getCustomerProductPricing(product, markupPercent);
    const isWishlisted = wishlistIds.includes(product.id);
    const isOutOfStock = product.stock_quantity <= 0;
    const isAdded = recentlyAddedId === product.id;

    const gallery = ensureFourProductImages(product.image_url, product.images);
    const activeIdx = Math.min(cardImageIdx[product.id] ?? 0, gallery.length - 1);
    const activeImage = gallery[activeIdx] || product.image_url;
    const badgeColor =
      CATEGORY_BADGE_COLORS[product.category] ||
      'bg-slate-100 text-navy-900 border-slate-200';

    return (
      <article
        key={product.id}
        onClick={() => openDetailModal(product)}
        className="group min-w-0 bg-white border border-orange-200/70 hover:border-orange-400 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-xl hover:shadow-orange-500/10 transition-all cursor-pointer"
      >
        <div className="min-w-0">
          {/* Big, Clear, Shining Product Image Stage */}
          <div className="relative h-40 sm:h-52 border-b border-orange-100 overflow-hidden bg-white">
            <ProductIllustration
              imageUrl={activeImage}
              title={product.title}
              className="!p-2 sm:!p-3"
            />

            {/* Top-Left Colorful Discount Pill */}
            <span className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded-lg bg-gradient-to-r from-orange-500 to-rose-500 text-white text-[10px] font-extrabold shadow-sm">
              {pricing.appDiscountPercent}% OFF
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
                aria-label={`View photo ${idx + 1} of ${product.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setCardImageIdx((prev) => ({ ...prev, [product.id]: idx }));
                }}
                className={`h-8 sm:h-10 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                  activeIdx === idx
                    ? 'border-orange-500 ring-2 ring-orange-300/60 scale-[1.03]'
                    : 'border-slate-200 opacity-75 hover:opacity-100'
                }`}
              >
                <ProductIllustration
                  imageUrl={thumbUrl}
                  title={`${product.title} view ${idx + 1}`}
                  className="!p-0.5"
                />
              </button>
            ))}
          </div>

          {/* Product Details, Colors & Sizes */}
          <div className="p-2.5 sm:p-3.5 space-y-1.5 min-w-0">
            <div className="flex items-center justify-between gap-1 min-w-0">
              <span
                className={`px-2 py-0.5 rounded-md border text-[9px] sm:text-[10px] font-bold truncate ${badgeColor}`}
              >
                {product.category}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-xs font-bold text-amber-600 tabular-nums shrink-0">
                <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                {product.rating.toFixed(1)}
              </span>
            </div>

            <h3 className="text-xs sm:text-sm font-bold text-navy-900 leading-snug line-clamp-2 min-h-[2rem] sm:min-h-[2.4rem] group-hover:text-orange-600 transition-colors">
              {product.title}
            </h3>

            {/* Sizes & Colors Preview */}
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
              {product.sizes && product.sizes.length > 0 && (
                <span className="text-[9px] sm:text-[10px] font-semibold text-slate-500 truncate">
                  {product.sizes.slice(0, 4).join(' · ')}
                </span>
              )}
            </div>

            {/* Pricing */}
            <div className="flex items-baseline gap-1.5 flex-wrap pt-0.5">
              <span className="text-sm sm:text-base font-black text-navy-900 tabular-nums">
                {formatINR(pricing.listingPrice)}
              </span>
              <span className="text-[10px] sm:text-xs text-slate-400 line-through tabular-nums">
                {formatINR(pricing.mrp)}
              </span>
              <span className="text-[9px] sm:text-[10px] font-extrabold text-emerald-700">
                Save {pricing.appDiscountPercent}% App
              </span>
            </div>
          </div>
        </div>

        {/* Colorful Add to Cart & Buy Now CTAs */}
        <div className="px-2 pb-2.5 sm:px-3.5 sm:pb-3.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => handleQuickAdd(e, product)}
            className={`h-8 sm:h-9 px-1.5 rounded-xl text-[10px] sm:text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap ${
              isAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-navy-900 hover:bg-indigo-800 text-white'
            }`}
          >
            {isAdded ? (
              <>
                <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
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
                product.sizes?.[0],
                product.colors?.[0]
              );
            }}
            className="h-8 sm:h-9 px-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white text-[10px] sm:text-xs font-extrabold flex items-center justify-center shadow-xs transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            Buy Now
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-3 sm:space-y-5 pb-20 lg:pb-12 w-full min-w-0">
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
              Extra 4%–8% app discount ready on every item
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

        {/* Wrapped Colorful Category Tabs */}
        <div
          role="tablist"
          aria-label="Product categories"
          className="flex flex-wrap items-center gap-1.5"
        >
          {ALL_CATEGORY_TABS.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl text-[10px] sm:text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-orange-500 via-rose-500 to-navy-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-orange-100 hover:text-orange-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Control Strip: Title + View Mode (6-Grid / Groups) + Sync */}
      <div className="flex items-center justify-between gap-1.5 px-1 min-w-0">
        <div className="min-w-0 flex items-baseline gap-2">
          <h2 className="text-sm sm:text-lg font-extrabold text-navy-900 truncate">
            {wishlistOnly
              ? 'Wishlist'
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
              title="6 Products Showcase Grid"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>6 Showcase</span>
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

      {/* Product Grid — 2 cols mobile / 3 cols sm+ = 6 big shining cards visible cleanly at once */}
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
                <h3 className="text-xs sm:text-base font-extrabold text-navy-900 truncate">
                  {group.label}
                </h3>
                <span className="text-[10px] sm:text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-rose-500 px-2.5 py-0.5 rounded-lg shrink-0">
                  {group.items.length} items
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
                {group.items.map(renderColorfulProductCard)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-5">
          {filteredProducts.map(renderColorfulProductCard)}
        </div>
      )}

      {/* Rich Product Detail Modal (4+ Gallery Images, Sizes, Colors, Prose) */}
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
        const sizes = selectedProduct.sizes || ['Standard'];
        const colors = selectedProduct.colors || ['Royal Navy', 'Sunset Orange'];

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedProduct.title}
            onClick={() => setSelectedProduct(null)}
            className="fixed inset-0 z-50 bg-navy-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl border border-orange-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-orange-50 via-white to-indigo-50 border-b border-orange-100">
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

              <div className="overflow-y-auto p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Left: Big Clear Shining Gallery + 4+ Thumbnails */}
                <div className="space-y-3">
                  <div className="aspect-square rounded-2xl overflow-hidden border-2 border-orange-200 bg-white shadow-sm">
                    <ProductIllustration
                      imageUrl={currentModalImg}
                      title={selectedProduct.title}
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
                          title={`${selectedProduct.title} ${idx + 1}`}
                          className="!p-1"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right: Title, Sizes, Colors, Prose, Price & Buy CTA */}
                <div className="flex flex-col justify-between space-y-4">
                  <div className="space-y-3.5">
                    <h2 className="text-lg sm:text-xl font-extrabold text-navy-900 leading-snug">
                      {selectedProduct.title}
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

                    {/* Select Size */}
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-navy-900">
                        Select Size:{' '}
                        <span className="text-orange-600">{modalSize}</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {sizes.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setModalSize(sz)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              modalSize === sz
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

                    {/* Rich Product Prose / Details */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                      <p className="text-[11px] font-bold text-navy-900 uppercase tracking-wide">
                        Product Highlights &amp; Prose
                      </p>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {selectedProduct.prose || selectedProduct.description}
                      </p>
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
                          {pricing.appDiscountPercent}% App OFF
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        MRP{' '}
                        <span className="line-through">
                          {formatINR(pricing.mrp)}
                        </span>{' '}
                        · Listing {formatINR(pricing.listingPrice)} · Extra 4%–8% Discount Applied
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        Free Delivery across India · Cash on Delivery available
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600">
                        Quantity
                      </span>
                      <div className="flex items-center gap-2 border border-slate-200 rounded-xl p-1">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                          className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center text-sm font-bold tabular-nums">
                          {modalQty}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() =>
                            setModalQty((q) =>
                              Math.min(
                                selectedProduct.stock_quantity || 10,
                                q + 1
                              )
                            )
                          }
                          className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={selectedProduct.stock_quantity <= 0}
                        onClick={() => {
                          onAddToCart(
                            selectedProduct.id,
                            modalQty,
                            modalSize,
                            modalColor
                          );
                          setSelectedProduct(null);
                        }}
                        className="h-11 rounded-xl border-2 border-navy-900 text-navy-900 hover:bg-navy-900 hover:text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Add to Cart
                      </button>
                      <button
                        type="button"
                        disabled={selectedProduct.stock_quantity <= 0}
                        onClick={() => {
                          const id = selectedProduct.id;
                          setSelectedProduct(null);
                          onBuyNow(id, modalQty, modalSize, modalColor);
                        }}
                        className="h-11 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
                      >
                        Buy Now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
