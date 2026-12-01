import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  CartItem,
  DeliveryAddress,
  Order,
  PaymentMethod,
  Product,
  UserProfile,
} from '../types';
import { calculateCartSummary, formatINR, maskUpiId } from '../utils/pricing';
import { ProductIllustration } from './ProductIllustration';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  markupPercent: number;
  profile: UserProfile;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onPlaceOrder: (order: Order) => void;
  onViewOrders: () => void;
}

const CITY_HINTS = [
  { city: 'Bengaluru', state: 'Karnataka', pincode: '560038' },
  { city: 'Mumbai', state: 'Maharashtra', pincode: '400001' },
  { city: 'New Delhi', state: 'Delhi', pincode: '110001' },
  { city: 'Noida', state: 'Uttar Pradesh', pincode: '201301' },
  { city: 'Hyderabad', state: 'Telangana', pincode: '500001' },
  { city: 'Pune', state: 'Maharashtra', pincode: '411001' },
  { city: 'Jaipur', state: 'Rajasthan', pincode: '302001' },
  { city: 'Kolkata', state: 'West Bengal', pincode: '700001' },
];

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  products,
  markupPercent,
  profile,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onViewOrders,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'razorpay' | 'success'>('cart');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const defaultAddr =
    profile.addresses.find((a) => a.isDefault) || profile.addresses[0];

  const [fullName, setFullName] = useState(defaultAddr?.fullName || profile.fullName || '');
  const [mobile, setMobile] = useState(defaultAddr?.mobile || profile.mobile || '');
  const [street, setStreet] = useState(defaultAddr?.street || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [stateName, setStateName] = useState(defaultAddr?.state || '');
  const [pincode, setPincode] = useState(defaultAddr?.pincode || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [sandboxUpi, setSandboxUpi] = useState(
    profile.upi?.upiId || 'customer@okicici'
  );
  const [formError, setFormError] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    if (isOpen && step === 'success' && cart.length > 0) {
      setStep('cart');
    }
  }, [isOpen, cart.length, step]);

  if (!isOpen) return null;

  const summary = calculateCartSummary(cart, products, markupPercent);

  const applySavedAddress = (addr: DeliveryAddress) => {
    setFullName(addr.fullName);
    setMobile(addr.mobile);
    setStreet(addr.street);
    setCity(addr.city);
    setStateName(addr.state);
    setPincode(addr.pincode);
    setFormError('');
  };

  const applyCityHint = (hint: (typeof CITY_HINTS)[number]) => {
    setCity(hint.city);
    setStateName(hint.state);
    setPincode(hint.pincode);
    setFormError('');
  };

  const validateAddress = (): boolean => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      setFormError('Please enter recipient full name.');
      return false;
    }
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setFormError('Please enter a valid 10-digit Indian mobile number.');
      return false;
    }
    if (!street.trim() || street.trim().length < 5) {
      setFormError('Please enter house/flat number and street address.');
      return false;
    }
    if (!city.trim() || !stateName.trim()) {
      setFormError('Please enter both City and State.');
      return false;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setFormError('Please enter a valid 6-digit Pincode.');
      return false;
    }
    setFormError('');
    return true;
  };

  const finalizeOrder = (method: PaymentMethod, paymentRef?: string) => {
    const orderId = `HS-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: Order = {
      id: orderId,
      created_at: new Date().toISOString(),
      customer_name: fullName.trim(),
      customer_mobile: mobile.trim(),
      customer_email: profile.email || 'customer@homeshop.in',
      delivery_address: {
        id: `addr-${Date.now()}`,
        label: 'Delivery',
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        street: street.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
      },
      items: summary.lineItems.map((line) => ({
        productId: line.product.id,
        title: line.product.title,
        category: line.product.category,
        image_url: line.product.image_url,
        quantity: line.quantity,
        listing_price: line.pricing.listingPrice,
        app_discount_percent: line.pricing.appDiscountPercent,
        final_unit_price: line.pricing.finalPrice,
        supplier_base_price: line.product.supplier_base_price,
        product_link: line.product.product_link,
      })),
      listing_total: summary.listingTotal,
      app_discount_amount: summary.appDiscountTotal,
      app_discount_percent_avg: summary.avgDiscountPercent,
      final_paid_amount: summary.finalPayable,
      supplier_base_cost_total: summary.supplierCostTotal,
      net_profit: summary.estimatedNetProfit,
      payment_method: method,
      payment_reference: paymentRef,
      status: 'Order Placed',
      is_new_for_admin: true,
    };

    onPlaceOrder(newOrder);
    setConfirmedOrder(newOrder);
    setStep('success');
  };

  const handleProceedOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAddress()) return;

    if (paymentMethod === 'COD') {
      finalizeOrder('COD', 'COD-VERIFY');
    } else {
      setStep('razorpay');
    }
  };

  const handleSimulateRazorpay = () => {
    if (!sandboxUpi.includes('@')) {
      setFormError('Enter a valid UPI ID for sandbox demo (e.g. name@okicici).');
      return;
    }
    setFormError('');
    setProcessingPayment(true);
    window.setTimeout(() => {
      setProcessingPayment(false);
      const ref = `RZP-UPI-${Math.floor(100000 + Math.random() * 900000)}`;
      finalizeOrder('ONLINE_UPI_RAZORPAY', ref);
    }, 900);
  };

  const resetAndClose = () => {
    setStep('cart');
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart and Checkout"
      onClick={resetAndClose}
      className="fixed inset-0 z-50 bg-navy-950/55 backdrop-blur-xs flex justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl border-l border-slate-200"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2.5">
            {(step === 'checkout' || step === 'razorpay') && (
              <button
                type="button"
                aria-label="Back"
                onClick={() =>
                  setStep(step === 'razorpay' ? 'checkout' : 'cart')
                }
                className="w-9 h-9 rounded-xl hover:bg-slate-100 flex items-center justify-center text-navy-900 cursor-pointer"
              >
                <ArrowLeft className="w-4.5 h-4.5" />
              </button>
            )}
            <div>
              <h2 className="text-base font-bold text-navy-900">
                {step === 'cart' && `Shopping Cart (${summary.totalItems})`}
                {step === 'checkout' && 'Delivery & Payment'}
                {step === 'razorpay' && 'Razorpay / UPI Sandbox'}
                {step === 'success' && 'Order Confirmed'}
              </h2>
              <p className="text-xs text-slate-500">
                {step === 'cart' && 'Extra 4%–8% app-exclusive savings applied'}
                {step === 'checkout' && 'Free delivery across India'}
                {step === 'razorpay' && 'Instant demo checkout verification'}
                {step === 'success' && 'Ready for supplier dispatch'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close cart"
            onClick={resetAndClose}
            className="w-9 h-9 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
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
                    Add products from the storefront to unlock 4%–8% instant app discounts.
                  </p>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="px-5 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-orange-500 transition-colors cursor-pointer"
                  >
                    Browse Products
                  </button>
                </div>
              ) : (
                <>
                  <ul className="space-y-3">
                    {summary.lineItems.map((line) => (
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

                          <div className="flex items-center justify-between gap-2 mt-2">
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
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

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
                        App Exclusive Discount ({summary.avgDiscountPercent}% OFF · 4%–8% Tier)
                      </span>
                      <span className="font-semibold tabular-nums">
                        -{formatINR(summary.appDiscountTotal)}
                      </span>
                    </div>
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

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handleProceedOrder} className="space-y-5">
              {/* Saved Address Quick Fill */}
              {profile.addresses.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-orange-500" />
                    <span>Saved Delivery Addresses</span>
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {profile.addresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => applySavedAddress(addr)}
                        className="text-left p-3 rounded-xl border border-slate-200 hover:border-orange-400 bg-slate-50/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-navy-900">
                            {addr.label} · {addr.fullName}
                          </span>
                          <span className="text-[11px] font-semibold text-orange-600">
                            Tap to fill
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {addr.street}, {addr.city} - {addr.pincode}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Delivery Form */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-navy-900 uppercase tracking-wide">
                    Delivery Address
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Auto-fill city hints below
                  </span>
                </div>

                {/* Quick City Auto-Fill Suggestions */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {CITY_HINTS.map((hint) => (
                    <button
                      key={hint.city}
                      type="button"
                      onClick={() => applyCityHint(hint)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-orange-50 text-[11px] font-medium text-slate-700 hover:text-orange-700 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {hint.city} ({hint.pincode})
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Priya Verma"
                      list="homeshop-name-hints"
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                    />
                    <datalist id="homeshop-name-hints">
                      {profile.fullName && <option value={profile.fullName} />}
                    </datalist>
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
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    House No., Building & Street
                  </label>
                  <input
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Flat 402, Emerald Residency, MG Road"
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      list="homeshop-city-hints"
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                    />
                    <datalist id="homeshop-city-hints">
                      {CITY_HINTS.map((c) => (
                        <option key={c.city} value={c.city} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      State
                    </label>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="State"
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Pincode
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit"
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Method */}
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

                <label
                  className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'ONLINE_UPI_RAZORPAY'
                      ? 'border-orange-500 bg-orange-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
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
                        Online Payment (Razorpay / UPI Sandbox)
                      </span>
                      <CreditCard className="w-4 h-4 text-navy-800" />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Pay securely via UPI, Cards, or Netbanking in Sandbox Demo Mode.
                    </p>
                  </div>
                </label>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  {formError}
                </p>
              )}
            </form>
          )}

          {step === 'razorpay' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-navy-900 text-white p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-orange-200">
                  <span className="font-semibold">Razorpay Sandbox Demo</span>
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <p className="text-2xl font-extrabold tabular-nums">
                  {formatINR(summary.finalPayable)}
                </p>
                <p className="text-xs text-white/75">
                  Paying to HomeShop Merchant · {summary.totalItems} item(s)
                </p>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                  <Smartphone className="w-4 h-4 text-orange-500" />
                  <span>Instant UPI Demo Verification</span>
                </div>
                <label className="block text-xs font-semibold text-slate-600">
                  UPI ID
                </label>
                <input
                  type="text"
                  value={sandboxUpi}
                  onChange={(e) => setSandboxUpi(e.target.value)}
                  placeholder="yourname@okicici"
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                />
                {profile.upi && (
                  <p className="text-xs text-emerald-700 font-medium">
                    Linked Profile UPI available: {maskUpiId(profile.upi.upiId)}
                  </p>
                )}

                {formError && (
                  <p className="text-xs font-semibold text-rose-600">{formError}</p>
                )}

                <button
                  type="button"
                  disabled={processingPayment}
                  onClick={handleSimulateRazorpay}
                  className="w-full h-12 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {processingPayment
                    ? 'Verifying Sandbox Payment...'
                    : `Pay ${formatINR(summary.finalPayable)} Now`}
                </button>
              </div>
            </div>
          )}

          {step === 'success' && confirmedOrder && (
            <div className="py-6 space-y-5 text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-bold text-orange-600 uppercase tracking-wide">
                  Thank You for Ordering
                </p>
                <h3 className="text-2xl font-extrabold text-navy-900">
                  Order #{confirmedOrder.id}
                </h3>
                <p className="text-sm text-slate-500">
                  Confirmed via{' '}
                  {confirmedOrder.payment_method === 'COD'
                    ? 'Cash on Delivery'
                    : `Online UPI (${confirmedOrder.payment_reference})`}
                </p>
              </div>

              <div className="text-left rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Paid / Payable</span>
                  <span className="font-bold text-navy-900 tabular-nums">
                    {formatINR(confirmedOrder.final_paid_amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">App Discount Saved</span>
                  <span className="font-bold text-emerald-700 tabular-nums">
                    {formatINR(confirmedOrder.app_discount_amount)} ({confirmedOrder.app_discount_percent_avg}% OFF)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivering To</span>
                  <span className="font-semibold text-navy-900 text-right">
                    {confirmedOrder.delivery_address.city},{' '}
                    {confirmedOrder.delivery_address.pincode}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="h-11 rounded-xl border border-slate-200 text-navy-900 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Continue Shopping
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetAndClose();
                    onViewOrders();
                  }}
                  className="h-11 rounded-xl bg-navy-900 hover:bg-orange-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Track Order
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer CTA */}
        {step === 'cart' && summary.lineItems.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-white space-y-2.5">
            <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                You save {formatINR(summary.appDiscountTotal)} ({summary.avgDiscountPercent}% App Discount)
              </span>
              <span className="tabular-nums font-bold text-navy-900 text-sm">
                {formatINR(summary.finalPayable)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep('checkout')}
              className="w-full h-12 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}

        {step === 'checkout' && (
          <div className="p-5 border-t border-slate-200 bg-white">
            <button
              type="submit"
              form="checkout-form"
              className="w-full h-12 rounded-xl bg-navy-900 hover:bg-orange-500 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
            >
              {paymentMethod === 'COD'
                ? `Place COD Order · ${formatINR(summary.finalPayable)}`
                : `Continue to Razorpay / UPI · ${formatINR(summary.finalPayable)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
