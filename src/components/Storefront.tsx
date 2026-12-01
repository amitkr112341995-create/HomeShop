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
import { ProductIllustration } from './ProductIllustration';
import { TimeBanner } from './TimeBanner';

interface StorefrontProps {
  products: Product[];
  markupPercent: number;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (productId: string, quantity?: number) => void;
  onBuyNow: (productId: string, quantity?: number) => void;
  onSyncLatestItems: () => void;
  wishlistOnly?: boolean;
  onBackToStore?: () => void;
}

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
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'grouped'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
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

  const handleQuickAdd = (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    onAddToCart(productId, 1);
    setRecentlyAddedId(productId);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === productId ? null : prev));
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
    setModalQty(1);
  };

  const renderCompactProductCard = (product: Product) => {
    const pricing = getCustomerProductPricing(product, markupPercent);
    const isWishlisted = wishlistIds.includes(product.id);
    const isOutOfStock = product.stock_quantity <= 0;
    const isAdded = recentlyAddedId === product.id;

    return (
      <article
        key={product.id}
        onClick={() => openDetailModal(product)}
        className="group min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:shadow-sm transition-all cursor-pointer"
      >
        <div className="min-w-0">
          {/* Compact Image Box */}
          <div className="relative h-16 sm:h-28 bg-slate-50 border-b border-slate-100 overflow-hidden">
            <ProductIllustration
              imageUrl={product.image_url}
              title={product.title}
              className="!p-1.5 sm:!p-3"
            />
            <button
              type="button"
              aria-label={
                isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'
              }
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist(product.id);
              }}
              className={`absolute top-1 right-1 w-5 h-5 sm:w-7 sm:h-7 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                isWishlisted
                  ? 'bg-orange-500 border-orange-500 text-white'
                  : 'bg-white/90 border-slate-200 text-slate-600 hover:text-orange-600'
              }`}
            >
              <Heart
                className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 ${
                  isWishlisted ? 'fill-current' : ''
                }`}
              />
            </button>
          </div>

          {/* Compact Details */}
          <div className="p-1.5 sm:p-2.5 space-y-0.5 min-w-0">
            <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] text-slate-500 min-w-0">
              <span className="font-semibold text-navy-800 truncate">
                {product.category}
              </span>
              <span className="inline-flex items-center gap-0.5 tabular-nums shrink-0">
                <Star className="w-2.5 h-2.5 text-amber-500 fill-amber-500" />
                <span className="font-semibold text-slate-700">
                  {product.rating.toFixed(1)}
                </span>
              </span>
            </div>

            <h3 className="text-[10px] sm:text-xs font-semibold text-navy-900 leading-tight line-clamp-2 min-h-[1.6rem] sm:min-h-[2rem] group-hover:text-orange-600 transition-colors">
              {product.title}
            </h3>

            <div className="flex items-baseline gap-1 flex-wrap pt-0.5">
              <span className="text-xs sm:text-sm font-extrabold text-navy-900 tabular-nums">
                {formatINR(pricing.listingPrice)}
              </span>
              <span className="text-[9px] sm:text-[10px] text-slate-400 line-through tabular-nums">
                {formatINR(pricing.mrp)}
              </span>
            </div>

            <p className="text-[9px] sm:text-[10px] font-bold text-orange-600 truncate">
              {pricing.appDiscountPercent}% OFF
            </p>
          </div>
        </div>

        {/* Compact Add CTA */}
        <div className="px-1.5 pb-1.5 sm:px-2.5 sm:pb-2.5">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => handleQuickAdd(e, product.id)}
            className={`w-full h-6 sm:h-8 rounded-lg text-[10px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50 ${
              isAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-navy-900 hover:bg-orange-500 text-white'
            }`}
          >
            {isAdded ? (
              <>
                <Check className="w-3 h-3 shrink-0" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3 h-3 shrink-0" />
                <span>{isOutOfStock ? 'Out' : 'Add'}</span>
              </>
            )}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-2 sm:space-y-4 pb-16 lg:pb-10 w-full min-w-0">
      {!wishlistOnly && (
        <TimeBanner onSelectCategory={(cat) => setSelectedCategory(cat)} />
      )}

      {wishlistOnly && (
        <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-3 sm:p-4">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-xl font-bold text-navy-900 truncate">
              Saved Wishlist ({filteredProducts.length})
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500 truncate">
              Extra 4%–8% app discount ready
            </p>
          </div>
          {onBackToStore && (
            <button
              type="button"
              onClick={onBackToStore}
              className="px-3 py-1.5 rounded-lg bg-navy-900 text-white text-[11px] font-semibold hover:bg-orange-500 transition-colors shrink-0 cursor-pointer"
            >
              Back
            </button>
          )}
        </div>
      )}

      {/* Search Bar & Wrapped Category Group Chips (zero horizontal scroll) */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 sm:p-3.5 space-y-2 w-full min-w-0">
        <div className="relative">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 focus-within:border-orange-500 focus-within:bg-white rounded-lg px-2.5 h-9 sm:h-10 transition-colors">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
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
              className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="w-6 h-6 rounded-md hover:bg-slate-200/70 flex items-center justify-center text-slate-500 shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-10 z-30 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
              <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] font-semibold text-slate-400">
                Matches ({suggestions.length})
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
                        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-orange-50/60 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded-md overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
                            <ProductIllustration
                              imageUrl={item.image_url}
                              title={item.title}
                              className="!p-1"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-navy-900 truncate">
                              {item.title}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate">
                              {item.category}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-orange-600 tabular-nums shrink-0">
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

        {/* Wrapped Category Tabs — fit cleanly inside mobile viewport with zero slide */}
        <div
          role="tablist"
          aria-label="Product categories"
          className="flex flex-wrap items-center gap-1 sm:gap-1.5"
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
                className={`px-2 py-1 sm:px-2.5 sm:py-1 rounded-lg text-[10px] sm:text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-navy-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-orange-50 hover:text-orange-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Control Strip: Title + View Mode + Sync */}
      <div className="flex items-center justify-between gap-1.5 px-0.5 min-w-0">
        <div className="min-w-0 flex items-baseline gap-1.5">
          <h2 className="text-xs sm:text-base font-bold text-navy-900 truncate">
            {wishlistOnly
              ? 'Wishlist'
              : selectedCategory === 'All'
              ? 'All Storefront Items'
              : selectedCategory}
          </h2>
          <span className="text-[10px] sm:text-xs font-semibold text-slate-500 tabular-nums shrink-0">
            ({filteredProducts.length})
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-2 py-1 rounded-md text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600'
              }`}
              title="12+ Compact Grid"
            >
              <LayoutGrid className="w-3 h-3" />
              <span>12+ Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grouped')}
              className={`px-2 py-1 rounded-md text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                viewMode === 'grouped'
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-600'
              }`}
              title="Category Group View"
            >
              <Layers className="w-3 h-3" />
              <span>Groups</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleSyncItemsClick}
            disabled={isSyncingItems}
            className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-orange-500 text-navy-900 text-[10px] sm:text-xs font-semibold flex items-center gap-1 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
          >
            <RefreshCw
              className={`w-3 h-3 text-orange-500 ${
                isSyncingItems ? 'animate-spin' : ''
              }`}
            />
            <span>{syncDoneMsg ? 'Synced' : 'Sync'}</span>
          </button>
        </div>
      </div>

      {/* Product Grid — 3 columns mobile (12+ items visible simultaneously), 4 sm, 5 md, 6 lg */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2.5">
          <p className="text-sm font-semibold text-navy-900">
            {wishlistOnly
              ? 'No items in your wishlist yet.'
              : 'No matching products found.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
              if (wishlistOnly && onBackToStore) onBackToStore();
            }}
            className="px-4 py-2 rounded-lg bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
          >
            {wishlistOnly ? 'Explore Store' : 'Show All Products'}
          </button>
        </div>
      ) : viewMode === 'grouped' ? (
        <div className="space-y-4">
          {groupedSections.map((group) => (
            <section
              key={group.id}
              className="space-y-2 bg-white/70 border border-slate-200 rounded-xl p-2 sm:p-3"
            >
              <div className="flex items-center justify-between gap-2 px-0.5">
                <h3 className="text-xs sm:text-sm font-bold text-navy-900 truncate">
                  {group.label}
                </h3>
                <span className="text-[10px] font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-md shrink-0">
                  {group.items.length} items
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-1.5 sm:gap-3">
                {group.items.map(renderCompactProductCard)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-1.5 sm:gap-3">
          {filteredProducts.map(renderCompactProductCard)}
        </div>
      )}

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedProduct.title}
          onClick={() => setSelectedProduct(null)}
          className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
              <span className="text-xs font-semibold text-navy-800 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-orange-500" />
                {selectedProduct.category}
              </span>
              <button
                type="button"
                aria-label="Close product details"
                onClick={() => setSelectedProduct(null)}
                className="w-9 h-9 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="aspect-[4/3] sm:aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                <ProductIllustration
                  imageUrl={selectedProduct.image_url}
                  title={selectedProduct.title}
                />
              </div>

              {(() => {
                const pricing = getCustomerProductPricing(
                  selectedProduct,
                  markupPercent
                );
                return (
                  <div className="flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <h2 className="text-lg sm:text-xl font-bold text-navy-900 leading-snug">
                        {selectedProduct.title}
                      </h2>

                      <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          {selectedProduct.rating.toFixed(1)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedProduct.reviews_count} verified ratings</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-semibold">
                          {selectedProduct.stock_quantity} in stock
                        </span>
                      </div>

                      <p className="text-sm text-slate-600 leading-relaxed">
                        {selectedProduct.description}
                      </p>

                      <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-200/70 space-y-1.5">
                        <div className="flex items-baseline gap-2.5 flex-wrap">
                          <span className="text-2xl font-extrabold text-navy-900 tabular-nums">
                            {formatINR(pricing.finalPrice)}
                          </span>
                          <span className="text-sm text-slate-400 line-through tabular-nums">
                            {formatINR(pricing.listingPrice)}
                          </span>
                          <span className="text-xs font-bold text-orange-600">
                            {pricing.appDiscountPercent}% App OFF
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          MRP{' '}
                          <span className="line-through">
                            {formatINR(pricing.mrp)}
                          </span>{' '}
                          · Store Listing {formatINR(pricing.listingPrice)} ·
                          Extra 4%–8% App Discount Applied
                        </p>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <Truck className="w-4 h-4 text-navy-800 shrink-0" />
                        <span>
                          Free Delivery across India · Cash on Delivery available
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-600">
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
                            onAddToCart(selectedProduct.id, modalQty);
                            setSelectedProduct(null);
                          }}
                          className="h-11 rounded-xl border border-navy-900 text-navy-900 hover:bg-navy-900 hover:text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          Add to Cart
                        </button>
                        <button
                          type="button"
                          disabled={selectedProduct.stock_quantity <= 0}
                          onClick={() => {
                            const id = selectedProduct.id;
                            setSelectedProduct(null);
                            onBuyNow(id, modalQty);
                          }}
                          className="h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          Buy Now
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
