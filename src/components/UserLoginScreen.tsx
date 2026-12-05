import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Camera,
  CheckCircle2,
  Flame,
  KeyRound,
  Loader2,
  Lock,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Upload,
  User,
  X,
} from 'lucide-react';
import { Product, UserProfile } from '../types';
import { detectCurrentLocation, DetectedLocation } from '../utils/locationSync';
import {
  formatINR,
  getCustomerProductPricing,
  stripExternalStoreNames,
} from '../utils/pricing';
import { ProductIllustration } from './ProductIllustration';
import { ThanksCardStackIcon } from './ThanksCardVisual';
import { TrustHighlightsBar } from './TrustHighlightsBar';

interface UserLoginScreenProps {
  initialProfile: UserProfile;
  onLoginComplete: (updatedProfile: UserProfile) => void;
  wasLoggedOut?: boolean;
  trendingProducts?: Product[];
  markupPercent?: number;
  onClose?: () => void;
  promptMessage?: string;
}

const MOTIVATION_QUOTES = [
  {
    line: 'Har bada sapna ek chhote kadam se shuru hota hai — Aaj hi apni kamyabi ki shuruwat karein!',
    tag: 'Daily Inspiration · Sapne Sach Karein',
  },
  {
    line: 'Mehnat aur vishwas saath ho, toh har manzil aasaan ho jaati hai. HomeShop par aapka swagat hai!',
    tag: 'Apna Business · Apna Vishwas',
  },
  {
    line: 'Smart shopping aur smart reselling se har din 25%–40% bachat aur Thanks Cards kamayein!',
    tag: 'Save & Earn Every Day',
  },
  {
    line: 'Khud par bharosa rakho — Aaj ka ek sahi faisla kal ki badi pehchan banta hai!',
    tag: 'Believe & Shine Bright',
  },
];

const QUICK_LOCATIONS = [
  'Darbhanga, Bihar',
  'Patna, Bihar',
  'Lucknow, UP',
  'New Delhi',
  'Noida, UP',
  'Jaipur, Rajasthan',
  'Mumbai, Maharashtra',
  'Kolkata, WB',
];

const NAME_SUGGESTIONS = ['Amit Kumar', 'Priya Kumari', 'Rahul Verma', 'Neha Singh'];

const QUICK_AVATARS = [
  'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f97316"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g1)"/><circle cx="60" cy="46" r="20" fill="#fff"/><path d="M24 106c4-22 22-32 36-32s32 10 36 32" fill="#fff"/></svg>`
    ),
  'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f214d"/><stop offset="100%" stop-color="#06b6d4"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g2)"/><circle cx="60" cy="46" r="20" fill="#fef08a"/><path d="M24 106c4-22 22-32 36-32s32 10 36 32" fill="#fef08a"/></svg>`
    ),
  'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#3b82f6"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g3)"/><circle cx="60" cy="46" r="20" fill="#fff"/><path d="M24 106c4-22 22-32 36-32s32 10 36 32" fill="#fff"/></svg>`
    ),
  'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g4" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#f97316"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g4)"/><circle cx="60" cy="46" r="20" fill="#fff"/><path d="M24 106c4-22 22-32 36-32s32 10 36 32" fill="#fff"/></svg>`
    ),
];

function formatDetectedLocationWithPin(detected: DetectedLocation): string {
  const base = detected.location.trim();
  const pin = (detected.pincode || '').trim();
  if (pin && !base.includes(pin)) {
    return base ? `${base} - ${pin}` : pin;
  }
  return base;
}

