import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Minus,
  Navigation,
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
import { detectCurrentLocation } from '../utils/locationSync';
import {
  calculateCartSummary,
  formatINR,
  generateRandomOrderDiscountPercent,
  getProductVariantRequirements,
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

type CheckoutStep = 'cart' | 'options' | 'address' | 'payment' | 'razorpay';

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
  isUserLoggedIn?: boolean;
  onRequireLogin?: () => void;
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
  isUserLoggedIn = true,
  onRequireLogin,
}) => {
  const [step, setStep] = useState<CheckoutStep>('cart');
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);
  const productsRef = useRef<Product[]>(products);
  productsRef.current = products;

  // Step 1: Return Policy & Variants State
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [returnPolicy, setReturnPolicy] =
    useState<ReturnPolicyType>('ALL_ISSUE_EASY');

  // Step 2: Saved Address vs New Address Form
  const hasExistingAddresses = profile.addresses.length > 0;
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    profile.addresses.find((a) => a.isDefault)?.id ||
      profile.addresses[0]?.id ||
      ''
  );
  const [useNewAddressForm, setUseNewAddressForm] = useState<boolean>(
    !hasExistingAddresses
  );

  const [fullName, setFullName] = useState(profile.fullName || '');
  const [mobile, setMobile] = useState(profile.mobile || '');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [block, setBlock] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  // Step 3: Payment State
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
  const [syncingAddressLoc, setSyncingAddressLoc] = useState(false);
  const [locSyncFeedback, setLocSyncFeedback] = useState('');

  // Scroll drawer body to top whenever wizard step changes
  useEffect(() => {
    bodyScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [step]);

  const buyNowNonce = buyNowRequest?.nonce ?? null;

  // Buy Now begins at Guided Step 1 ('options') ONLY when drawer opens or new Buy Now triggers (never reset during background sync!)
  useEffect(() => {
    if (!isOpen) return;
    setOrderRandomDiscountPercent(generateRandomOrderDiscountPercent());
    if (buyNowRequest) {
      const prod = productsRef.current.find((p) => p.id === buyNowRequest.productId);
      const req = prod
        ? getProductVariantRequirements(
            prod.category,
            prod.title,
            prod.sizes || [],
            prod.colors || []
          )
        : null;
      setActiveProductId(buyNowRequest.productId);
      setSelectedColor(
        req?.needsColor
          ? buyNowRequest.selectedColor || req.colors[0] || ''
          : ''
      );
      setSelectedSize(
        req?.needsSize
          ? buyNowRequest.selectedSize || req.sizes[0] || ''
          : ''
      );
      setReturnPolicy('ALL_ISSUE_EASY');
      setStep('options');
      setFormError('');
    } else {
      setActiveProductId(null);
      setStep('cart');
      setFormError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, buyNowNonce]);

  // Keep address mode synchronized with profile.addresses when profile addresses change
  useEffect(() => {
    if (profile.addresses.length > 0) {
      if (
        !selectedAddressId ||
        !profile.addresses.some((a) => a.id === selectedAddressId)
      ) {
        const def =
          profile.addresses.find((a) => a.isDefault) || profile.addresses[0];
        setSelectedAddressId(def.id);
      }
      setUseNewAddressForm(false);
    } else {
      setSelectedAddressId('');
      setUseNewAddressForm(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.addresses]);

  useEffect(() => {
    if (!fullName && profile.fullName) setFullName(profile.fullName);
    if (!mobile && profile.mobile) setMobile(profile.mobile);
    if (!bankHolderName && profile.fullName) setBankHolderName(profile.fullName);
  }, [profile.fullName, profile.mobile, fullName, mobile, bankHolderName]);

  const handleBackStep = useCallback(() => {
    setFormError('');
    if (step === 'razorpay') {
      setStep('payment');
    } else if (step === 'payment') {
      setStep('address');
    } else if (step === 'address') {
      if (buyNowRequest || activeProductId) {
        setStep('options');
      } else {
        setStep('cart');
      }
    } else {
      onClose();
    }
  }, [step, buyNowRequest, activeProductId, onClose]);

  // 1-step hardware Back button listener while drawer is open
  useEffect(() => {
    if (!isOpen) return;
    const onCartBackStep = () => {
      handleBackStep();
    };
    window.addEventListener('homeshop:cart-back-step', onCartBackStep);
    return () =>
      window.removeEventListener('homeshop:cart-back-step', onCartBackStep);
  }, [isOpen, handleBackStep]);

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

  const variantRequirements = activeBuyNowProduct
    ? getProductVariantRequirements(
        activeBuyNowProduct.category,
        activeBuyNowProduct.title,
        activeBuyNowProduct.sizes || [],
        activeBuyNowProduct.colors || []
      )
    : {
        needsSize: false,
        sizeLabel: '',
        sizes: [],
        needsColor: false,
        colorLabel: '',
        colors: [],
      };

  const availableColors = variantRequirements.colors;
  const availableSizes = variantRequirements.sizes;

  const applyCityHint = (hint: (typeof CITY_HINTS)[number]) => {
    setCity(hint.city);
    setDistrict(hint.district);
    setStateName(hint.state);
    setPincode(hint.pincode);
    setFormError('');
    setLocSyncFeedback('');
  };

  const handleAutoSyncAddressLocation = async () => {
    setSyncingAddressLoc(true);
    setFormError('');
    setLocSyncFeedback('');
    const detected = await detectCurrentLocation();
    if (detected && (detected.city || detected.state || detected.location)) {
      if (detected.city) setCity(detected.city);
      if (detected.district || detected.city) {
        setDistrict(detected.district || detected.city);
      }
      if (detected.state) setStateName(detected.state);
      if (detected.pincode) setPincode(detected.pincode);
      if (detected.streetHint && !street.trim()) {
        setStreet(detected.streetHint);
      }
      setLocSyncFeedback(
        `Synced: ${detected.location}${detected.pincode ? ` - ${detected.pincode}` : ''}`
      );
    } else {
      setFormError('Location permission allow karein ya neeche City/PIN fill karein.');
    }
    setSyncingAddressLoc(false);
  };

  // Step 1 -> Step 2 (Delivery Address)
  const handleNextFromOptions = () => {
    if (activeProductId) {
      onUpdateCartItem(activeProductId, {
        selectedColor: variantRequirements.needsColor
          ? selectedColor || availableColors[0]
          : undefined,
        selectedSize: variantRequirements.needsSize
          ? selectedSize || availableSizes[0]
          : undefined,
        returnPolicy,
      });
    }
    if (!isUserLoggedIn && onRequireLogin) {
      onRequireLogin();
      return;
    }
    setFormError('');
    window.dispatchEvent(new CustomEvent('homeshop:push-back-guard'));
    setStep('address');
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
    if (!street.trim() || street.trim().length < 3) {
      setFormError('Please enter House No., Village, Colony or Street.');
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
      landmark: landmark.trim() || 'Main Road',
      block: block.trim() || city.trim(),
      district: district.trim() || city.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pincode: pincode.trim(),
      isDefault: profile.addresses.length === 0,
    };
    return { address: built, isNew: true };
  };

  // Step 2 -> Step 3 (Confirm Order & Payment)
  const proceedFromAddress = () => {
    if (!isUserLoggedIn && onRequireLogin) {
      onRequireLogin();
      return;
    }
    const { address } = getSelectedOrNewAddress();
    if (!address) return;
    setFormError('');
    window.dispatchEvent(new CustomEvent('homeshop:push-back-guard'));
    setStep('payment');
  };

  const handleNextFromAddress = (e: React.FormEvent) => {
    e.preventDefault();
    proceedFromAddress();
  };

  const finalizeOrder = (method: PaymentMethod, paymentRef?: string) => {
    const { address, isNew } = getSelectedOrNewAddress();
    if (!address) {
      setStep('address');
      return;
    }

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
        const itemReq = getProductVariantRequirements(
          line.product.category,
          line.product.title,
          line.product.sizes || [],
          line.product.colors || []
        );
        return {
          productId: line.product.id,
          title: stripExternalStoreNames(line.product.title),
          category: line.product.category,
          image_url: line.product.image_url,
          quantity: line.quantity,
          selectedSize: itemReq.needsSize
            ? cartEntry?.selectedSize ||
              (line.product.id === activeProductId ? selectedSize : itemReq.sizes[0])
            : undefined,
          selectedColor: itemReq.needsColor
            ? cartEntry?.selectedColor ||
              (line.product.id === activeProductId ? selectedColor : itemReq.colors[0])
            : undefined,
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

  // Step 3 -> Direct Confirm & Place Order (COD OR Inline UPI / Bank Link)
  const handleConfirmPlaceOrder = () => {
    const { address } = getSelectedOrNewAddress();
    if (!address) {
      setStep('address');
      return;
    }

    if (paymentMethod === 'COD') {
      setFormError('');
      finalizeOrder('COD', 'COD-VERIFY');
      return;
    }

    if (onlineMode === 'UPI') {
      if (!sandboxUpi.trim() || !sandboxUpi.includes('@')) {
        setFormError('Enter a valid UPI ID (e.g. name@okicici).');
        return;
      }
      setFormError('');
      setProcessingPayment(true);
      window.setTimeout(() => {
        setProcessingPayment(false);
        const ref = `RZP-UPI-${Math.floor(100000 + Math.random() * 900000)}`;
        finalizeOrder('ONLINE_UPI_RAZORPAY', ref);
      }, 400);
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
      }, 450);
    }
  };

  const wizardStepNumber =
    step === 'options' ? 1 : step === 'address' ? 2 : step === 'payment' || step === 'razorpay' ? 3 : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart and 3-Step Buy Now Checkout"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex justify-end overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white h-dvh max-h-[100dvh] overflow-hidden flex flex-col shadow-2xl border-l border-orange-200"
      >
        {/* Drawer Header (Always Pinned with Back + Quick Next) */}
        <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-orange-100 bg-gradient-to-r from-orange-50/70 via-white to-indigo-50/70 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {step !== 'cart' && (
                <button
                  type="button"
                  aria-label="Back to previous step"
                  onClick={handleBackStep}
                  className="w-8 h-8 rounded-xl bg-white border border-orange-200 hover:bg-orange-100 flex items-center justify-center text-navy-900 shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <div className="min-w-0">
                <h2 className="text-xs sm:text-base font-extrabold text-navy-900 truncate">
                  {step === 'cart' && `Shopping Cart (${summary.totalItems})`}
                  {step === 'options' && 'Step 1 of 3 · Variant & Return Policy'}
                  {step === 'address' && 'Step 2 of 3 · Delivery Address'}
                  {step === 'payment' && 'Step 3 of 3 · Confirm Order & Pay'}
                  {step === 'razorpay' && 'Step 3 of 3 · Confirm Order & Pay'}
                </h2>
                <p className="text-[10px] sm:text-[11px] text-slate-500 truncate">
                  {step === 'cart' &&
                    `Random ${summary.avgDiscountPercent}% Order Discount active (25%–40% OFF)`}
                  {step === 'options' &&
                    'Colour, smart size & policy select karke Next dabayein'}
                  {step === 'address' &&
                    (hasExistingAddresses
                      ? 'Address chunein ya fill karke Next dabayein'
                      : 'Delivery address & PIN details bhar kar Next dabayein')}
                  {(step === 'payment' || step === 'razorpay') &&
                    'COD ya UPI/Bank chunein aur Confirm & Place Order dabayein'}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close drawer"
              onClick={onClose}
              className="w-8 h-8 rounded-xl hover:bg-orange-100 flex items-center justify-center text-slate-500 shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 3-Step Visual Wizard Indicator (All 3 icons directly navigate to their step page) */}
          {wizardStepNumber > 0 && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-black">
                {[
                  { num: 1, label: '1. Variant & Policy' },
                  { num: 2, label: '2. Address' },
                  { num: 3, label: '3. Confirm Order' },
                ].map((item) => {
                  const done = wizardStepNumber > item.num;
                  const current = wizardStepNumber === item.num;
                  return (
                    <button
                      key={item.num}
                      type="button"
                      onClick={() => {
                        if (step === 'options' && activeProductId) {
                          onUpdateCartItem(activeProductId, {
                            selectedColor: variantRequirements.needsColor
                              ? selectedColor || availableColors[0]
                              : undefined,
                            selectedSize: variantRequirements.needsSize
                              ? selectedSize || availableSizes[0]
                              : undefined,
                            returnPolicy,
                          });
                        }
                        setFormError('');
                        if (item.num === 1) {
                          setStep('options');
                        } else if (item.num === 2) {
                          window.dispatchEvent(new CustomEvent('homeshop:push-back-guard'));
                          setStep('address');
                        } else if (item.num === 3) {
                          window.dispatchEvent(new CustomEvent('homeshop:push-back-guard'));
                          setStep('payment');
                        }
                      }}
                      className={`px-2 py-1.5 rounded-lg border text-center truncate transition-colors cursor-pointer ${
                        current
                          ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white border-orange-500 shadow-2xs'
                          : done
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-orange-400'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Raised Top-Position Next / Confirm CTA Bar (High up on mobile for effortless tapping) */}
              {step === 'options' && (
                <button
                  type="button"
                  onClick={handleNextFromOptions}
                  className="w-full h-10 rounded-xl bg-gradient-to-r from-orange-500 via-rose-500 to-navy-900 hover:brightness-110 text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] transition-transform"
                >
                  <span>Next: Delivery Address · {formatINR(summary.finalPayable)}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              )}

              {step === 'address' && (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={handleBackStep}
                      className="col-span-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={proceedFromAddress}
                      className="col-span-2 h-10 rounded-xl bg-gradient-to-r from-orange-500 via-rose-500 to-navy-900 hover:brightness-110 text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99] transition-transform"
                    >
                      <span>Next: Confirm Order</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                  {formError && (
                    <p className="text-[11px] font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1">
                      {formError}
                    </p>
                  )}
                </div>
              )}

              {(step === 'payment' || step === 'razorpay') && (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={handleBackStep}
                      className="col-span-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      disabled={processingPayment}
                      onClick={handleConfirmPlaceOrder}
                      className="col-span-2 h-10 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-navy-900 hover:brightness-110 text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 active:scale-[0.99] transition-transform"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        {processingPayment
                          ? 'Confirming Order...'
                          : `Confirm & Place Order · ${formatINR(summary.finalPayable)}`}
                      </span>
                    </button>
                  </div>
                  {formError && (
                    <p className="text-[11px] font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1">
                      {formError}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Drawer Body (One Focused Page per Step — Independent Scroll Area) */}
        <div
          ref={bodyScrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-3.5"
        >
          {/* STEP 1 OF 3: PRODUCT OPTIONS (Colour, Category-Smart Size & Return Policy) */}
          {step === 'options' && (
            <div className="space-y-4">
              {activeBuyNowProduct && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-orange-50 via-white to-sky-50 border border-orange-200 flex items-center gap-3">
                  <div className="w-18 h-18 rounded-xl overflow-hidden border border-orange-200 bg-white shrink-0">
                    <ProductIllustration
                      imageUrl={activeBuyNowProduct.image_url}
                      title={stripExternalStoreNames(activeBuyNowProduct.title)}
                      className="!p-1"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold text-orange-600 uppercase">
                      {activeBuyNowProduct.category}
                    </span>
                    <h3 className="text-sm font-bold text-navy-900 line-clamp-2 leading-snug">
                      {stripExternalStoreNames(activeBuyNowProduct.title)}
                    </h3>
                    <p className="text-xs font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                      Payable: {formatINR(summary.finalPayable)}
                      {summary.extraWrongDefectedDiscount > 0 && (
                        <span className="ml-1.5 text-[10px] text-rose-600">
                          (Extra 3% OFF!)
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              )}

              {/* 1. Select Colour (ONLY if product actually has colour options) */}
              {variantRequirements.needsColor && availableColors.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-orange-500" />
                    <span>{variantRequirements.colorLabel || 'Select Colour'}:</span>
                    <span className="text-orange-600">{selectedColor}</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {availableColors.map((col) => {
                      const active = selectedColor === col;
                      return (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setSelectedColor(col)}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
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
              )}

              {/* 2. Select Smart Size (ONLY if product requires size/storage/pack) */}
              {variantRequirements.needsSize && availableSizes.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                    <Ruler className="w-4 h-4 text-indigo-600" />
                    <span>{variantRequirements.sizeLabel || 'Select Size'}:</span>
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
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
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
              )}

              {/* 3. Select Return Policy */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Select Return Policy:</span>
                </label>

                <button
                  type="button"
                  onClick={() => setReturnPolicy('ALL_ISSUE_EASY')}
                  className={`w-full text-left p-3 rounded-2xl border-2 cursor-pointer flex items-start gap-3 ${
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
                        7 Days Easy Return (All Issues)
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700">
                        Superfast Refund
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Size, colour, fit ya kisi bhi issue par aasaan 7-day return &amp; instant refund.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setReturnPolicy('WRONG_DEFECTED_ONLY')}
                  className={`w-full text-left p-3 rounded-2xl border-2 cursor-pointer flex items-start gap-3 ${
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
                        Only Wrong / Defected Item Return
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
            </div>
          )}

          {/* CART STEP */}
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
                    Add products from the storefront to unlock 25%–40% Extra Discount by This App.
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
                              title={stripExternalStoreNames(line.product.title)}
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
                                  {stripExternalStoreNames(line.product.title)}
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
                                    const req = getProductVariantRequirements(
                                      line.product.category,
                                      line.product.title,
                                      line.product.sizes || [],
                                      line.product.colors || []
                                    );
                                    setActiveProductId(line.product.id);
                                    setSelectedColor(
                                      req.needsColor
                                        ? entry?.selectedColor || req.colors[0] || ''
                                        : ''
                                    );
                                    setSelectedSize(
                                      req.needsSize
                                        ? entry?.selectedSize || req.sizes[0] || ''
                                        : ''
                                    );
                                    setStep('options');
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

                  {/* Quick Return Policy Toggle */}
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
                        7 Days Easy Return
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
                </>
              )}
            </>
          )}

          {/* STEP 2 OF 3: DELIVERY ADDRESS PAGE ONLY */}
          {step === 'address' && (
            <form
              id="address-step-form"
              onSubmit={handleNextFromAddress}
              className="space-y-4"
            >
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
                            className={`w-full text-left p-3.5 rounded-2xl border-2 cursor-pointer flex items-start gap-3 ${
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

              {(profile.addresses.length === 0 || useNewAddressForm) && (
                <div className="space-y-3 bg-orange-50/35 border border-orange-200/80 rounded-2xl p-3.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-xs font-extrabold text-navy-900 uppercase tracking-wide">
                      Full Delivery Address Details
                    </h3>
                    <button
                      type="button"
                      disabled={syncingAddressLoc}
                      onClick={() => void handleAutoSyncAddressLocation()}
                      className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white text-[10.5px] font-extrabold flex items-center gap-1 shadow-2xs cursor-pointer disabled:opacity-60"
                    >
                      {syncingAddressLoc ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Navigation className="w-3 h-3" />
                      )}
                      <span>
                        {syncingAddressLoc ? 'Syncing...' : 'Auto-Sync Current Location'}
                      </span>
                    </button>
                  </div>

                  {locSyncFeedback && (
                    <p className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{locSyncFeedback}</span>
                    </p>
                  )}

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {CITY_HINTS.map((hint) => (
                      <button
                        key={hint.city}
                        type="button"
                        onClick={() => applyCityHint(hint)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-orange-200 hover:bg-orange-100 text-[11px] font-semibold text-navy-900 whitespace-nowrap shrink-0 cursor-pointer"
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
                        placeholder="e.g. Near Durga Mandir"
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
                        placeholder="District"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
                      />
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
                        placeholder="City"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
                      />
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
                    </div>
                  </div>
                </div>
              )}

              {formError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  {formError}
                </p>
              )}
            </form>
          )}

          {/* STEP 3 OF 3: ORDER SUMMARY, PAYMENT METHOD & CONFIRM PLACE ORDER */}
          {step === 'payment' && (
            <div className="space-y-4">
              {/* Highlighted Random 15%-20% App Order Discount Summary */}
              <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 p-3.5 space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-navy-900">
                    <Sparkles className="w-4 h-4 text-orange-500 shrink-0" />
                    <span>Order Discount ({summary.avgDiscountPercent}% Random OFF · 25%–40%)</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black tabular-nums">
                    Saved {formatINR(summary.appDiscountTotal + summary.extraWrongDefectedDiscount)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline text-xs text-slate-700 font-bold">
                  <span>Listing Price: {formatINR(summary.listingTotal)} · {summary.totalItems} item(s)</span>
                  <span className="text-base font-black text-navy-900 tabular-nums">
                    Payable: {formatINR(summary.finalPayable)}
                  </span>
                </div>
              </div>

              {/* Confirmed Delivery Address Snippet */}
              <div
                className={`rounded-2xl border p-3 space-y-1 ${
                  previewAddress.pincode && previewAddress.street
                    ? 'border-indigo-200 bg-indigo-50/50'
                    : 'border-amber-300 bg-amber-50/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-orange-500" />
                    <span>
                      {previewAddress.pincode
                        ? `Delivering To (PIN: ${previewAddress.pincode})`
                        : 'Delivery Address Required'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFormError('');
                      setStep('address');
                    }}
                    className="text-[11px] font-bold text-orange-600 hover:underline cursor-pointer"
                  >
                    {previewAddress.pincode && previewAddress.street ? 'Change' : 'Fill Address →'}
                  </button>
                </div>
                {previewAddress.pincode && previewAddress.street ? (
                  <p className="text-xs text-slate-700 leading-relaxed">
                    <strong>{previewAddress.fullName}</strong> ({previewAddress.mobile}) —{' '}
                    {previewAddress.street}
                    {previewAddress.landmark ? `, Near ${previewAddress.landmark}` : ''},{' '}
                    {previewAddress.city}, {previewAddress.state} - {previewAddress.pincode}
                  </p>
                ) : (
                  <p className="text-xs text-amber-800 font-semibold">
                    Order confirm karne ke liye Step 2 (Address) me delivery address aur PIN bharein.
                  </p>
                )}
              </div>

              {/* Active Return Policy & Superfast Refund Pill */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>
                    {returnPolicy === 'WRONG_DEFECTED_ONLY'
                      ? 'Wrong/Defected Only (-3% Extra Applied)'
                      : '7 Days Easy Return'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 text-navy-950 text-[10px] font-black">
                  <Zap className="w-3 h-3 fill-current" />
                  <span>Superfast Refund</span>
                </span>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-navy-900 uppercase tracking-wide">
                  Select Payment Method
                </h3>

                <label
                  className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'COD'
                      ? 'border-orange-500 bg-orange-50/60'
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
                      ? 'border-orange-500 bg-orange-50/60'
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
                    <div className="pt-2 space-y-3 border-t border-orange-200/70">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setOnlineMode('UPI');
                            setFormError('');
                          }}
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
                          onClick={() => {
                            setOnlineMode('BANK_LINK');
                            setFormError('');
                          }}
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

                      {onlineMode === 'UPI' ? (
                        <div className="space-y-2 bg-white rounded-xl p-2.5 border border-orange-200">
                          <label className="block text-[11px] font-bold text-navy-900">
                            Enter UPI ID (PhonePe / GPay / Paytm / BHIM)
                          </label>
                          <input
                            type="text"
                            value={sandboxUpi}
                            onChange={(e) => setSandboxUpi(e.target.value)}
                            placeholder="yourname@okicici"
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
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
                            <p className="text-[11px] text-emerald-700 font-medium">
                              Linked Profile UPI: {maskUpiId(profile.upi.upiId)}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2 bg-white rounded-xl p-2.5 border border-orange-200">
                          <label className="block text-[11px] font-bold text-navy-900">
                            Link Bank Account for Instant Order Payment
                          </label>
                          <input
                            type="text"
                            value={bankHolderName}
                            onChange={(e) => setBankHolderName(e.target.value)}
                            placeholder="Account Holder Full Name"
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs focus:border-orange-500 focus:outline-none"
                          />
                          <input
                            type="text"
                            value={bankName}
                            onChange={(e) => setBankName(e.target.value)}
                            placeholder="Bank Name (e.g. State Bank of India)"
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs focus:border-orange-500 focus:outline-none"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={bankAccountNumber}
                              onChange={(e) =>
                                setBankAccountNumber(e.target.value.replace(/\D/g, ''))
                              }
                              placeholder="Account Number"
                              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs tabular-nums focus:border-orange-500 focus:outline-none"
                            />
                            <input
                              type="text"
                              value={bankIfsc}
                              onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                              placeholder="IFSC (SBIN0001234)"
                              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-mono uppercase focus:border-orange-500 focus:outline-none"
                            />
                          </div>
                          {profile.bankAccount && (
                            <p className="text-[11px] text-emerald-700 font-medium">
                              Saved Bank: {profile.bankAccount.bankName} (
                              {maskAccountNumber(profile.bankAccount.accountNumber)})
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  {formError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Sticky Raised Footer CTAs with Back + Next + Confirm Buttons (Elevated well above mobile bottom bar) */}
        {step === 'cart' && summary.lineItems.length > 0 && (
          <div className="px-4 sm:px-5 pt-2.5 pb-10 sm:pb-5 border-t border-slate-200 bg-white space-y-2 shadow-[0_-4px_16px_rgba(15,27,76,0.06)] shrink-0">
            <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Saved ({summary.avgDiscountPercent}% Order OFF ·{' '}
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
                if (!isUserLoggedIn && onRequireLogin) {
                  onRequireLogin();
                  return;
                }
                setActiveProductId(null);
                window.dispatchEvent(new CustomEvent('homeshop:push-back-guard'));
                setStep('address');
              }}
              className="w-full h-11 sm:h-12 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {isUserLoggedIn
                  ? 'Next: Select Delivery Address'
                  : 'Login & Continue to Order'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
