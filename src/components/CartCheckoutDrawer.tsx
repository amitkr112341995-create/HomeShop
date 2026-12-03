import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  MapPin,
  Minus,
  Palette,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import {
  CartItem,
  DeliveryAddress,
  Order,
  PaymentMethod,
  Product,
  ReturnPolicyType,
  UserProfile,
} from '../types';
import {
  calculateCartSummary,
  formatINR,
  generateRandomOrderDiscountPercent,
  getSmartSizeOptionsForProduct,
  maskAccountNumber,
  maskUpiId,
  stripExternalStoreNames,
} from '../utils/pricing';
import { ProductIllustration } from './ProductIllustration';

export interface BuyNowRequest {
  productId: string;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
  nonce: number;
}

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  markupPercent: number;
  profile: UserProfile;
  buyNowRequest: BuyNowRequest | null;
  onUpdateQty: (productId: string, qty: number) => void;
  onUpdateCartItem: (productId: string, patch: Partial<CartItem>) => void;
  onRemoveItem: (productId: string) => void;
  onPlaceOrder: (order: Order, savedNewAddress?: DeliveryAddress) => void;
  onViewOrders: () => void;
}

const CITY_HINTS = [
  { city: 'Patna', district: 'Patna', state: 'Bihar', pincode: '800001' },
  { city: 'Noida', district: 'Gautam Buddh Nagar', state: 'Uttar Pradesh', pincode: '201301' },
  { city: 'Lucknow', district: 'Lucknow', state: 'Uttar Pradesh', pincode: '226001' },
  { city: 'New Delhi', district: 'Central Delhi', state: 'Delhi', pincode: '110001' },
  { city: 'Jaipur', district: 'Jaipur', state: 'Rajasthan', pincode: '302001' },
  { city: 'Mumbai', district: 'Mumbai', state: 'Maharashtra', pincode: '400001' },
  { city: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka', pincode: '560038' },
  { city: 'Kolkata', district: 'Kolkata', state: 'West Bengal', pincode: '700001' },
];

const STANDARD_SIZE_OPTIONS = [
  'Child (2-4Y)',
  'Child (5-7Y)',
  'Child (8-12Y)',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  'XXXL',
  'Free Size',
];

const DEFAULT_COLOR_OPTIONS = [
  'Royal Navy',
  'Sunset Orange',
  'Jet Black',
  'Emerald Green',
  'Rose Pink',
  'Pearl White',
];

function getColorHex(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('navy')) return '#1e3a8a';
  if (lower.includes('blue') || lower.includes('sky')) return '#0284c7';
  if (lower.includes('orange') || lower.includes('tangerine') || lower.includes('rust'))
    return '#f97316';
  if (lower.includes('pink') || lower.includes('rose')) return '#ec4899';
  if (lower.includes('red') || lower.includes('crimson') || lower.includes('ruby'))
    return '#e11d48';
  if (lower.includes('green') || lower.includes('emerald') || lower.includes('mint'))
    return '#10b981';
  if (lower.includes('yellow') || lower.includes('gold')) return '#eab308';
  if (lower.includes('black') || lower.includes('charcoal')) return '#0f172a';
  if (lower.includes('white') || lower.includes('ivory') || lower.includes('silver'))
    return '#e2e8f0';
  if (lower.includes('violet') || lower.includes('purple')) return '#7c3aed';
  return '#f97316';
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  products,
  markupPercent,
  profile,
  buyNowRequest,
  onUpdateQty,
  onUpdateCartItem,
  onRemoveItem,
  onPlaceOrder,
}) => {
  const [step, setStep] = useState<'options' | 'cart' | 'checkout' | 'razorpay'>('cart');
  const [activeProductId, setActiveProductId] = useState<string | null>(null);

  // Return Policy & Variants State
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [returnPolicy, setReturnPolicy] =
    useState<ReturnPolicyType>('ALL_ISSUE_EASY');

  // Existing customer address selection vs new address form
  const hasExistingAddresses = profile.addresses.length > 0;
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    profile.addresses.find((a) => a.isDefault)?.id ||
      profile.addresses[0]?.id ||
      ''
  );
  const [useNewAddressForm, setUseNewAddressForm] = useState<boolean>(
    !hasExistingAddresses
  );

  // Detailed First-Time Address Fields
  const [fullName, setFullName] = useState(profile.fullName || '');
  const [mobile, setMobile] = useState(profile.mobile || '');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [block, setBlock] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [onlineMode, setOnlineMode] = useState<'UPI' | 'BANK_LINK'>('UPI');
  const [sandboxUpi, setSandboxUpi] = useState(
    profile.upi?.upiId || 'customer@okicici'
  );
  const [bankHolderName, setBankHolderName] = useState(
    profile.bankAccount?.accountHolderName || profile.fullName || ''
  );
  const [bankName, setBankName] = useState(
    profile.bankAccount?.bankName || ''
  );
  const [bankAccountNumber, setBankAccountNumber] = useState(
    profile.bankAccount?.accountNumber || ''
  );
  const [bankIfsc, setBankIfsc] = useState(
    profile.bankAccount?.ifscCode || ''
  );
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [orderRandomDiscountPercent, setOrderRandomDiscountPercent] = useState<number>(() =>
    generateRandomOrderDiscountPercent()
  );
  const [formError, setFormError] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);

  // Roll a fresh 15%-20% random order discount whenever drawer opens + Buy Now jumps directly to Checkout
  useEffect(() => {
    if (!isOpen) return;
    setOrderRandomDiscountPercent(generateRandomOrderDiscountPercent());
    if (buyNowRequest) {
      const prod = products.find((p) => p.id === buyNowRequest.productId);
      setActiveProductId(buyNowRequest.productId);
      setSelectedColor(
        buyNowRequest.selectedColor ||
          prod?.colors?.[0] ||
          DEFAULT_COLOR_OPTIONS[0]
      );
      setSelectedSize(
        buyNowRequest.selectedSize ||
          (prod
            ? getSmartSizeOptionsForProduct(prod.category, prod.title)[0]
            : 'Standard')
      );
      setReturnPolicy('ALL_ISSUE_EASY');
      setStep('checkout');
      setFormError('');
    } else {
      setStep('cart');
    }
  }, [isOpen, buyNowRequest, products]);

  // Keep address mode synchronized with profile.addresses
  useEffect(() => {
    if (profile.addresses.length > 0) {
      if (!selectedAddressId || !profile.addresses.some((a) => a.id === selectedAddressId)) {
        const def =
          profile.addresses.find((a) => a.isDefault) || profile.addresses[0];
        setSelectedAddressId(def.id);
      }
      setUseNewAddressForm(false);
    } else {
      setSelectedAddressId('');
      setUseNewAddressForm(true);
    }
  }, [profile.addresses, selectedAddressId]);

  useEffect(() => {
    if (!fullName && profile.fullName) setFullName(profile.fullName);
    if (!mobile && profile.mobile) setMobile(profile.mobile);
    if (!bankHolderName && profile.fullName) setBankHolderName(profile.fullName);
  }, [profile.fullName, profile.mobile, fullName, mobile, bankHolderName]);

  const activeBuyNowProduct = useMemo(
    () => products.find((p) => p.id === activeProductId) || null,
    [products, activeProductId]
  );

  const summary = useMemo(
    () =>
      calculateCartSummary(
        cart,
        products,
        markupPercent,
        returnPolicy,
        orderRandomDiscountPercent
      ),
    [cart, products, markupPercent, returnPolicy, orderRandomDiscountPercent]
  );

  const previewAddress = useMemo(() => {
    if (!useNewAddressForm && selectedAddressId) {
      const existing = profile.addresses.find((a) => a.id === selectedAddressId);
      if (existing) return existing;
    }
    return {
      fullName: fullName.trim(),
      mobile: mobile.trim(),
      street: street.trim(),
      landmark: landmark.trim(),
      block: block.trim(),
      district: district.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pincode: pincode.trim(),
    };
  }, [
    useNewAddressForm,
    selectedAddressId,
    profile.addresses,
    fullName,
    mobile,
    street,
    landmark,
    block,
    district,
    city,
    stateName,
    pincode,
  ]);

  if (!isOpen) return null;

  const availableColors = Array.from(
    new Set([
      ...(activeBuyNowProduct?.colors || []),
      ...DEFAULT_COLOR_OPTIONS,
    ])
  ).slice(0, 8);

  const availableSizes = activeBuyNowProduct
    ? getSmartSizeOptionsForProduct(
        activeBuyNowProduct.category,
        stripExternalStoreNames(activeBuyNowProduct.title)
      )
    : STANDARD_SIZE_OPTIONS;

  const applyCityHint = (hint: (typeof CITY_HINTS)[number]) => {
    setCity(hint.city);
    setDistrict(hint.district);
    setStateName(hint.state);
    setPincode(hint.pincode);
    setFormError('');
  };

  const handleConfirmOptions = () => {
    if (activeProductId) {
      onUpdateCartItem(activeProductId, {
        selectedColor: selectedColor || availableColors[0],
        selectedSize: selectedSize || availableSizes[0],
        returnPolicy,
      });
    }
    setFormError('');
    setStep('checkout');
  };

  const getSelectedOrNewAddress = (): {
    address: DeliveryAddress | null;
    isNew: boolean;
  } => {
    if (!useNewAddressForm && selectedAddressId) {
      const existing = profile.addresses.find((a) => a.id === selectedAddressId);
      if (existing) {
        return { address: existing, isNew: false };
      }
    }

    if (!fullName.trim() || fullName.trim().length < 2) {
      setFormError('Please enter recipient full name.');
      return { address: null, isNew: true };
    }
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setFormError('Please enter a valid 10-digit Indian mobile number.');
      return { address: null, isNew: true };
    }
    if (!street.trim() || street.trim().length < 4) {
      setFormError('Please enter House No., Village, Colony or Street.');
      return { address: null, isNew: true };
    }
    if (!landmark.trim()) {
      setFormError('Please enter Near / Landmark (e.g. Near Shiv Mandir).');
      return { address: null, isNew: true };
    }
    if (!block.trim()) {
      setFormError('Please enter Block / Tehsil name.');
      return { address: null, isNew: true };
    }
    if (!district.trim()) {
      setFormError('Please enter District name.');
      return { address: null, isNew: true };
    }
    if (!city.trim() || !stateName.trim()) {
      setFormError('Please enter both City/Town and State.');
      return { address: null, isNew: true };
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setFormError('Please enter a valid 6-digit PIN Code.');
      return { address: null, isNew: true };
    }

    const built: DeliveryAddress = {
      id: `addr-${Date.now()}`,
      label: profile.addresses.length === 0 ? 'Home' : 'Saved Address',
      fullName: fullName.trim(),
      mobile: mobile.trim(),
      street: street.trim(),
      landmark: landmark.trim(),
      block: block.trim(),
      district: district.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pincode: pincode.trim(),
      isDefault: profile.addresses.length === 0,
    };
    return { address: built, isNew: true };
  };

  const finalizeOrder = (method: PaymentMethod, paymentRef?: string) => {
    const { address, isNew } = getSelectedOrNewAddress();
    if (!address) return;

    const orderId = `HS-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: Order = {
      id: orderId,
      created_at: new Date().toISOString(),
      customer_name: address.fullName,
      customer_mobile: address.mobile,
      customer_email: profile.email || 'customer@homeshop.in',
      delivery_address: address,
      items: summary.lineItems.map((line) => {
        const cartEntry = cart.find((c) => c.productId === line.product.id);
        return {
          productId: line.product.id,
          title: stripExternalStoreNames(line.product.title),
          category: line.product.category,
          image_url: line.product.image_url,
          quantity: line.quantity,
          selectedSize:
            cartEntry?.selectedSize ||
            (line.product.id === activeProductId ? selectedSize : line.product.sizes?.[0]),
          selectedColor:
            cartEntry?.selectedColor ||
            (line.product.id === activeProductId ? selectedColor : line.product.colors?.[0]),
          returnPolicy,
          listing_price: line.pricing.listingPrice,
          app_discount_percent: line.pricing.appDiscountPercent,
          final_unit_price: line.pricing.finalPrice,
          supplier_base_price: line.product.supplier_base_price,
          product_link: line.product.product_link,
        };
      }),
      listing_total: summary.listingTotal,
      app_discount_amount: summary.appDiscountTotal,
      app_discount_percent_avg: summary.avgDiscountPercent,
      extra_policy_discount_amount: summary.extraWrongDefectedDiscount,
      return_policy: returnPolicy,
      final_paid_amount: summary.finalPayable,
      supplier_base_cost_total: summary.supplierCostTotal,
      net_profit: summary.estimatedNetProfit,
      payment_method: method,
      payment_reference: paymentRef,
      status: 'Order Placed',
      is_new_for_admin: true,
    };

    onPlaceOrder(newOrder, isNew ? address : undefined);
    onClose();
  };

  const handleProceedOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const { address } = getSelectedOrNewAddress();
    if (!address) return;
    setFormError('');

    if (paymentMethod === 'COD') {
      finalizeOrder('COD', 'COD-VERIFY');
    } else {
      setStep('razorpay');
    }
  };

  const handleSimulateRazorpay = () => {
    if (onlineMode === 'UPI') {
      if (!sandboxUpi.includes('@')) {
        setFormError('Enter a valid UPI ID (e.g. name@okicici).');
        return;
      }
      setFormError('');
      setProcessingPayment(true);
      window.setTimeout(() => {
        setProcessingPayment(false);
        const ref = `RZP-UPI-${Math.floor(100000 + Math.random() * 900000)}`;
        finalizeOrder('ONLINE_UPI_RAZORPAY', ref);
      }, 700);
    } else {
      if (!bankHolderName.trim() || !bankName.trim()) {
        setFormError('Please enter Account Holder Name and Bank Name.');
        return;
      }
      if (bankAccountNumber.replace(/\s+/g, '').length < 9) {
        setFormError('Please enter a valid Bank Account Number (9+ digits).');
        return;
      }
      if (bankIfsc.trim().length < 6) {
        setFormError('Please enter valid Bank IFSC Code.');
        return;
      }
      setFormError('');
      setProcessingPayment(true);
      window.setTimeout(() => {
        setProcessingPayment(false);
        const ref = `BNK-${bankName.trim().slice(0, 4).toUpperCase()}-${bankAccountNumber.slice(-4)}`;
        finalizeOrder('ONLINE_UPI_RAZORPAY', ref);
      }, 750);
    }
  };

  const handleBackStep = () => {
    if (step === 'razorpay') {
      setStep('checkout');
    } else if (step === 'checkout') {
      if (buyNowRequest) {
        onClose();
      } else {
        setStep('cart');
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart and Buy Now Checkout"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl border-l border-orange-200"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-orange-100 flex items-center justify-between gap-3 bg-gradient-to-r from-orange-50/70 via-white to-indigo-50/70">
          <div className="flex items-center gap-2.5">
            {(step === 'checkout' || step === 'razorpay') && (
              <button
                type="button"
                aria-label="Back"
                onClick={handleBackStep}
                className="w-9 h-9 rounded-xl hover:bg-orange-100 flex items-center justify-center text-navy-900 cursor-pointer"
              >
                <ArrowLeft className="w-4.5 h-4.5" />
              </button>
            )}
            <div>
              <h2 className="text-base font-extrabold text-navy-900">
                {step === 'options' && 'Select Colour, Size & Return Policy'}
                {step === 'cart' && `Shopping Cart (${summary.totalItems})`}
                {step === 'checkout' && 'Delivery Address & Confirm Order'}
                {step === 'razorpay' && 'Online Payment Verification'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {step === 'options' &&
                  'Wrong/Defected Return choose karne par Extra 3% kam lagega!'}
                {step === 'cart' &&
                  `Random ${summary.avgDiscountPercent}% Order Discount active (15%–25% Extra by This App)`}
                {step === 'checkout' &&
                  (hasExistingAddresses
                    ? 'Existing Customer: Address tick/select karein ya naya jodein'
                    : 'First Time Order: Landmark, Block & District details bharein')}
                {step === 'razorpay' && 'Instant UPI & Bank Link Payment Verification'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-orange-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* STEP: BUY NOW OPTIONS (Colour -> Size (Child..XXXL) -> Return Policy (-3% on Wrong/Defected)) */}
          {step === 'options' && activeBuyNowProduct && (
            <div className="space-y-5">
              {/* Product Preview Card */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-orange-50 via-white to-sky-50 border border-orange-200 flex items-center gap-3">
                <div className="w-18 h-18 rounded-xl overflow-hidden border border-orange-200 bg-white shrink-0">
                  <ProductIllustration
                    imageUrl={activeBuyNowProduct.image_url}
                    title={activeBuyNowProduct.title}
                    className="!p-1"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold text-orange-600 uppercase">
                    {activeBuyNowProduct.category}
                  </span>
                  <h3 className="text-sm font-bold text-navy-900 line-clamp-2 leading-snug">
                    {activeBuyNowProduct.title}
                  </h3>
                  <p className="text-xs font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                    Payable: {formatINR(summary.finalPayable)}
                    {summary.extraWrongDefectedDiscount > 0 && (
                      <span className="ml-1.5 text-[10px] text-rose-600">
                        (Extra 3% OFF applied!)
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* 1. Select Colour */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-orange-500" />
                  <span>1. Select Colour:</span>
                  <span className="text-orange-600">{selectedColor}</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableColors.map((col) => {
                    const active = selectedColor === col;
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setSelectedColor(col)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                          active
                            ? 'bg-orange-50 border-orange-500 text-orange-700 ring-2 ring-orange-200'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-orange-300'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                          style={{ backgroundColor: getColorHex(col) }}
                        />
                        <span>{col}</span>
                        {active && <Check className="w-3.5 h-3.5 text-orange-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Select Size (Child, S, M, L, XL, XXL, XXXL etc.) */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                  <Ruler className="w-4 h-4 text-indigo-600" />
                  <span>2. Select Size (Child / S / M / L / XL / XXXL):</span>
                  <span className="text-indigo-700">{selectedSize}</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {availableSizes.map((sz) => {
                    const active = selectedSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? 'bg-navy-900 border-navy-900 text-white shadow-xs'
                            : 'bg-white border-slate-200 text-navy-900 hover:border-orange-400'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Select Return Policy */}
              <div className="space-y-2.5">
                <label className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>3. Select Return Policy:</span>
                </label>

                <button
                  type="button"
                  onClick={() => setReturnPolicy('ALL_ISSUE_EASY')}
                  className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                    returnPolicy === 'ALL_ISSUE_EASY'
                      ? 'border-navy-900 bg-indigo-50/60 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                      returnPolicy === 'ALL_ISSUE_EASY'
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-slate-300'
                    }`}
                  >
                    {returnPolicy === 'ALL_ISSUE_EASY' && (
                      <Check className="w-3 h-3" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-navy-900">
                        All Issue Easy Reply &amp; Return
                      </span>
                      <span className="text-[11px] font-bold text-slate-600">
                        Standard Price
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Size, colour, fit ya kisi bhi issue par aasaan return &amp; fast reply support.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setReturnPolicy('WRONG_DEFECTED_ONLY')}
                  className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                    returnPolicy === 'WRONG_DEFECTED_ONLY'
                      ? 'border-emerald-600 bg-emerald-50/70 shadow-sm'
                      : 'border-emerald-200 hover:border-emerald-400 bg-emerald-50/20'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                      returnPolicy === 'WRONG_DEFECTED_ONLY'
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-emerald-400'
                    }`}
                  >
                    {returnPolicy === 'WRONG_DEFECTED_ONLY' && (
                      <Check className="w-3 h-3" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-extrabold text-navy-900">
                        Only Wrong / Defected Item Allowed
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[10px] font-extrabold shadow-2xs">
                        Extra 3% Kam Lagega!
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800 font-medium mt-0.5">
                      Sirf galat ya kharab item par return — aapko turant Extra 3% OFF discount milega!
                    </p>
                  </div>
                </button>
              </div>

              {/* Price Summary in Options */}
              <div className="rounded-2xl border border-orange-200 bg-orange-50/50 p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Listing Price</span>
                  <span className="tabular-nums">{formatINR(summary.listingTotal)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>App Discount ({summary.avgDiscountPercent}% OFF)</span>
                  <span className="tabular-nums">-{formatINR(summary.appDiscountTotal)}</span>
                </div>
                {summary.extraWrongDefectedDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-extrabold">
                    <span>Wrong/Defected Policy Extra 3% OFF</span>
                    <span className="tabular-nums">
                      -{formatINR(summary.extraWrongDefectedDiscount)}
                    </span>
                  </div>
                )}
                <div className="pt-1.5 border-t border-orange-200 flex justify-between items-baseline">
                  <span className="font-extrabold text-navy-900">Final Payable</span>
                  <span className="text-lg font-black text-navy-900 tabular-nums">
                    {formatINR(summary.finalPayable)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* STEP: CART */}
          {step === 'cart' && (
            <>
              {summary.lineItems.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
                    <ShoppingBag className="w-7 h-7" />
                  </div>
                  <p className="text-base font-semibold text-navy-900">
                    Your HomeShop cart is empty
                  </p>
                  <p className="text-sm text-slate-500 max-w-xs mx-auto">
                    Add products from the storefront to unlock 15%–25% Extra Discount by This App.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-orange-500 transition-colors cursor-pointer"
                  >
                    Browse Products
                  </button>
                </div>
              ) : (
                <>
                  <ul className="space-y-3">
                    {summary.lineItems.map((line) => {
                      const entry = cart.find(
                        (c) => c.productId === line.product.id
                      );
                      return (
                        <li
                          key={line.product.id}
                          className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 flex gap-3.5"
                        >
                          <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0">
                            <ProductIllustration
                              imageUrl={line.product.image_url}
                              title={line.product.title}
                              className="!p-1.5"
                            />
                          </div>

                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-slate-500">
                                  {line.product.category}
                                  {entry?.selectedSize
                                    ? ` · Size: ${entry.selectedSize}`
                                    : ''}
                                  {entry?.selectedColor
                                    ? ` · ${entry.selectedColor}`
                                    : ''}
                                </p>
                                <h3 className="text-sm font-semibold text-navy-900 line-clamp-1">
                                  {line.product.title}
                                </h3>
                              </div>
                              <button
                                type="button"
                                aria-label={`Remove ${line.product.title}`}
                                onClick={() => onRemoveItem(line.product.id)}
                                className="w-8 h-8 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-2 mt-2 flex-wrap">
                              <div>
                                <span className="text-sm font-bold text-navy-900 tabular-nums">
                                  {formatINR(line.lineFinal)}
                                </span>
                                <span className="ml-1.5 text-xs text-slate-400 line-through tabular-nums">
                                  {formatINR(line.lineListing)}
                                </span>
                                <span className="ml-1.5 text-[11px] font-semibold text-orange-600">
                                  {line.pricing.appDiscountPercent}% OFF
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <div className="flex items-center gap-1 border border-slate-200 bg-white rounded-lg p-0.5">
                                  <button
                                    type="button"
                                    aria-label="Decrease quantity"
                                    onClick={() =>
                                      onUpdateQty(line.product.id, line.quantity - 1)
                                    }
                                    className="w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="w-6 text-center text-xs font-bold tabular-nums">
                                    {line.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label="Increase quantity"
                                    onClick={() =>
                                      onUpdateQty(line.product.id, line.quantity + 1)
                                    }
                                    className="w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveProductId(line.product.id);
                                    setSelectedColor(
                                      entry?.selectedColor ||
                                        line.product.colors?.[0] ||
                                        DEFAULT_COLOR_OPTIONS[0]
                                    );
                                    setSelectedSize(
                                      entry?.selectedSize ||
                                        line.product.sizes?.[0] ||
                                        'Standard'
                                    );
                                    setStep('checkout');
                                  }}
                                  className="px-2.5 h-8 rounded-lg bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white text-[11px] font-extrabold cursor-pointer shadow-2xs"
                                >
                                  Buy Now
                                </button>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Quick Return Policy Toggle in Cart */}
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-2">
                    <p className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Return Policy (Extra 3% Discount Option)</span>
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setReturnPolicy('ALL_ISSUE_EASY')}
                        className={`p-2 rounded-xl border text-left text-[11px] font-bold cursor-pointer ${
                          returnPolicy === 'ALL_ISSUE_EASY'
                            ? 'bg-navy-900 text-white border-navy-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        All Issue Easy Return
                      </button>
                      <button
                        type="button"
                        onClick={() => setReturnPolicy('WRONG_DEFECTED_ONLY')}
                        className={`p-2 rounded-xl border text-left text-[11px] font-bold cursor-pointer ${
                          returnPolicy === 'WRONG_DEFECTED_ONLY'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-emerald-800 border-emerald-300'
                        }`}
                      >
                        Wrong/Defected Only (-3% OFF)
                      </button>
                    </div>
                  </div>

                  {/* Transparent Price Breakdown */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                    <h3 className="text-xs font-bold text-navy-900 uppercase tracking-wide">
                      Price Breakdown
                    </h3>
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>Store Listing Price</span>
                      <span className="font-medium tabular-nums">
                        {formatINR(summary.listingTotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm text-emerald-700">
                      <span>
                        Order Discount Applied ({summary.avgDiscountPercent}% Random OFF · 15%–20%)
                      </span>
                      <span className="font-semibold tabular-nums">
                        -{formatINR(summary.appDiscountTotal)}
                      </span>
                    </div>
                    {summary.extraWrongDefectedDiscount > 0 && (
                      <div className="flex justify-between text-sm text-emerald-700 font-bold">
                        <span>Wrong/Defected Return Extra 3% OFF</span>
                        <span className="tabular-nums">
                          -{formatINR(summary.extraWrongDefectedDiscount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>Delivery Charges</span>
                      <span className="font-semibold text-emerald-700">FREE</span>
                    </div>
                    <div className="pt-2.5 border-t border-slate-100 flex justify-between items-baseline">
                      <span className="text-sm font-bold text-navy-900">
                        Final Payable Amount
                      </span>
                      <span className="text-xl font-extrabold text-navy-900 tabular-nums">
                        {formatINR(summary.finalPayable)}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* STEP: CHECKOUT (Existing Customer Tick Select vs First-Time Landmark/Block/District Form) */}
          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handleProceedOrder} className="space-y-5">
              {/* Existing Customer: Saved Address Tick / Select */}
              {profile.addresses.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-orange-500" />
                      <span>Select Delivery Address (Tick Karein)</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setUseNewAddressForm((v) => !v)}
                      className="text-[11px] font-bold text-orange-600 hover:underline cursor-pointer"
                    >
                      {useNewAddressForm
                        ? 'Use Saved Address'
                        : '+ Add New Address'}
                    </button>
                  </div>

                  {!useNewAddressForm && (
                    <div className="space-y-2">
                      {profile.addresses.map((addr) => {
                        const ticked = selectedAddressId === addr.id;
                        return (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => {
                              setSelectedAddressId(addr.id);
                              setUseNewAddressForm(false);
                              setFormError('');
                            }}
                            className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                              ticked
                                ? 'border-emerald-600 bg-emerald-50/70 shadow-xs'
                                : 'border-slate-200 bg-white hover:border-orange-300'
                            }`}
                          >
                            <div
                              className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                                ticked
                                  ? 'border-emerald-600 bg-emerald-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {ticked && <Check className="w-3.5 h-3.5" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-extrabold text-navy-900">
                                  {addr.label} · {addr.fullName} ({addr.mobile})
                                </span>
                                {ticked && (
                                  <span className="text-[10px] font-extrabold text-emerald-700 flex items-center gap-0.5">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Selected
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 mt-1 break-words">
                                {addr.street}
                                {addr.landmark ? `, Near ${addr.landmark}` : ''}
                                {addr.block ? `, Block ${addr.block}` : ''}
                                {addr.district ? `, Dist. ${addr.district}` : ''},{' '}
                                {addr.city}, {addr.state} - {addr.pincode}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* First-Time Customer OR Add New Address Form */}
              {(profile.addresses.length === 0 || useNewAddressForm) && (
                <div className="space-y-3 bg-orange-50/35 border border-orange-200/80 rounded-2xl p-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-navy-900 uppercase tracking-wide">
                      Full Delivery Address Details
                    </h3>
                    <span className="text-[10px] font-bold text-orange-600">
                      Quick city hints
                    </span>
                  </div>

                  {/* Quick City Auto-Fill Suggestions */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {CITY_HINTS.map((hint) => (
                      <button
                        key={hint.city}
                        type="button"
                        onClick={() => applyCityHint(hint)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-orange-200 hover:bg-orange-100 text-[11px] font-semibold text-navy-900 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        {hint.city} ({hint.pincode})
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onFocus={() => setFocusedField('fullName')}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Recipient Full Name"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
                      />
                      {focusedField === 'fullName' && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {Array.from(
                            new Set(
                              [
                                profile.fullName,
                                'Amit Kumar',
                                'Priya Sharma',
                                'Rahul Verma',
                              ].filter(Boolean)
                            )
                          ).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setFullName(s);
                              }}
                              className="px-2 py-0.5 rounded-md bg-orange-100 hover:bg-orange-500 hover:text-white text-[10px] font-bold text-navy-900 cursor-pointer"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={mobile}
                        onFocus={() => setFocusedField('mobile')}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder="10-digit mobile"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm tabular-nums focus:border-orange-500 focus:outline-none"
                      />
                      {focusedField === 'mobile' && profile.mobile && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setMobile(profile.mobile);
                            }}
                            className="px-2 py-0.5 rounded-md bg-orange-100 hover:bg-orange-500 hover:text-white text-[10px] font-bold text-navy-900 tabular-nums cursor-pointer"
                          >
                            Use {profile.mobile}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Village / House No. / Mohalla &amp; Street *
                    </label>
                    <input
                      type="text"
                      value={street}
                      onFocus={() => setFocusedField('street')}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="e.g. Village Ghongheya, House 14, Ward 5"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
                    />
                    {focusedField === 'street' && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {[
                          'Village Ghongheya, Ward 5',
                          'Main Market Road, House 18',
                          'Station Road, Colony 2',
                        ].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setStreet(s);
                            }}
                            className="px-2 py-0.5 rounded-md bg-orange-100 hover:bg-orange-500 hover:text-white text-[10px] font-bold text-navy-900 cursor-pointer"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Landmark &amp; Near By *
                      </label>
                      <input
                        type="text"
                        value={landmark}
                        onFocus={() => setFocusedField('landmark')}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="e.g. Near Durga Mandir / Middle School"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
                      />
                      {focusedField === 'landmark' && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {[
                            'Near Durga Mandir',
                            'Near Primary School',
                            'Near Bus Stand',
                          ].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setLandmark(s);
                              }}
                              className="px-2 py-0.5 rounded-md bg-orange-100 hover:bg-orange-500 hover:text-white text-[10px] font-bold text-navy-900 cursor-pointer"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Block / Tehsil *
                      </label>
                      <input
                        type="text"
                        value={block}
                        onFocus={() => setFocusedField('block')}
                        onChange={(e) => setBlock(e.target.value)}
                        placeholder="e.g. Benipur Block"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
                      />
                      {focusedField === 'block' && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {['Benipur', 'Sadar Block', 'Baheri'].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setBlock(s);
                              }}
                              className="px-2 py-0.5 rounded-md bg-orange-100 hover:bg-orange-500 hover:text-white text-[10px] font-bold text-navy-900 cursor-pointer"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        District *
                      </label>
                      <input
                        type="text"
                        value={district}
                        onFocus={() => setFocusedField('district')}
                        onChange={(e) => setDistrict(e.target.value)}
                        placeholder="District name"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
                      />
                      {focusedField === 'district' && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {['Darbhanga', 'Patna', 'Madhubani'].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setDistrict(s);
                              }}
                              className="px-2 py-0.5 rounded-md bg-orange-100 hover:bg-orange-500 hover:text-white text-[10px] font-bold text-navy-900 cursor-pointer"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        City / Town *
                      </label>
                      <input
                        type="text"
                        value={city}
                        onFocus={() => setFocusedField('city')}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="City / Town"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
                      />
                      {focusedField === 'city' && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {['Benipur', 'Darbhanga', 'Patna'].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setCity(s);
                              }}
                              className="px-2 py-0.5 rounded-md bg-orange-100 hover:bg-orange-500 hover:text-white text-[10px] font-bold text-navy-900 cursor-pointer"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        State *
                      </label>
                      <input
                        type="text"
                        value={stateName}
                        onFocus={() => setFocusedField('state')}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="State"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
                      />
                      {focusedField === 'state' && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {['Bihar', 'Uttar Pradesh', 'Delhi'].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setStateName(s);
                              }}
                              className="px-2 py-0.5 rounded-md bg-orange-100 hover:bg-orange-500 hover:text-white text-[10px] font-bold text-navy-900 cursor-pointer"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        PIN Code *
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={pincode}
                        onFocus={() => setFocusedField('pincode')}
                        onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                        placeholder="6-digit PIN"
                        className="w-full h-10 px-3 rounded-xl border border-orange-300 bg-white text-sm font-bold tabular-nums focus:border-orange-500 focus:outline-none"
                      />
                      {focusedField === 'pincode' && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {['847201', '846004', '800001'].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setPincode(s);
                              }}
                              className="px-2 py-0.5 rounded-md bg-orange-100 hover:bg-orange-500 hover:text-white text-[10px] font-bold text-navy-900 tabular-nums cursor-pointer"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Highlighted Random 15%-20% App Order Discount Summary */}
              <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 p-3.5 space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-navy-900">
                    <Sparkles className="w-4 h-4 text-orange-500 shrink-0" />
                    <span>Instant Order Discount ({summary.avgDiscountPercent}% App OFF · 15%–20%)</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black tabular-nums">
                    Saved {formatINR(summary.appDiscountTotal + summary.extraWrongDefectedDiscount)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline text-xs text-slate-700 font-bold">
                  <span>Listing Price: {formatINR(summary.listingTotal)}</span>
                  <span className="text-sm font-black text-navy-900 tabular-nums">
                    Payable: {formatINR(summary.finalPayable)}
                  </span>
                </div>
              </div>

              {/* Return Policy + Superfast Refund Highlight (-3% on Wrong/Defected) */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Return Policy &amp; Refund Guarantee</span>
                  </p>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 text-navy-950 text-[10px] font-black shadow-2xs">
                    <Zap className="w-3 h-3 fill-current" />
                    <span>Superfast Refund</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setReturnPolicy('ALL_ISSUE_EASY')}
                    className={`p-2.5 rounded-xl border text-left text-[11px] font-bold cursor-pointer flex items-center gap-1.5 ${
                      returnPolicy === 'ALL_ISSUE_EASY'
                        ? 'bg-navy-900 text-white border-navy-900'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>7 Days Easy Return</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReturnPolicy('WRONG_DEFECTED_ONLY')}
                    className={`p-2.5 rounded-xl border text-left text-[11px] font-bold cursor-pointer flex items-center gap-1.5 ${
                      returnPolicy === 'WRONG_DEFECTED_ONLY'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-emerald-800 border-emerald-300'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>Wrong/Defected (-3% OFF)</span>
                  </button>
                </div>
                <p className="text-[10.5px] font-bold text-emerald-800 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Superfast Refund directly to your UPI or Bank Account within hours of pickup.</span>
                </p>
              </div>

              {/* Payment Method: COD or Online (UPI + Bank Account Link) */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-navy-900 uppercase tracking-wide">
                  Payment Method
                </h3>

                <label
                  className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'COD'
                      ? 'border-orange-500 bg-orange-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="mt-1 accent-orange-500"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-navy-900">
                        Cash on Delivery (COD)
                      </span>
                      <Truck className="w-4 h-4 text-orange-600" />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Pay cash or scan UPI QR at your doorstep upon delivery.
                    </p>
                  </div>
                </label>

                <div
                  className={`p-3.5 rounded-xl border transition-colors space-y-2.5 ${
                    paymentMethod === 'ONLINE_UPI_RAZORPAY'
                      ? 'border-orange-500 bg-orange-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'ONLINE_UPI_RAZORPAY'}
                      onChange={() => setPaymentMethod('ONLINE_UPI_RAZORPAY')}
                      className="mt-1 accent-orange-500"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-navy-900">
                          Online Payment (UPI ID / Bank Account Link)
                        </span>
                        <CreditCard className="w-4 h-4 text-navy-800" />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Pay securely via any UPI app OR direct Bank Account Link.
                      </p>
                    </div>
                  </label>

                  {paymentMethod === 'ONLINE_UPI_RAZORPAY' && (
                    <div className="grid grid-cols-2 gap-2 pt-1 pl-6">
                      <button
                        type="button"
                        onClick={() => setOnlineMode('UPI')}
                        className={`py-2 px-2.5 rounded-xl border text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                          onlineMode === 'UPI'
                            ? 'bg-navy-900 text-white border-navy-900'
                            : 'bg-white text-navy-900 border-slate-200'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>Pay via UPI ID</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setOnlineMode('BANK_LINK')}
                        className={`py-2 px-2.5 rounded-xl border text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                          onlineMode === 'BANK_LINK'
                            ? 'bg-navy-900 text-white border-navy-900'
                            : 'bg-white text-navy-900 border-slate-200'
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        <span>Bank Link</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Delivery Address + PIN Verification Preview right before Confirm Order */}
              <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/50 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-orange-500" />
                    <span>Verify Delivery Address &amp; PIN Code</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setUseNewAddressForm(true)}
                    className="text-[11px] font-bold text-orange-600 hover:underline cursor-pointer"
                  >
                    + Add New Address
                  </button>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong>{previewAddress.fullName || 'Name'}</strong> ({previewAddress.mobile || 'Mobile'}) —{' '}
                  {previewAddress.street || 'Village / Street'}
                  {previewAddress.landmark ? `, Near ${previewAddress.landmark}` : ''}
                  {previewAddress.block ? `, Block ${previewAddress.block}` : ''}
                  {previewAddress.district ? `, Dist. ${previewAddress.district}` : ''}
                  {previewAddress.city ? `, ${previewAddress.city}` : ''}
                  {previewAddress.state ? `, ${previewAddress.state}` : ''}
                </p>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-100 border border-amber-300 text-xs font-black text-navy-900 tabular-nums">
                  <span>PIN Code:</span>
                  <span className="text-orange-700">
                    {previewAddress.pincode || 'Not entered'}
                  </span>
                </div>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  {formError}
                </p>
              )}
            </form>
          )}

          {/* STEP: RAZORPAY / UPI OR BANK LINK — Shows Full Delivery Address & PIN Code */}
          {step === 'razorpay' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-navy-900 text-white p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-orange-200">
                  <span className="font-semibold">
                    Final Payment · {summary.avgDiscountPercent}% Random Order OFF Applied
                  </span>
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <p className="text-2xl font-extrabold tabular-nums">
                  {formatINR(summary.finalPayable)}
                </p>
                <p className="text-xs text-white/75">
                  Saved {formatINR(summary.appDiscountTotal + summary.extraWrongDefectedDiscount)} · {summary.totalItems} item(s)
                </p>
              </div>

              {/* Filled Delivery Address + PIN Verification Box on Final Payment Screen */}
              <div className="rounded-2xl border-2 border-orange-300 bg-amber-50/60 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-orange-600" />
                    <span>Check Address &amp; PIN Before Payment:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setUseNewAddressForm(true);
                      setStep('checkout');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-orange-300 text-[11px] font-bold text-orange-600 hover:bg-orange-50 cursor-pointer"
                  >
                    + Add New / Change Address
                  </button>
                </div>
                <p className="text-xs text-slate-800 font-medium leading-relaxed">
                  <strong>{previewAddress.fullName}</strong> · {previewAddress.mobile}
                  <br />
                  {previewAddress.street}
                  {previewAddress.landmark ? `, Near ${previewAddress.landmark}` : ''}
                  {previewAddress.block ? `, Block ${previewAddress.block}` : ''}
                  {previewAddress.district ? `, Dist. ${previewAddress.district}` : ''}
                  <br />
                  {previewAddress.city}, {previewAddress.state}
                </p>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-navy-900 text-white text-xs font-black tracking-wide tabular-nums">
                  <span>Delivery PIN Code:</span>
                  <span className="text-amber-300">{previewAddress.pincode}</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
                {/* Switch between UPI ID & Bank Link */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOnlineMode('UPI');
                      setFormError('');
                    }}
                    className={`h-10 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                      onlineMode === 'UPI'
                        ? 'bg-navy-900 text-white border-navy-900'
                        : 'bg-slate-50 text-navy-900 border-slate-200'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Pay via UPI ID</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOnlineMode('BANK_LINK');
                      setFormError('');
                    }}
                    className={`h-10 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                      onlineMode === 'BANK_LINK'
                        ? 'bg-navy-900 text-white border-navy-900'
                        : 'bg-slate-50 text-navy-900 border-slate-200'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Pay via Bank Link</span>
                  </button>
                </div>

                {onlineMode === 'UPI' ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                      <Smartphone className="w-4 h-4 text-orange-500" />
                      <span>Enter UPI ID (PhonePe / GPay / Paytm / BHIM)</span>
                    </div>
                    <input
                      type="text"
                      value={sandboxUpi}
                      onChange={(e) => setSandboxUpi(e.target.value)}
                      placeholder="yourname@okicici"
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {['@okicici', '@ybl', '@paytm', '@oksbi'].map((suffix) => (
                        <button
                          key={suffix}
                          type="button"
                          onClick={() => {
                            const handle = sandboxUpi.split('@')[0] || 'customer';
                            setSandboxUpi(`${handle}${suffix}`);
                          }}
                          className="px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-[10px] font-bold text-navy-900 cursor-pointer"
                        >
                          {suffix}
                        </button>
                      ))}
                    </div>
                    {profile.upi && (
                      <p className="text-xs text-emerald-700 font-medium">
                        Linked Profile UPI: {maskUpiId(profile.upi.upiId)}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                      <Building2 className="w-4 h-4 text-orange-500" />
                      <span>Link Bank Account for Instant Order Payment</span>
                    </div>
                    <input
                      type="text"
                      value={bankHolderName}
                      onChange={(e) => setBankHolderName(e.target.value)}
                      placeholder="Account Holder Full Name"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="Bank Name (e.g. State Bank of India)"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1">
                      {['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Punjab National Bank'].map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBankName(b)}
                          className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-[10px] font-bold text-navy-900 cursor-pointer"
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={bankAccountNumber}
                        onChange={(e) => setBankAccountNumber(e.target.value.replace(/\D/g, ''))}
                        placeholder="Account Number"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:border-orange-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={bankIfsc}
                        onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                        placeholder="IFSC (e.g. SBIN0001234)"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono uppercase focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    {profile.bankAccount && (
                      <p className="text-xs text-emerald-700 font-medium">
                        Saved Bank: {profile.bankAccount.bankName} ({maskAccountNumber(profile.bankAccount.accountNumber)})
                      </p>
                    )}
                  </div>
                )}

                {formError && (
                  <p className="text-xs font-semibold text-rose-600">{formError}</p>
                )}

                <div className="pb-4 sm:pb-1">
                  <button
                    type="button"
                    disabled={processingPayment}
                    onClick={handleSimulateRazorpay}
                    className="w-full h-12 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-md"
                  >
                    {processingPayment
                      ? 'Confirming Order...'
                      : `Confirm Order & Pay ${formatINR(summary.finalPayable)}`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Raised Sticky Footer CTAs (Safely clear of bottom mobile back/exit area) */}
        {step === 'options' && activeBuyNowProduct && (
          <div className="px-4 sm:px-5 pt-3 pb-8 sm:pb-6 border-t border-orange-100 bg-white space-y-2 shadow-[0_-4px_16px_rgba(15,27,76,0.06)]">
            <button
              type="button"
              onClick={handleConfirmOptions}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-orange-500 via-rose-500 to-navy-900 hover:brightness-110 text-white font-extrabold text-sm shadow-lg transition-all cursor-pointer"
            >
              Continue to Delivery Address · {formatINR(summary.finalPayable)}
            </button>
          </div>
        )}

        {step === 'cart' && summary.lineItems.length > 0 && (
          <div className="px-5 pt-3 pb-8 sm:pb-6 border-t border-slate-200 bg-white space-y-2.5 shadow-[0_-4px_16px_rgba(15,27,76,0.06)]">
            <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Total Saved ({summary.avgDiscountPercent}% Order OFF ·{' '}
                {formatINR(
                  summary.appDiscountTotal + summary.extraWrongDefectedDiscount
                )}
                )
              </span>
              <span className="tabular-nums font-bold text-navy-900 text-sm">
                {formatINR(summary.finalPayable)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveProductId(null);
                setStep('checkout');
              }}
              className="w-full h-12 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}

        {step === 'checkout' && (
          <div className="px-5 pt-3 pb-8 sm:pb-6 border-t border-orange-100 bg-white shadow-[0_-4px_16px_rgba(15,27,76,0.06)]">
            <button
              type="submit"
              form="checkout-form"
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-navy-900 hover:brightness-110 text-white font-extrabold text-sm shadow-lg transition-all cursor-pointer"
            >
              {paymentMethod === 'COD'
                ? `Confirm Order (COD) · ${formatINR(summary.finalPayable)}`
                : `Continue to Confirm Order · ${formatINR(summary.finalPayable)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
