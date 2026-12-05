import React, { useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Factory,
  ImagePlus,
  LogOut,
  PackagePlus,
  ShoppingBag,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  Order,
  PRODUCT_CATEGORIES,
  PartnerAccount,
  PartnerRole,
  Product,
  ProductCategory,
} from '../types';
import {
  calculateListingPrice,
  formatINR,
  getAppDiscountPercent,
  getSmartSizeOptionsForProduct,
  maskMobileNumber,
  maskUpiId,
  stripExternalStoreNames,
} from '../utils/pricing';
import { ParsedShareResult } from '../utils/smartLinkParser';
import { ensureFourProductImages } from '../utils/storage';
import { ProductIllustration, SVG_PRESET_KEYS } from './ProductIllustration';
import { SmartPasteBox } from './SmartPasteBox';

interface PartnerPortalProps {
  partners: PartnerAccount[];
  activePartnerId: string | null;
  products: Product[];
  orders: Order[];
  markupPercent: number;
  onSelectPartner: (partnerId: string | null) => void;
  onCreatePartner: (partner: PartnerAccount) => void;
  onPublishProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onBackToStore: () => void;
}

export const PartnerPortal: React.FC<PartnerPortalProps> = ({
  partners,
  activePartnerId,
  products,
  orders,
  markupPercent,
  onSelectPartner,
  onCreatePartner,
  onPublishProduct,
  onDeleteProduct,
  onBackToStore,
}) => {
  const activePartner = useMemo(
    () => partners.find((p) => p.id === activePartnerId) || null,
    [partners, activePartnerId]
  );

  // Registration Form State
  const [role, setRole] = useState<PartnerRole>('reseller');
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [mobile, setMobile] = useState('');
  const [city, setCity] = useState('');
  const [upiId, setUpiId] = useState('');
  const [gstOrBrand, setGstOrBrand] = useState('');
  const [regError, setRegError] = useState('');

  // Partner Listing State
  const [uploadMode, setUploadMode] = useState<'auto-link' | 'manual'>('auto-link');
  const [title, setTitle] = useState('');
  const [category, setCategory] =
    useState<Exclude<ProductCategory, 'All'>>('Electronics');
  const [imageUrl, setImageUrl] = useState('svg:earbuds');
  const [galleryImages, setGalleryImages] = useState<string[]>(() =>
    ensureFourProductImages('svg:earbuds')
  );
  const [sizesInput, setSizesInput] = useState('Standard');
  const [colorsInput, setColorsInput] = useState('Midnight Navy, Fiery Orange');
  const [basePrice, setBasePrice] = useState('550');
  const [rawSourcePriceHint, setRawSourcePriceHint] = useState<number | null>(null);
  const [sourceLink, setSourceLink] = useState('');
  const [stockQty, setStockQty] = useState('35');
  const [description, setDescription] = useState('');
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [publishMsg, setPublishMsg] = useState('');
  const [publishError, setPublishError] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const manualTouchRef = useRef({
    title: false,
    description: false,
    price: false,
  });

  const handleRegisterPartner = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!fullName.trim() || fullName.trim().length < 2) {
      setRegError('Please enter your full name.');
      return;
    }
    if (!businessName.trim() || businessName.trim().length < 2) {
      setRegError(
        role === 'manufacturer'
          ? 'Please enter your Factory or Brand name.'
          : 'Please enter your Reseller Store name.'
      );
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setRegError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!city.trim()) {
      setRegError('Please enter your city.');
      return;
    }

    const prefix = role === 'manufacturer' ? 'HS-MFG' : 'HS-RES';
    const generatedId = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newPartner: PartnerAccount = {
      id: generatedId,
      role,
      fullName: fullName.trim(),
      businessName: businessName.trim(),
      mobile: maskMobileNumber(mobile.trim()),
      city: city.trim(),
      upiId: upiId.trim().includes('@') ? maskUpiId(upiId.trim()) : 'Not linked',
      gstOrBrand: gstOrBrand.trim() || undefined,
      status: 'Active',
      createdAt: new Date().toISOString(),
    };

    onCreatePartner(newPartner);
    setFullName('');
    setBusinessName('');
    setMobile('');
    setCity('');
    setUpiId('');
    setGstOrBrand('');
  };

  const handleSmartAutoFillResult = (parsed: ParsedShareResult) => {
    const cleanT = stripExternalStoreNames(parsed.title || '');
    const cat = parsed.category || 'Electronics';
    if (cleanT) setTitle(cleanT);
    setCategory(cat);
    if (parsed.product_link) setSourceLink(parsed.product_link);
    setRawSourcePriceHint(parsed.raw_source_price ?? null);
    if (parsed.supplier_base_price) {
      setBasePrice(String(parsed.supplier_base_price));
    }
    if (parsed.sizes && parsed.sizes.length > 0) {
      setSizesInput(parsed.sizes.join(', '));
    } else {
      setSizesInput(getSmartSizeOptionsForProduct(cat, cleanT).join(', '));
    }
    if (parsed.colors && parsed.colors.length > 0) {
      setColorsInput(parsed.colors.join(', '));
    }
    if (parsed.prose) {
      setDescription(stripExternalStoreNames(parsed.prose));
    }
    const imgs = ensureFourProductImages(
      parsed.images?.[0] || parsed.suggested_image_url,
      parsed.images,
      parsed.suggested_image_url
    );
    setImageUrl(imgs[0]);
    setGalleryImages(imgs);
    manualTouchRef.current = { title: true, description: true, price: true };
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      setImageUrl(dataUrl);
      setGalleryImages(ensureFourProductImages(dataUrl));

      setIsAnalyzingImage(true);
      setPublishError('');
      try {
        const resp = await fetch('/api/analyze-product-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageDataUrl: dataUrl,
            hintCategory: category,
          }),
        });
        if (resp.ok) {
          const aiData = (await resp.json()) as {
            title?: string;
            category?: Exclude<ProductCategory, 'All'>;
            description?: string;
            sizes?: string[];
            colors?: string[];
            estimatedPrice?: number;
            estimated_price?: number;
          };
          if (aiData.category) setCategory(aiData.category);
          if (aiData.title && (!manualTouchRef.current.title || title.trim().length < 5)) {
            setTitle(stripExternalStoreNames(aiData.title));
          }
          if (aiData.description && (!manualTouchRef.current.description || !description.trim())) {
            setDescription(stripExternalStoreNames(aiData.description));
          }
          if (aiData.sizes && aiData.sizes.length > 0) {
            setSizesInput(aiData.sizes.join(', '));
          }
          if (aiData.colors && aiData.colors.length > 0) {
            setColorsInput(aiData.colors.join(', '));
          }
          const aiPrice = aiData.estimatedPrice ?? aiData.estimated_price;
          if (
            aiPrice &&
            aiPrice > 0 &&
            !sourceLink.trim() &&
            (!manualTouchRef.current.price || !basePrice || basePrice === '550')
          ) {
            setBasePrice(String(Math.round(aiPrice)));
          }
          setPublishMsg(
            'AI analyzed your uploaded photo and auto-filled Title, Sizes, Price & Deep Description!'
          );
          window.setTimeout(() => setPublishMsg(''), 4000);
        }
      } catch {
        // Keep uploaded photo cleanly even if offline
      } finally {
        setIsAnalyzingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublishPartnerProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePartner) return;

    setPublishError('');
    setPublishMsg('');

    const numericPrice = Math.round(Number(basePrice) || 0);
    const cleanTitle = stripExternalStoreNames(title.trim());
    if (!cleanTitle || cleanTitle.length < 3) {
      setPublishError('Please enter a valid Product Title.');
      return;
    }
    if (numericPrice <= 0) {
      setPublishError('Please enter a valid Base Price (> ₹0).');
      return;
    }

    const finalImgs = ensureFourProductImages(
      imageUrl.trim() || 'svg:organizer',
      galleryImages
    );
    const parsedSizes = sizesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedColors = colorsInput
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const cleanFinalProse = stripExternalStoreNames(
      description.trim() ||
        `${cleanTitle} — Listed by ${activePartner.businessName} with 25%–40% Extra Discount by This App.`
    );

    const newProduct: Product = {
      id: `prod-partner-${Date.now()}`,
      title: cleanTitle,
      category,
      image_url: finalImgs[0],
      images: finalImgs,
      sizes:
        parsedSizes.length > 0
          ? parsedSizes
          : getSmartSizeOptionsForProduct(category, cleanTitle),
      colors: parsedColors.length > 0 ? parsedColors : ['Royal Navy', 'Orange'],
      prose: cleanFinalProse,
      supplier_base_price: numericPrice,
      product_link:
        sourceLink.trim() ||
        `https://homeshop.in/partner/${activePartner.id.toLowerCase()}`,
      stock_quantity: Math.max(1, Number(stockQty) || 25),
      rating: 4.8,
      reviews_count: 1,
      description: cleanFinalProse,
      created_at: new Date().toISOString(),
      seller_id: activePartner.id,
      seller_role: activePartner.role,
      seller_name: activePartner.businessName,
    };

    onPublishProduct(newProduct);
    setTitle('');
    setSourceLink('');
    setRawSourcePriceHint(null);
    setDescription('');
    manualTouchRef.current = { title: false, description: false, price: false };
    setPublishMsg(
      `"${newProduct.title}" is now live on HomeShop under ${activePartner.id}!`
    );
    window.setTimeout(() => setPublishMsg(''), 4000);
  };

  // Partner-specific products & orders
  const partnerProducts = useMemo(() => {
    if (!activePartner) return [];
    return products.filter((p) => p.seller_id === activePartner.id);
  }, [products, activePartner]);

  const partnerOrders = useMemo(() => {
    if (!activePartner) return [];
    const prodIds = new Set(partnerProducts.map((p) => p.id));
    return orders.filter(
      (o) =>
        o.reseller_id === activePartner.id ||
        o.items.some((item) => prodIds.has(item.productId))
    );
  }, [orders, partnerProducts, activePartner]);

  // If no active partner selected -> Show Registration & Quick ID Login Cards
  if (!activePartner) {
    return (
      <div className="space-y-6 pb-24 lg:pb-12">
        <section className="bg-navy-900 text-white rounded-2xl p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <span className="text-xs font-bold text-orange-300 uppercase tracking-wide">
              HomeShop Seller &amp; Partner Program
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold">
              Become a Reseller or Manufacturer on HomeShop
            </h1>
            <p className="text-xs sm:text-sm text-white/80">
              Create your unique Partner ID in seconds: resell Amazon, Flipkart &amp; Meesho products with a Reseller ID, or list factory-direct goods with a Manufacturer ID.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToStore}
            className="px-4 py-2.5 rounded-xl bg-white text-navy-900 hover:bg-orange-50 text-xs font-bold shrink-0 self-start sm:self-auto cursor-pointer"
          >
            Back to Store
          </button>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Registration Form */}
          <form
            onSubmit={handleRegisterPartner}
            className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5"
          >
            <h2 className="text-lg font-bold text-navy-900">
              Create New Reseller / Manufacturer ID
            </h2>

            {/* Role Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('reseller')}
                className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                  role === 'reseller'
                    ? 'border-orange-500 bg-orange-50/70'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm text-navy-900">
                  <Users className="w-4 h-4 text-orange-500" />
                  <span>Become a Reseller</span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Get a <span className="font-mono font-semibold">HS-RES</span> ID &amp; sell Amazon, Flipkart, or Meesho items on HomeShop.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('manufacturer')}
                className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                  role === 'manufacturer'
                    ? 'border-navy-900 bg-slate-100/80'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm text-navy-900">
                  <Factory className="w-4 h-4 text-navy-900" />
                  <span>Become a Manufacturer</span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Get a <span className="font-mono font-semibold">HS-MFG</span> ID &amp; list your own factory-direct products.
                </p>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Amit Kumar"
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {role === 'manufacturer'
                    ? 'Factory / Brand Name'
                    : 'Reseller Store Name'}
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder={
                    role === 'manufacturer'
                      ? 'e.g. Bharat Kitchen Industries'
                      : 'e.g. SmartDeals Reseller Hub'
                  }
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile"
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Surat / Delhi / Bengaluru"
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payout UPI ID (For Profit Settlement)
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="name@upi or mobile@ybl"
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              {role === 'manufacturer' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    GSTIN / Brand Trademark (Optional)
                  </label>
                  <input
                    type="text"
                    value={gstOrBrand}
                    onChange={(e) => setGstOrBrand(e.target.value.toUpperCase())}
                    placeholder="e.g. 07AABCA1234F1Z5"
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm font-mono uppercase focus:border-orange-500 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {regError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                {regError}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
            >
              {role === 'manufacturer'
                ? 'Generate Manufacturer ID & Start Listing'
                : 'Generate Reseller ID & Start Selling'}
            </button>
          </form>

          {/* Existing Partner Quick-Switch List */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 h-fit">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                Existing Partner IDs (1-Tap Open)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Switch directly into any registered Reseller or Manufacturer workspace without re-entering a PIN.
              </p>
            </div>

            <div className="space-y-3">
              {partners.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPartner(p.id)}
                  className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-orange-500 bg-slate-50/70 hover:bg-orange-50/40 transition-colors cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold text-navy-900">
                      {p.id}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        p.role === 'manufacturer'
                          ? 'bg-navy-900 text-white'
                          : 'bg-orange-500 text-white'
                      }`}
                    >
                      {p.role === 'manufacturer' ? 'Manufacturer' : 'Reseller'}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-navy-900">
                    {p.businessName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {p.fullName} · {p.city}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active Partner Workspace (Reseller or Manufacturer)
  const numericBase = Math.max(0, Number(basePrice) || 0);
  const previewListing = calculateListingPrice(numericBase, markupPercent);
  const previewDiscount = getAppDiscountPercent(previewListing);
  const previewCustomerFinal = Math.max(
    0,
    previewListing - Math.round((previewListing * previewDiscount) / 100)
  );
  const previewProfit = previewCustomerFinal - numericBase;

  return (
    <div className="space-y-6 pb-24 lg:pb-12">
      {/* Partner Banner */}
      <section className="bg-navy-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-orange-300 font-semibold">
            <BadgeCheck className="w-4 h-4 text-emerald-400" />
            <span>
              {activePartner.role === 'manufacturer'
                ? 'Verified Manufacturer Account'
                : 'Verified Reseller Account'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-bold text-white">
              {activePartner.id}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold">
            {activePartner.businessName}
          </h1>
          <p className="text-xs text-white/75">
            {activePartner.fullName} · {activePartner.city} · Payout UPI:{' '}
            {activePartner.upiId}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(activePartner.id);
              } catch {
                // ignore
              }
              setCopiedId(true);
              window.setTimeout(() => setCopiedId(false), 1800);
            }}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            {copiedId ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedId ? 'Copied ID' : `Copy ${activePartner.id}`}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectPartner(null)}
            className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Switch Partner ID</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Listing Form */}
        <form
          onSubmit={handlePublishPartnerProduct}
          className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
              <PackagePlus className="w-5 h-5 text-orange-500" />
              <span>
                {activePartner.role === 'manufacturer'
                  ? 'List Your Manufactured Product Directly'
                  : 'List External Product (Amazon / Flipkart / Meesho)'}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {activePartner.role === 'manufacturer'
                ? 'Set your wholesale factory price; HomeShop applies retail markup and publishes directly to customers.'
                : 'Paste any link or share text from 50+ shopping apps below to auto-fill and sell on HomeShop.'}
            </p>
          </div>

          {/* Separate Auto Upload by Link Paste & Manual Upload Product Mode Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setUploadMode('auto-link')}
              className={`p-3 rounded-2xl border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                uploadMode === 'auto-link'
                  ? 'border-orange-500 bg-orange-50 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-orange-300'
              }`}
            >
              <ClipboardPaste className="w-4.5 h-4.5 text-orange-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-navy-900">
                  Auto Upload by Link Paste
                </p>
                <p className="text-[10.5px] font-semibold text-slate-500 truncate">
                  Paste shopping URL / share text
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setUploadMode('manual')}
              className={`p-3 rounded-2xl border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                uploadMode === 'manual'
                  ? 'border-navy-900 bg-indigo-50 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-indigo-300'
              }`}
            >
              <Upload className="w-4.5 h-4.5 text-navy-900 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-navy-900">
                  Manual Upload Product
                </p>
                <p className="text-[10.5px] font-semibold text-slate-500 truncate">
                  Upload photo + manual fill
                </p>
              </div>
            </button>
          </div>

          {uploadMode === 'auto-link' && (
            <SmartPasteBox onAutoFill={handleSmartAutoFillResult} />
          )}

          {/* STEP 1 FOR MANUAL UPLOAD: Photo Upload First -> AI Auto-Fills Title & Long Description */}
          <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-2.5">
            <label className="block text-xs font-extrabold text-navy-900">
              1. Upload Product Photo First (AI reads image to auto-fill Title &amp; Deep Description — or fill manually)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <label className="h-11 px-4 rounded-xl bg-gradient-to-r from-navy-900 to-indigo-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap">
                <ImagePlus className="w-4 h-4" />
                <span>
                  {isAnalyzingImage
                    ? 'AI Reading Photo...'
                    : 'Upload Photo (AI Auto-Fill)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleGalleryUpload}
                  className="sr-only"
                />
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                  setGalleryImages(ensureFourProductImages(e.target.value));
                }}
                placeholder="Or paste https://... image URL"
                className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-4 gap-2 pt-1">
              {galleryImages.slice(0, 4).map((gImg, idx) => (
                <div
                  key={idx}
                  className="aspect-square rounded-xl overflow-hidden border border-orange-200 bg-white"
                >
                  <ProductIllustration
                    imageUrl={gImg}
                    title={`Partner preview ${idx + 1}`}
                    className="!p-1"
                  />
                </div>
              ))}
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {SVG_PRESET_KEYS.slice(0, 8).map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => {
                    setImageUrl(preset.key);
                    setGalleryImages(ensureFourProductImages(preset.key));
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    imageUrl === preset.key
                      ? 'bg-orange-500 text-white'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {preset.key}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                2. Full Product Title (No external store names)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  manualTouchRef.current.title = e.target.value.trim().length > 0;
                  setTitle(e.target.value);
                }}
                placeholder="Full descriptive product title"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => {
                  const nextCat = e.target.value as Exclude<ProductCategory, 'All'>;
                  setCategory(nextCat);
                  setSizesInput(
                    getSmartSizeOptionsForProduct(nextCat, title).join(', ')
                  );
                }}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {activePartner.role === 'manufacturer'
                  ? 'Factory Wholesale Price (₹)'
                  : 'Amount (₹ — Auto +44% on Pasted Links)'}
              </label>
              <input
                type="number"
                min={1}
                value={basePrice}
                onChange={(e) => {
                  manualTouchRef.current.price = true;
                  setBasePrice(e.target.value);
                  setRawSourcePriceHint(null);
                }}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-bold tabular-nums focus:border-orange-500 focus:outline-none"
              />
              {rawSourcePriceHint && rawSourcePriceHint > 0 && (
                <p className="text-[11px] font-bold text-emerald-700 mt-1">
                  Source ₹{rawSourcePriceHint} + 44% = ₹{numericBase}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Stock Quantity
              </label>
              <input
                type="number"
                min={1}
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm tabular-nums focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {activePartner.role === 'manufacturer'
                  ? 'Catalog / Reference Link (Optional)'
                  : 'Source Product URL (Admin Reference Only)'}
              </label>
              <input
                type="url"
                value={sourceLink}
                onChange={(e) => setSourceLink(e.target.value)}
                placeholder="https://..."
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category-Smart Sizes (comma separated)
              </label>
              <input
                type="text"
                value={sizesInput}
                onChange={(e) => setSizesInput(e.target.value)}
                placeholder="Years for Kids, UK 5-10 for Shoes, S-XXXL for Apparel"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Colours (comma separated)
              </label>
              <input
                type="text"
                value={colorsInput}
                onChange={(e) => setColorsInput(e.target.value)}
                placeholder="Royal Navy, Sunset Orange"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Long Deep Product Description &amp; Full Details
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => {
                manualTouchRef.current.description = e.target.value.trim().length > 0;
                setDescription(e.target.value);
              }}
              placeholder="Specs, fabric/build quality, size guide, warranty, and packaging details..."
              className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          {publishError && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {publishError}
            </p>
          )}
          {publishMsg && (
            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{publishMsg}</span>
            </p>
          )}

          <button
            type="submit"
            className="w-full h-12 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white font-extrabold text-sm transition-all cursor-pointer"
          >
            {uploadMode === 'manual'
              ? 'Manual Upload & Publish to Storefront'
              : 'Publish to HomeShop Storefront'}
          </button>
        </form>

        {/* Partner Margin Preview & Listed Items */}
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-navy-900">
              Pricing &amp; Margin Preview
            </h3>
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
              <ProductIllustration
                imageUrl={imageUrl}
                title={title || 'Preview'}
              />
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Base Cost</span>
                <span className="font-bold tabular-nums text-navy-900">
                  {formatINR(numericBase)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Store Listing (+{markupPercent}%)</span>
                <span className="font-bold tabular-nums text-navy-900">
                  {formatINR(previewListing)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-700 font-bold pt-1 border-t border-slate-100">
                <span>Est. Margin / Sale</span>
                <span className="tabular-nums">+{formatINR(previewProfit)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-orange-500" />
                <span>My Listed Items ({partnerProducts.length})</span>
              </h3>
              <span className="text-xs font-semibold text-emerald-700">
                {partnerOrders.length} Orders
              </span>
            </div>

            {partnerProducts.length === 0 ? (
              <p className="text-xs text-slate-500">
                No products listed under {activePartner.id} yet.
              </p>
            ) : (
              <ul className="space-y-2 max-h-60 overflow-y-auto">
                {partnerProducts.map((prod) => (
                  <li
                    key={prod.id}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-navy-900 truncate">
                        {prod.title}
                      </p>
                      <p className="text-slate-500">
                        Base: {formatINR(prod.supplier_base_price)} · Stock:{' '}
                        {prod.stock_quantity}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(prod.id)}
                      aria-label={`Delete ${prod.title}`}
                      className="w-7 h-7 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