export const UserLoginScreen: React.FC<UserLoginScreenProps> = ({
  initialProfile,
  onLoginComplete,
  wasLoggedOut: _wasLoggedOut = false,
  trendingProducts = [],
  markupPercent = 15,
  onClose,
  promptMessage,
}) => {
  const [fullName, setFullName] = useState(initialProfile.fullName || '');
  const [mobile, setMobile] = useState(initialProfile.mobile || '');
  const [location, setLocation] = useState(initialProfile.location || '');
  const [detectedGeo, setDetectedGeo] = useState<DetectedLocation | null>(null);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locHint, setLocHint] = useState('');
  const [showTrendingBar, setShowTrendingBar] = useState(true);
  const [focusedField, setFocusedField] = useState<
    'name' | 'mobile' | 'otp' | 'location' | null
  >(null);
  const [previewNotice, setPreviewNotice] = useState('');
  const nameInputRef = React.useRef<HTMLInputElement | null>(null);
  const mobileInputRef = React.useRef<HTMLInputElement | null>(null);
  const otpInputRef = React.useRef<HTMLInputElement | null>(null);

  // Fresh OTP verification required on every login/logout session
  const [sentOtp, setSentOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');

  const [avatarUrl, setAvatarUrl] = useState(
    initialProfile.avatarUrl || QUICK_AVATARS[0]
  );
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % MOTIVATION_QUOTES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  // Automatically sync live current location + PIN code on mount if missing or lacking PIN
  useEffect(() => {
    const existingLoc = (initialProfile.location || '').trim();
    const hasPin = /\b\d{6}\b/.test(existingLoc);
    if (existingLoc.length >= 2 && hasPin) return;

    let active = true;
    setDetectingLoc(true);
    void detectCurrentLocation()
      .then((detected) => {
        if (!active || !detected?.location) return;
        const formatted = formatDetectedLocationWithPin(detected);
        setDetectedGeo(detected);
        setLocation(formatted);
        setLocHint(
          detected.pincode
            ? `Current location & PIN synced: ${detected.location} · PIN ${detected.pincode}`
            : `Live ${detected.source === 'gps' ? 'GPS' : 'current'} location synced: ${detected.location}`
        );
      })
      .finally(() => {
        if (active) setDetectingLoc(false);
      });
    return () => {
      active = false;
    };
  }, [initialProfile.location]);

  const currentQuote = MOTIVATION_QUOTES[quoteIdx];

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSendDemoOtp = () => {
    setError('');
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setError('OTP bhejne ke liye valid 10-digit mobile number daalein.');
      return;
    }
    const generated = String(Math.floor(1000 + Math.random() * 9000));
    setSentOtp(generated);
    setOtpInput('');
    setFocusedField('otp');
    window.setTimeout(() => otpInputRef.current?.focus(), 80);
  };

  const handleDetectLocation = async () => {
    setDetectingLoc(true);
    setError('');
    setLocHint('');

    const detected = await detectCurrentLocation();
    if (detected?.location) {
      const formatted = formatDetectedLocationWithPin(detected);
      setDetectedGeo(detected);
      setLocation(formatted);
      setLocHint(
        detected.pincode
          ? `Current location & PIN synced: ${detected.location} · PIN ${detected.pincode}`
          : `Synced current location: ${detected.location}`
      );
      setError('');
    } else {
      setError(
        'Location permission allow karein ya neeche apna City / District + PIN code enter karein.'
      );
    }

    setDetectingLoc(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError('Please enter your Full Name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!sentOtp) {
      const generated = String(Math.floor(1000 + Math.random() * 9000));
      setSentOtp(generated);
      setOtpInput('');
      setError(`OTP ${generated} bheja gaya hai — neeche OTP daalkar verify karein!`);
      window.setTimeout(() => otpInputRef.current?.focus(), 80);
      return;
    }
    if (otpInput.trim() !== sentOtp) {
      setError(`Invalid OTP! Sahi 4-digit OTP (${sentOtp}) enter karein.`);
      window.setTimeout(() => otpInputRef.current?.focus(), 80);
      return;
    }
    if (!location.trim() || location.trim().length < 2) {
      setError('Please detect or enter your Current Location & PIN Code.');
      return;
    }

    // Extract PIN code if present in typed/detected location to keep address synced cleanly
    const pinMatch = location.match(/\b(\d{6})\b/);
    const resolvedPin = pinMatch?.[1] || detectedGeo?.pincode || '';

    let nextAddresses = initialProfile.addresses || [];
    if (resolvedPin && nextAddresses.length === 0) {
      const cleanParts = location
        .replace(resolvedPin, '')
        .replace(/[-–]+$/, '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const cityName = detectedGeo?.city || cleanParts[0] || 'City';
      const stateName = detectedGeo?.state || cleanParts[1] || 'India';
      nextAddresses = [
        {
          id: `addr-auto-${Date.now()}`,
          label: 'Home (Auto Location)',
          fullName: fullName.trim(),
          mobile: mobile.trim(),
          street: detectedGeo?.streetHint || `${cityName} Main Road`,
          city: cityName,
          state: stateName,
          pincode: resolvedPin,
          isDefault: true,
        },
      ];
    }

    onLoginComplete({
      ...initialProfile,
      fullName: fullName.trim(),
      mobile: mobile.trim(),
      location: location.trim(),
      email: initialProfile.email || 'customer@homeshop.in',
      avatarUrl: avatarUrl || QUICK_AVATARS[0],
      addresses: nextAddresses,
    });
  };

  const nameChoices = Array.from(
    new Set(
      [initialProfile.fullName, ...NAME_SUGGESTIONS].filter(
        (v): v is string => Boolean(v && v.trim())
      )
    )
  ).slice(0, 5);

  const mobileChoices = Array.from(
    new Set(
      [initialProfile.mobile, '9876543210', '9123456789'].filter(
        (v): v is string => Boolean(v && v.trim())
      )
    )
  );

  return (
    <div
      onClick={onClose}
      className={`${
        onClose
          ? 'fixed inset-0 z-[65] bg-navy-950/75 backdrop-blur-sm'
          : 'min-h-dvh w-full bg-gradient-to-br from-orange-500 via-rose-500 to-navy-900'
      } overflow-y-auto overscroll-none flex items-start sm:items-center justify-center p-2 pt-2 sm:p-4 select-none`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[min(92dvh,640px)] sm:max-h-[90dvh] h-auto bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border-2 border-amber-200/80 flex flex-col overflow-hidden my-auto"
      >
        {/* FIXED Top Brand Header + Compact Full-HD Trending Products with Skip */}
        <div className="relative shrink-0 bg-gradient-to-r from-navy-950 via-indigo-900 to-orange-600 px-3 sm:px-4 pt-2.5 pb-2 text-white text-center space-y-1.5 border-b-2 border-amber-300/70">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login and continue browsing"
              className="absolute top-2 right-2 z-10 px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
            >
              <span>Skip</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <div className={`flex items-center justify-center gap-2 sm:gap-3 ${onClose ? 'pr-14' : ''}`}>
            <img
              src="/icon.svg"
              alt="HomeShop Logo"
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl shadow-lg ring-2 ring-amber-300 object-cover shrink-0"
            />

            <div className="text-left min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-base sm:text-xl font-black tracking-tight leading-none whitespace-nowrap shrink-0 pr-0.5">
                  HomeShop
                </h1>
                <motion.span
                  animate={{ scale: [1, 1.04, 1] }}
                  transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
                  className="px-1.5 py-0.5 rounded-md bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-400 text-navy-950 text-[8.5px] sm:text-[10px] font-black shadow-sm whitespace-nowrap"
                >
                  25%–40% Extra Discount by This App
                </motion.span>
              </div>
              <p className="text-[10px] sm:text-xs font-black mt-0.5 text-amber-200 truncate">
                Har Kharidi Par Bachat · Apna Vishwas · Refer ₹500
              </p>
            </div>
          </div>

          <motion.div
            animate={{ opacity: [1, 0.9, 1], scale: [1, 1.01, 1] }}
            transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
            className="mx-auto max-w-md rounded-xl bg-white/95 border border-yellow-300 px-2.5 py-0.5 flex items-center justify-center gap-1.5 shadow-sm"
          >
            <ThanksCardStackIcon className="w-5 h-4 sm:w-6 sm:h-4.5 shrink-0" />
            <span className="text-[9.5px] sm:text-xs font-black text-orange-700 truncate">
              Shop And Earn Money As Thanks Card (₹100 = 10 Cards)
            </span>
          </motion.div>

          {/* Compact Full-HD Trending Products Strip with Skip Option */}
          {trendingProducts.length > 0 && showTrendingBar && (
            <div className="text-left space-y-1 pt-0.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase tracking-wider text-yellow-200">
                  <TrendingUp className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>Full-HD Trending Products</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowTrendingBar(false)}
                  className="px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 border border-white/25 text-[9px] font-black text-white cursor-pointer"
                >
                  Skip Trending →
                </button>
              </div>

              <div className="flex items-stretch gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {trendingProducts.slice(0, 6).map((item) => {
                  const pricing = getCustomerProductPricing(item, markupPercent);
                  const cleanTitle = stripExternalStoreNames(item.title);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setPreviewNotice(
                          `OTP Login karein — "${cleanTitle}" par ${pricing.appDiscountPercent}% OFF (${formatINR(pricing.finalPrice)}) turant milega!`
                        );
                        if (!fullName.trim()) {
                          nameInputRef.current?.focus();
                        } else {
                          mobileInputRef.current?.focus();
                        }
                      }}
                      className="w-[140px] sm:w-[158px] shrink-0 rounded-xl bg-white hover:bg-amber-50/90 text-slate-900 p-1 border border-amber-200 shadow-sm flex items-center gap-1.5 text-left cursor-pointer active:scale-[0.98] transition-transform"
                    >
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-white border border-orange-100 shrink-0 overflow-hidden flex items-center justify-center">
                        <ProductIllustration
                          imageUrl={item.image_url}
                          title={cleanTitle}
                          className="!p-0.5 w-full h-full object-contain brightness-[1.03] contrast-[1.03]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="inline-block px-1 py-0.2 rounded bg-gradient-to-r from-rose-500 to-orange-500 text-white text-[7.5px] font-black leading-tight">
                          {pricing.appDiscountPercent}% OFF
                        </span>
                        <p className="text-[9.5px] font-extrabold text-navy-900 line-clamp-1 leading-tight mt-0.5">
                          {cleanTitle}
                        </p>
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span className="text-[10.5px] font-black text-emerald-700 tabular-nums">
                            {formatINR(pricing.finalPrice)}
                          </span>
                          <span className="text-[8px] line-through text-slate-400 tabular-nums">
                            {formatINR(pricing.mrp)}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Form Body — Core Name, Mobile, OTP & Location FIRST for Instant PC Mobile View Visibility */}
        <form
          id="user-login-form"
          onSubmit={handleSubmit}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-2.5 select-text"
        >
          {promptMessage && (
            <div className="rounded-xl bg-gradient-to-r from-orange-50 via-amber-50 to-rose-50 border-2 border-orange-300 px-3 py-1.5 text-[11px] font-black text-navy-900">
              {promptMessage}
            </div>
          )}

          {previewNotice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-300 px-3 py-1.5 text-[11px] font-black text-emerald-800 flex items-center justify-between gap-2">
              <span>{previewNotice}</span>
              <button
                type="button"
                onClick={() => setPreviewNotice('')}
                className="text-emerald-700 font-black px-1 cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            {/* Full Name with Click Suggestions */}
            <div>
              <label className="block text-xs font-black text-navy-900 mb-1">
                Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-orange-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={nameInputRef}
                  type="text"
                  value={fullName}
                  onFocus={() => setFocusedField('name')}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Tap to see suggestions or enter name"
                  className="w-full h-10 pl-9 pr-3 rounded-xl border-2 border-slate-200 text-sm font-bold focus:border-orange-500 focus:outline-none"
                />
              </div>
              {focusedField === 'name' && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                  {nameChoices.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setFullName(n);
                        setError('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 hover:bg-orange-500 hover:text-white text-[11px] font-bold text-navy-900 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile + Send OTP Verification */}
            <div>
              <label className="block text-xs font-black text-navy-900 mb-1">
                Mobile Number &amp; OTP Verification *
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Phone className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    ref={mobileInputRef}
                    type="tel"
                    maxLength={10}
                    value={mobile}
                    onFocus={() => setFocusedField('mobile')}
                    onChange={(e) => {
                      setMobile(e.target.value.replace(/\D/g, ''));
                      setSentOtp(null);
                      setOtpInput('');
                    }}
                    placeholder="10-digit mobile number"
                    className="w-full h-10 pl-9 pr-3 rounded-xl border-2 border-slate-200 text-sm font-bold tabular-nums focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSendDemoOtp}
                  className="px-3.5 h-10 rounded-xl bg-navy-900 hover:bg-orange-500 text-white text-xs font-black whitespace-nowrap transition-colors cursor-pointer shrink-0 shadow-sm"
                >
                  {sentOtp ? 'Resend OTP' : 'Send OTP'}
                </button>
              </div>
              {focusedField === 'mobile' && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                  <span className="text-[10px] font-bold text-slate-500 shrink-0">
                    Quick Fill:
                  </span>
                  {mobileChoices.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setMobile(m);
                        const generated = String(Math.floor(1000 + Math.random() * 9000));
                        setSentOtp(generated);
                        setOtpInput('');
                        setFocusedField('otp');
                        setError('');
                        window.setTimeout(() => otpInputRef.current?.focus(), 80);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-600 hover:text-white text-[11px] font-bold text-navy-900 tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Fresh OTP Input Banner with Built-In Instant Verify Icon Button */}
            {sentOtp && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-2.5 rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-orange-50 border-2 border-indigo-300 space-y-2 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-black text-navy-900 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-orange-500" />
                    <span>
                      Your OTP:{' '}
                      <span className="font-mono text-base text-orange-600 font-black tracking-widest bg-white px-2.5 py-0.5 rounded-lg border-2 border-orange-300 shadow-2xs">
                        {sentOtp}
                      </span>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpInput(sentOtp)}
                    className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-110 text-white text-[11px] font-black cursor-pointer shadow-xs"
                  >
                    Auto-Fill OTP
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={otpInputRef}
                    type="tel"
                    maxLength={4}
                    value={otpInput}
                    onFocus={() => setFocusedField('otp')}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 4-digit OTP"
                    className="flex-1 min-w-0 h-10 px-3 rounded-xl border-2 border-indigo-300 bg-white text-base font-black tracking-widest text-center tabular-nums focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white text-xs font-black flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Verify OTP</span>
                  </button>
                </div>
              </motion.div>
            )}

            {/* Current Location & PIN Code (Auto-Synced Live GPS / IP) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-black text-navy-900">
                  Current Location &amp; PIN Code *
                </label>
                <button
                  type="button"
                  onClick={() => void handleDetectLocation()}
                  disabled={detectingLoc}
                  className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-300 text-[10.5px] font-black text-orange-700 hover:bg-orange-500 hover:text-white flex items-center gap-1 cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {detectingLoc ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Navigation className="w-3 h-3" />
                  )}
                  <span>{detectingLoc ? 'Syncing PIN...' : 'Sync Location & PIN'}</span>
                </button>
              </div>
              <div className="relative">
                <MapPin className="w-4 h-4 text-rose-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={location}
                  onFocus={() => setFocusedField('location')}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    setLocHint('');
                  }}
                  placeholder="City, State - 6-digit PIN Code"
                  className="w-full h-10 pl-9 pr-3 rounded-xl border-2 border-slate-200 text-sm font-bold focus:border-orange-500 focus:outline-none"
                />
              </div>
              {locHint && (
                <p className="text-[10.5px] font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{locHint}</span>
                </p>
              )}
              <div
                className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5 ${
                  focusedField === 'location' ? 'ring-1 ring-orange-300 rounded-xl p-1 bg-orange-50/40' : ''
                }`}
              >
                {QUICK_LOCATIONS.map((cityLabel) => (
                  <button
                    key={cityLabel}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setLocation(cityLabel);
                      setError('');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                      location === cityLabel
                        ? 'bg-orange-500 border-orange-500 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-orange-300'
                    }`}
                  >
                    {cityLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <p className="text-xs font-black text-rose-600 bg-rose-50 border-2 border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          {/* Profile Picture Picker & Highlights Below Primary Fields */}
          <div className="relative bg-gradient-to-br from-orange-50 via-pink-50 to-indigo-50 border border-orange-200/80 rounded-2xl p-2.5 flex items-center justify-center gap-3.5">
            <div className="relative shrink-0">
              <div className="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-orange-500 via-pink-500 to-indigo-600 shadow-md">
                <div className="w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6 text-navy-900" />
                  )}
                </div>
              </div>
              <label
                htmlFor="login-avatar-capture"
                className="absolute -bottom-1 -right-1 w-5.5 h-5.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 text-white flex items-center justify-center shadow-md cursor-pointer ring-2 ring-white"
                title="Capture or Upload Profile Photo"
              >
                <Camera className="w-3 h-3" />
                <input
                  id="login-avatar-capture"
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-avatar-gallery"
                className="px-2.5 py-1 rounded-xl bg-navy-900 hover:bg-orange-500 text-white text-[10.5px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                <span>Upload Photo</span>
                <input
                  id="login-avatar-gallery"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>

              <div className="flex items-center gap-1.5">
                {QUICK_AVATARS.map((av, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAvatarUrl(av)}
                    className={`w-5.5 h-5.5 rounded-full overflow-hidden border-2 transition-transform cursor-pointer ${
                      avatarUrl === av
                        ? 'border-orange-500 scale-110 shadow-sm'
                        : 'border-white opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={av}
                      alt={`Avatar ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <TrustHighlightsBar compact />

          <motion.div
            animate={{ boxShadow: ['0 4px 16px rgba(249,115,22,0.15)', '0 6px 20px rgba(236,72,153,0.22)', '0 4px 16px rgba(249,115,22,0.15)'] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-100 via-orange-100 to-rose-100 border-2 border-orange-400 p-2.5 space-y-1"
          >
            <div className="relative flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-orange-600 to-rose-600 bg-clip-text text-transparent">
                <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-400 animate-pulse" />
                {currentQuote.tag}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuoteIdx((prev) => (prev + 1) % MOTIVATION_QUOTES.length)
                }
                aria-label="Next motivational quote"
                className="text-[10px] font-black text-navy-900 hover:text-orange-600 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Next</span>
              </button>
            </div>
            <p className="relative text-xs font-black leading-snug bg-gradient-to-r from-navy-950 via-indigo-900 to-rose-700 bg-clip-text text-transparent">
              &ldquo;{currentQuote.line}&rdquo;
            </p>
          </motion.div>
        </form>

        {/* Pinned Footer CTA — Fits Cleanly Inside PC Mobile Preview Fold & Above Phone Nav Bar */}
        <div className="shrink-0 px-3 sm:px-4 pt-2 pb-3 sm:pb-4 bg-white border-t-2 border-orange-200 shadow-[0_-6px_18px_rgba(15,27,76,0.09)] space-y-1">
          <motion.button
            type="submit"
            form="user-login-form"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            className="w-full h-11 sm:h-12 rounded-2xl bg-gradient-to-r from-orange-500 via-rose-500 to-navy-900 hover:brightness-110 text-white font-black text-sm sm:text-base tracking-wide shadow-xl shadow-orange-500/30 ring-2 ring-amber-300/80 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-200 animate-pulse shrink-0" />
            <span className="truncate">
              {onClose
                ? 'Verify OTP & Continue Order'
                : 'Verify OTP & Enter Storefront'}
            </span>
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300 shrink-0" />
          </motion.button>

          <p className="text-center text-[10px] font-semibold text-slate-500 flex items-center justify-center gap-1">
            <Lock className="w-3 h-3 shrink-0" />
            <span>100% Safe · Fresh OTP Verification Required</span>
          </p>
        </div>
      </div>
    </div>
  );
};

