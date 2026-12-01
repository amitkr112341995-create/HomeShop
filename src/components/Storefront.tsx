import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Heart,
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

  return (
    <div className="space-y-4 sm:space-y-6 pb-24 lg:pb-12">
      {!wishlistOnly && (
        <TimeBanner onSelectCategory={(cat) => setSelectedCategory(cat)} />
      )}

      {wishlistOnly && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <div>
            <h1 className="text-lg sm:text-2xl font-bold text-navy-900">
              Saved Wishlist
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {filteredProducts.length} saved items ready with extra 4%–8% app discount.
            </p>
          </div>
          {onBackToStore && (
            <button
              type="button"
              onClick={onBackToStore}
              className="px-4 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors self-start sm:self-auto cursor-pointer"
            >
              Continue Shopping
            </button>
          )}
        </div>
      )}

      {/* Search Bar & Category Filter Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-5 space-y-3">
        <div className="relative">
          <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 focus-within:border-orange-500 focus-within:bg-white rounded-xl px-3 h-10 sm:h-11 transition-colors">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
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
                  ? 'Search kettles, earbuds, serum, totes...'
                  : `Search inside ${selectedCategory}...`
              }
              aria-label="Search products"
              className="w-full bg-transparent text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="w-7 h-7 rounded-lg hover:bg-slate-200/70 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Real-Time Auto-Complete Suggestions Dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-12 z-30 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
              <div className="px-3.5 py-2 border-b border-slate-100 text-[11px] font-semibold text-slate-400">
                Suggested Matches ({suggestions.length})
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
                        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-orange-50/60 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
                            <ProductIllustration
                              imageUrl={item.image_url}
                              title={item.title}
                              className="!p-1"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-navy-900 truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-500">{item.category}</p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-orange-600 tabular-nums shrink-0">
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

        {/* Category Filter Buttons */}
        <div
          role="tablist"
          aria-label="Product categories"
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5"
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
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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

      {/* Results Header + Sync Latest Items Button */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <h2 className="text-base sm:text-xl font-bold text-navy-900 truncate">
            {wishlistOnly
              ? 'Your Wishlist Picks'
              : selectedCategory === 'All'
              ? 'Featured Dropship Storefront'
              : selectedCategory}
          </h2>
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 tabular-nums">
            {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'item' : 'items'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncItemsClick}
          disabled={isSyncingItems}
          className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-orange-500 text-navy-900 hover:text-orange-600 text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-orange-500 ${
              isSyncingItems ? 'animate-spin' : ''
            }`}
          />
          <span>
            {isSyncingItems
              ? 'Syncing...'
              : syncDoneMsg
              ? 'Items Synced!'
              : 'Sync Latest Items'}
          </span>
        </button>
      </div>

      {/* Product Grid — 2 columns on mobile (4 items visible at once), 3 on tablet, 4 on desktop */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-base font-semibold text-navy-900">
            {wishlistOnly
              ? 'No items in your wishlist yet.'
              : 'No matching products found.'}
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {wishlistOnly
              ? 'Tap the heart icon on any product card to save it for later.'
              : 'Try clearing your search or switching back to All categories.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
              if (wishlistOnly && onBackToStore) onBackToStore();
            }}
            className="px-4 py-2.5 rounded-xl bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
          >
            {wishlistOnly ? 'Explore Store' : 'Reset Filters'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5">
          {filteredProducts.map((product) => {
            const pricing = getCustomerProductPricing(product, markupPercent);
            const isWishlisted = wishlistIds.includes(product.id);
            const isOutOfStock = product.stock_quantity <= 0;
            const isLowStock =
              product.stock_quantity > 0 && product.stock_quantity <= 10;
            const isAdded = recentlyAddedId === product.id;

            return (
              <article
                key={product.id}
                onClick={() => openDetailModal(product)}
                className="group bg-white border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 cursor-pointer"
              >
                <div>
                  {/* Image Box */}
                  <div className="relative aspect-[4/3] bg-slate-50 border-b border-slate-100 overflow-hidden">
                    <ProductIllustration
                      imageUrl={product.image_url}
                      title={product.title}
                      className="!p-2 sm:!p-4"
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
                      className={`absolute top-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                        isWishlisted
                          ? 'bg-orange-500 border-orange-500 text-white'
                          : 'bg-white/90 border-slate-200 text-slate-600 hover:text-orange-600'
                      }`}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                          isWishlisted ? 'fill-current' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {/* Card Details */}
                  <div className="p-2.5 sm:p-4 space-y-1 sm:space-y-1.5">
                    <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs text-slate-500">
                      <span className="font-medium text-navy-800 truncate">
                        {product.category}
                      </span>
                      <span className="inline-flex items-center gap-0.5 tabular-nums shrink-0">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                        <span className="font-semibold text-slate-700">
                          {product.rating.toFixed(1)}
                        </span>
                      </span>
                    </div>

                    <h3 className="text-xs sm:text-[15px] font-semibold text-navy-900 leading-snug line-clamp-2 min-h-[2rem] sm:min-h-[2.5rem] group-hover:text-orange-600 transition-colors">
                      {product.title}
                    </h3>

                    {/* Pricing */}
                    <div className="pt-0.5 space-y-0.5">
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <span className="text-sm sm:text-lg font-bold text-navy-900 tabular-nums">
                          {formatINR(pricing.listingPrice)}
                        </span>
                        <span className="text-[10px] sm:text-xs text-slate-400 line-through tabular-nums">
                          {formatINR(pricing.mrp)}
                        </span>
                        <span
                          className={`hidden sm:inline text-[11px] font-semibold ${
                            isOutOfStock
                              ? 'text-rose-600'
                              : isLowStock
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {isOutOfStock
                            ? 'Out of Stock'
                            : isLowStock
                            ? `${product.stock_quantity} left`
                            : 'In Stock'}
                        </span>
                      </div>

                      <p className="text-[10px] sm:text-xs font-semibold text-orange-600 flex items-center gap-1 leading-tight">
                        <Tag className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          Extra {pricing.appDiscountPercent}% App OFF (4%–8%)
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* CTA Footer */}
                <div className="px-2.5 pb-2.5 sm:px-4 sm:pb-4 pt-0.5">
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={(e) => handleQuickAdd(e, product.id)}
                    className={`w-full h-9 sm:h-10 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      isAdded
                        ? 'bg-emerald-600 text-white'
                        : 'bg-navy-900 hover:bg-orange-500 text-white'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>{isOutOfStock ? 'Unavailable' : 'Add to Cart'}</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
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
              <span className="text-xs font-semibold text-navy-800">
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

                      <div className="flex items-center gap-2 text-xs text-slate-600">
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
                        <div className="flex items-baseline gap-2.5">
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
                          MRP <span className="line-through">{formatINR(pricing.mrp)}</span> · Store Listing{' '}
                          {formatINR(pricing.listingPrice)} · Extra 4%–8% App Discount Applied
                        </p>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <Truck className="w-4 h-4 text-navy-800 shrink-0" />
                        <span>Free Delivery across India · Cash on Delivery available</span>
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
                                Math.min(selectedProduct.stock_quantity || 10, q + 1)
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
