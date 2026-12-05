import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ORDER_STATUS_STAGES,
  Order,
  OrderStatus,
  PRODUCT_CATEGORIES,
  Product,
  ProductCategory,
} from '../types';
import {
  calculateListingPrice,
  formatINR,
  getAppDiscountPercent,
  getProductVariantRequirements,
  stripExternalStoreNames,
} from '../utils/pricing';
import {
  fetchAndExtractViaCorsProxy,
  parseSmartShareInput,
} from '../utils/smartLinkParser';
import { ensureFourProductImages } from '../utils/storage';
import { ProductIllustration } from './ProductIllustration';

interface EarnKaroModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  orders: Order[];
  markupPercent: number;
  onAddProduct: (product: Product) => void;
  onPlaceDirectOrder: (order: Order) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
}

function getCustomerFinalPrice(supplierBasePrice: number, markupPercent: number) {
  const listingPrice = calculateListingPrice(supplierBasePrice, markupPercent);
  const discountPct = getAppDiscountPercent(listingPrice);
  const finalPrice = Math.max(
    1,
    listingPrice - Math.round((listingPrice * discountPct) / 100)
  );
  return { listingPrice, discountPct, finalPrice };
}

export const EarnKaroModal: React.FC<EarnKaroModalProps> = ({
  isOpen,
  onClose,
  products,
  orders,
  markupPercent,
  onAddProduct,
  onPlaceDirectOrder,
  onUpdateOrderStatus,
}) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'import' | 'quick-order'>('orders');

  // Tab 3: Import from EarnKaro link
  const [earnKaroUrl, setEarnKaroUrl] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Exclude<ProductCategory, 'All'>>('Fashion');
  const [supplierCost, setSupplierCost] = useState('499');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [fetchingLink, setFetchingLink] = useState(false);
  const [importNotice, setImportNotice] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Tab 2: Direct Order Listing from EarnKaro
  const [selectedProdId, setSelectedProdId] = useState<string>(products[0]?.id || '');
  const [customOrderLink, setCustomOrderLink] = useState('');
  const [customOrderTitle, setCustomOrderTitle] = useState('');
  const [customOrderPrice, setCustomOrderPrice] = useState('699');
  const [custName, setCustName] = useState('');
  const [custMobile, setCustMobile] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custPincode, setCustPincode] = useState('');
  const [orderQty, setOrderQty] = useState('1');
  const [orderNotice, setOrderNotice] = useState('');

  if (!isOpen) return null;

  const earnKaroLinkedProducts = products.filter(
    (p) =>
      /earnkaro|ekaro/i.test(p.product_link || '') ||
      p.seller_id === 'earnkaro-admin' ||
      Boolean(p.product_link)
  );

  const handleFetchFromEarnKaro = async () => {
    const raw = earnKaroUrl.trim();
    if (!raw) {
      setImportNotice('Pehle EarnKaro.com ya partner product link paste karein.');
      return;
    }
    setFetchingLink(true);
    setImportNotice('');
    try {
      const localParsed = parseSmartShareInput(raw);
      let resolvedTitle = localParsed.title;
      let resolvedCategory = localParsed.category;
      let resolvedBasePrice = localParsed.supplier_base_price || 499;
      let resolvedImage = localParsed.suggested_image_url;
      let resolvedDesc = localParsed.prose;

      // Try server parser + proxy scraper for real EarnKaro/retailer link details
      try {
        const resp = await fetch(
          `/api/parse-product-link?url=${encodeURIComponent(raw)}`
        );
        if (resp.ok) {
          const data = (await resp.json()) as {
            title?: string;
            description?: string;
            price?: number | null;
            images?: string[];
          };
          if (data.title) resolvedTitle = stripExternalStoreNames(data.title);
          if (data.description) {
            resolvedDesc = stripExternalStoreNames(data.description);
          }
          if (data.price && data.price > 0) {
            resolvedBasePrice = Math.round(data.price * 1.44);
          }
          if (Array.isArray(data.images) && data.images[0]) {
            resolvedImage = data.images[0];
          }
        }
      } catch {
        // Fallback to CORS proxy / local parse
        const scraped = await fetchAndExtractViaCorsProxy(raw);
        if (scraped.fetchedOk) {
          if (scraped.title) resolvedTitle = scraped.title;
          if (scraped.description) resolvedDesc = scraped.description;
          if (scraped.price && scraped.price > 0) {
            resolvedBasePrice = Math.round(scraped.price * 1.44);
          }
          if (scraped.images[0]) resolvedImage = scraped.images[0];
        }
      }

      setTitle(resolvedTitle);
      if (PRODUCT_CATEGORIES.includes(resolvedCategory)) {
        setCategory(resolvedCategory);
      }
      setSupplierCost(String(resolvedBasePrice));
      setImageUrl(resolvedImage);
      setDescription(resolvedDesc);
      setImportNotice(
        'Product details & HD image EarnKaro link se fetch ho chuki hain (+44% rate synced)! Ab Publish karein.'
      );
    } catch {
      setImportNotice('Details manual fill karein ya valid EarnKaro/product URL daalein.');
    } finally {
      setFetchingLink(false);
    }
  };

  const handlePublishEarnKaroProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = stripExternalStoreNames(title.trim());
    if (!cleanTitle || cleanTitle.length < 3) {
      setImportNotice('Valid product title enter karein.');
      return;
    }
    const baseCost = Math.max(50, Number(supplierCost) || 499);
    const req = getProductVariantRequirements(category, cleanTitle);
    const chosenImg = imageUrl.trim() || 'svg:tote';
    const gallery = ensureFourProductImages(chosenImg, undefined, 'svg:tote');

    const product: Product = {
      id: `ek-${Date.now()}`,
      title: cleanTitle,
      category,
      image_url: gallery[0],
      images: gallery,
      sizes: req.needsSize ? req.sizes : undefined,
      colors: req.needsColor ? req.colors : undefined,
      supplier_base_price: baseCost,
      product_link: earnKaroUrl.trim() || 'https://earnkaro.com',
      stock_quantity: 50,
      rating: 4.8,
      reviews_count: 140,
      description:
        description.trim() ||
        `${cleanTitle} — Verified high-margin quality item listed directly via EarnKaro Admin Console with 25%–40% Extra Discount by This App and 7 Days Easy Return.`,
      created_at: new Date().toISOString(),
      seller_id: 'earnkaro-admin',
      seller_role: 'admin',
      seller_name: 'EarnKaro Direct',
    };

    onAddProduct(product);
    setSelectedProdId(product.id);
    setImportNotice(`"${cleanTitle}" storefront par live list ho gaya!`);
    setEarnKaroUrl('');
    setTitle('');
    setDescription('');
    setImageUrl('');
  };

  const handleCreateEarnKaroOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setOrderNotice('');

    if (!custName.trim() || !/^[6-9]\d{9}$/.test(custMobile.trim())) {
      setOrderNotice('Customer Full Name aur valid 10-digit Mobile number daalein.');
      return;
    }
    if (!custAddress.trim() || !/^\d{6}$/.test(custPincode.trim())) {
      setOrderNotice('Customer delivery address aur 6-digit PIN Code daalein.');
      return;
    }

    const qty = Math.max(1, Number(orderQty) || 1);
    const pickedProd = products.find((p) => p.id === selectedProdId);
    const itemTitle =
      customOrderTitle.trim() || pickedProd?.title || 'EarnKaro Direct Listed Order';
    const baseSupplierCost =
      pickedProd?.supplier_base_price || Math.max(99, Number(customOrderPrice) || 499);
    const unitInfo = pickedProd
      ? getCustomerFinalPrice(pickedProd.supplier_base_price, markupPercent)
      : getCustomerFinalPrice(baseSupplierCost, markupPercent);

    const listingTotal = unitInfo.listingPrice * qty;
    const finalTotal = unitInfo.finalPrice * qty;
    const discountAmount = Math.max(0, listingTotal - finalTotal);
    const supplierCostTotal = baseSupplierCost * qty;

    const newOrder: Order = {
      id: `EK-ORD-${Math.floor(100000 + Math.random() * 900000)}`,
      created_at: new Date().toISOString(),
      reseller_id: 'earnkaro-direct',
      customer_name: custName.trim(),
      customer_mobile: custMobile.trim(),
      customer_email: 'earnkaro-order@homeshop.in',
      delivery_address: {
        id: `ek-addr-${Date.now()}`,
        label: 'EarnKaro Direct Order',
        fullName: custName.trim(),
        mobile: custMobile.trim(),
        street: custAddress.trim(),
        city: 'India',
        state: 'India',
        pincode: custPincode.trim(),
      },
      payment_method: 'COD',
      status: 'Order Placed',
      return_policy: 'ALL_ISSUE_EASY',
      listing_total: listingTotal,
      app_discount_amount: discountAmount,
      app_discount_percent_avg: unitInfo.discountPct,
      extra_policy_discount_amount: 0,
      final_paid_amount: finalTotal,
      supplier_base_cost_total: supplierCostTotal,
      net_profit: finalTotal - supplierCostTotal,
      is_new_for_admin: true,
      items: [
        {
          productId: pickedProd?.id || `ek-item-${Date.now()}`,
          title: itemTitle,
          category: pickedProd?.category || 'Fashion',
          image_url: pickedProd?.image_url || 'svg:tote',
          product_link:
            customOrderLink.trim() || pickedProd?.product_link || 'https://earnkaro.com',
          quantity: qty,
          listing_price: unitInfo.listingPrice,
          app_discount_percent: unitInfo.discountPct,
          final_unit_price: unitInfo.finalPrice,
          supplier_base_price: baseSupplierCost,
        },
      ],
    };

    onPlaceDirectOrder(newOrder);
    setOrderNotice(`Order ${newOrder.id} directly EarnKaro Order List me add ho gaya!`);
    setCustName('');
    setCustMobile('');
    setCustAddress('');
    setCustPincode('');
    setCustomOrderTitle('');
    setCustomOrderLink('');
    setActiveTab('orders');
  };

  const copyLink = (id: string, link: string) => {
    navigator.clipboard?.writeText(link).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="EarnKaro Direct Order & Product Listing Console"
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-navy-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92dvh] rounded-3xl bg-white border-2 border-emerald-300 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* EarnKaro Header */}
        <div className="shrink-0 bg-gradient-to-r from-emerald-700 via-teal-700 to-navy-900 text-white px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-lime-400 text-navy-950 font-black text-xs flex items-center justify-center shadow-md shrink-0">
              EK
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black truncate flex items-center gap-1.5">
                <span>EarnKaro.com Direct Console</span>
                <span className="px-1.5 py-0.5 rounded bg-lime-400 text-navy-950 text-[9px] font-black">
                  Admin Live
                </span>
              </h2>
              <p className="text-[10.5px] sm:text-xs text-emerald-100 truncate">
                Direct EarnKaro Orders List · Product Link Import · Instant Dispatch
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href="https://earnkaro.com"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-navy-950 text-[11px] font-black flex items-center gap-1 shadow-xs"
            >
              <span>Open EarnKaro.com</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close EarnKaro Console"
              className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="shrink-0 px-3 sm:px-4 py-2 bg-emerald-50/70 border-b border-emerald-200 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`h-9 rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeTab === 'orders'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white text-navy-900 border border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Order List ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('quick-order')}
            className={`h-9 rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeTab === 'quick-order'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white text-navy-900 border border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Direct Order List</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`h-9 rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeTab === 'import'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white text-navy-900 border border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Import Link</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-4">
          {orderNotice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-300 px-3 py-2 text-xs font-black text-emerald-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{orderNotice}</span>
            </div>
          )}

          {/* TAB 1: DIRECT ORDER LISTING */}
          {activeTab === 'orders' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-xs font-black text-navy-900 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  <span>All Orders &amp; EarnKaro Dispatch Links ({orders.length})</span>
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('quick-order')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>List New EarnKaro Order</span>
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="py-10 text-center space-y-2 border-2 border-dashed border-emerald-200 rounded-2xl bg-emerald-50/30">
                  <ShoppingBag className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="text-sm font-black text-navy-900">
                    Abhi koi order list nahi hai
                  </p>
                  <p className="text-xs text-slate-600">
                    &ldquo;Direct Order List&rdquo; tab se turant EarnKaro order list karein ya customer orders ka wait karein.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {orders.map((ord) => {
                    const firstItem = ord.items[0];
                    const itemLink = firstItem?.product_link || 'https://earnkaro.com';
                    return (
                      <div
                        key={ord.id}
                        className="rounded-2xl border border-emerald-200 bg-white p-3 space-y-2 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 min-w-0">
                            {firstItem && (
                              <div className="w-11 h-11 rounded-xl border border-slate-200 bg-slate-50 shrink-0 overflow-hidden">
                                <ProductIllustration
                                  imageUrl={firstItem.image_url}
                                  title={firstItem.title}
                                  className="!p-0.5"
                                />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-black text-navy-900">
                                  {ord.id}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9.5px] font-black">
                                  {ord.status}
                                </span>
                              </div>
                              <p className="text-xs font-bold text-slate-700 truncate">
                                {firstItem?.title} ({ord.items.length} item)
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {ord.customer_name} · +91 {ord.customer_mobile} · PIN:{' '}
                                {ord.delivery_address.pincode}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-sm font-black text-navy-900 tabular-nums">
                              {formatINR(ord.final_paid_amount)}
                            </span>
                            <p className="text-[10px] font-bold text-slate-500">
                              {ord.payment_method === 'COD' ? 'COD' : 'Online Paid'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-100">
                          <div className="flex items-center gap-1.5">
                            <a
                              href={itemLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-black flex items-center gap-1"
                            >
                              <span>Place on EarnKaro</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            <button
                              type="button"
                              onClick={() => copyLink(ord.id, itemLink)}
                              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-navy-900 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              {copiedId === ord.id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              <span>{copiedId === ord.id ? 'Copied' : 'Copy Link'}</span>
                            </button>
                          </div>

                          <select
                            aria-label={`Update status for ${ord.id}`}
                            value={ord.status}
                            onChange={(e) =>
                              onUpdateOrderStatus(ord.id, e.target.value as OrderStatus)
                            }
                            className="h-7 px-2 rounded-lg border border-emerald-300 bg-emerald-50 text-[10.5px] font-black text-navy-900 cursor-pointer"
                          >
                            {ORDER_STATUS_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: QUICK DIRECT ORDER CREATION FROM EARNKARO */}
          {activeTab === 'quick-order' && (
            <form onSubmit={handleCreateEarnKaroOrder} className="space-y-3">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-900">
                Direct EarnKaro se order HomeShop Order List me register karein (Admin &amp; Customer sync instant hoga).
              </div>

              <div>
                <label className="block text-xs font-black text-navy-900 mb-1">
                  Select Existing Store Product (Optional)
                </label>
                <select
                  value={selectedProdId}
                  onChange={(e) => setSelectedProdId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold focus:border-emerald-500 focus:outline-none"
                >
                  {products.slice(0, 30).map((p) => {
                    const priceInfo = getCustomerFinalPrice(
                      p.supplier_base_price,
                      markupPercent
                    );
                    return (
                      <option key={p.id} value={p.id}>
                        {p.title} ({formatINR(priceInfo.finalPrice)})
                      </option>
                    );
                  })}
                  <option value="">-- Custom EarnKaro Product --</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={customOrderLink}
                  onChange={(e) => setCustomOrderLink(e.target.value)}
                  placeholder="EarnKaro Link (https://ekaro.in/...)"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={customOrderTitle}
                  onChange={(e) => setCustomOrderTitle(e.target.value)}
                  placeholder="Custom Item Name (Optional)"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  placeholder="Customer Full Name *"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="tel"
                  maxLength={10}
                  value={custMobile}
                  onChange={(e) => setCustMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit Mobile *"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs tabular-nums focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="number"
                  min={1}
                  value={orderQty}
                  onChange={(e) => setOrderQty(e.target.value)}
                  placeholder="Qty"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs tabular-nums focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {!selectedProdId && (
                <input
                  type="number"
                  min={50}
                  value={customOrderPrice}
                  onChange={(e) => setCustomOrderPrice(e.target.value)}
                  placeholder="Supplier Cost / Order Price (INR)"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs tabular-nums focus:border-emerald-500 focus:outline-none"
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={custAddress}
                  onChange={(e) => setCustAddress(e.target.value)}
                  placeholder="Full Delivery Address *"
                  className="sm:col-span-2 h-10 px-3 rounded-xl border border-slate-200 text-xs focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="text"
                  maxLength={6}
                  value={custPincode}
                  onChange={(e) => setCustPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit PIN *"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs tabular-nums focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Package className="w-4 h-4" />
                <span>Add to Direct EarnKaro Order List</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* TAB 3: IMPORT EARNKARO PRODUCT LINK */}
          {activeTab === 'import' && (
            <form onSubmit={handlePublishEarnKaroProduct} className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="url"
                  value={earnKaroUrl}
                  onChange={(e) => setEarnKaroUrl(e.target.value)}
                  placeholder="Paste EarnKaro.com / ekaro.in / Product URL..."
                  className="flex-1 h-10 px-3 rounded-xl border-2 border-emerald-200 text-xs focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={fetchingLink}
                  onClick={() => void handleFetchFromEarnKaro()}
                  className="px-3.5 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {fetchingLink ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{fetchingLink ? 'Fetching...' : 'Fetch Item'}</span>
                </button>
              </div>

              {importNotice && (
                <p className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  {importNotice}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Full Product Title *"
                  className="sm:col-span-2 h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold focus:border-emerald-500 focus:outline-none"
                />
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as Exclude<ProductCategory, 'All'>)
                  }
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold bg-white focus:border-emerald-500 focus:outline-none"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min={50}
                  value={supplierCost}
                  onChange={(e) => setSupplierCost(e.target.value)}
                  placeholder="Rate with +44% Auto Markup (INR)"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs tabular-nums font-bold focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Product HD Image URL (auto-filled)"
                  className="h-10 px-3 rounded-xl border border-slate-200 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Full detailed product description..."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:border-emerald-500 focus:outline-none"
              />

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-gradient-to-r from-navy-900 via-emerald-700 to-teal-600 hover:brightness-110 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Publish EarnKaro Item &amp; List for Orders</span>
              </button>

              {earnKaroLinkedProducts.length > 0 && (
                <p className="text-[11px] font-bold text-slate-500 text-center">
                  {earnKaroLinkedProducts.length} store products already have linked product URLs ready for EarnKaro orders.
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

