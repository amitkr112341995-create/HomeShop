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
  Upload,
  User,
} from 'lucide-react';
import { UserProfile } from '../types';
import { ThanksCardStackIcon } from './ThanksCardVisual';
import { TrustHighlightsBar } from './TrustHighlightsBar';

interface UserLoginScreenProps {
  initialProfile: UserProfile;
  onLoginComplete: (updatedProfile: UserProfile) => void;
  wasLoggedOut?: boolean;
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
    line: 'Smart shopping aur smart reselling se har din 15%–25% bachat aur Thanks Cards kamayein!',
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

export const UserLoginScreen: React.FC<UserLoginScreenProps> = ({
  initialProfile,
  onLoginComplete,
  wasLoggedOut = false,
}) => {
  const [fullName, setFullName] = useState(initialProfile.fullName || '');
  const [mobile, setMobile] = useState(initialProfile.mobile || '');
  const [location, setLocation] = useState(initialProfile.location || '');
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [focusedField, setFocusedField] = useState<
    'name' | 'mobile' | 'otp' | 'location' | null
  >(null);
  const [showReturningGreet, setShowReturningGreet] = useState<boolean>(
    Boolean(wasLoggedOut || initialProfile.fullName)
  );

  // Demo OTP State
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

  const currentQuote = MOTIVATION_QUOTES[quoteIdx];

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowReturningGreet(false);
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
    setShowReturningGreet(false);
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setError('OTP bhejne ke liye valid 10-digit mobile number daalein.');
      return;
    }
    const generated = String(Math.floor(1000 + Math.random() * 9000));
    setSentOtp(generated);
    setOtpInput('');
    setFocusedField('otp');
  };

  const fetchBackendDetectedLocation = async (lat?: number, lon?: number) => {
    try {
      const qs =
        typeof lat === 'number' && typeof lon === 'number'
          ? `?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`
          : '';
      const resp = await fetch(`/api/detect-location${qs}`);
      if (resp.ok) {
        const data = (await resp.json()) as { location?: string };
        if (data.location) {
          setLocation(data.location);
          setError('');
          return true;
        }
      }
    } catch {
      // Fallback below
    }
    setLocation('Darbhanga, Bihar');
    return true;
  };

  const handleDetectLocation = async () => {
    setDetectingLoc(true);
    setError('');
    setShowReturningGreet(false);

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      await new Promise<void>((resolve) => {
        let settled = false;
        const safetyTimer = window.setTimeout(async () => {
          if (settled) return;
          settled = true;
          await fetchBackendDetectedLocation();
          resolve();
        }, 3800);

        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(safetyTimer);
            await fetchBackendDetectedLocation(
              pos.coords.latitude,
              pos.coords.longitude
            );
            resolve();
          },
          async () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(safetyTimer);
            await fetchBackendDetectedLocation();
            resolve();
          },
          { timeout: 3500, enableHighAccuracy: false }
        );
      });
    } else {
      await fetchBackendDetectedLocation();
    }

    setDetectingLoc(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setShowReturningGreet(false);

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
      setError(`Demo OTP ${generated} bheja gaya hai — neeche OTP daalkar verify karein!`);
      return;
    }
    if (otpInput.trim() !== sentOtp) {
      setError(`Invalid Demo OTP! Sahi Demo OTP (${sentOtp}) enter karein.`);
      return;
    }
    if (!location.trim() || location.trim().length < 2) {
      setError('Please choose or enter your Location (City / District).');
      return;
    }

    onLoginComplete({
      ...initialProfile,
      fullName: fullName.trim(),
      mobile: mobile.trim(),
      location: location.trim(),
      email: initialProfile.email || 'customer@homeshop.in',
      avatarUrl: avatarUrl || QUICK_AVATARS[0],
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
    <div className="h-dvh w-full overflow-hidden overscroll-none bg-gradient-to-br from-orange-500 via-rose-500 to-navy-900 flex items-center justify-center sm:p-4 select-none">
      <div className="w-full max-w-lg h-full sm:h-auto sm:max-h-[94dvh] bg-white/95 backdrop-blur-xl sm:rounded-3xl shadow-2xl border border-white/60 flex flex-col overflow-hidden">
        {/* FIXED Non-Draggable Top Brand Header: Logo + Motivation + 15%–25% Extra Discount + Shop & Earn Thanks Card */}
        <div className="shrink-0 bg-gradient-to-r from-navy-950 via-indigo-900 to-orange-600 px-4 pt-5 pb-3.5 text-white text-center space-y-2 border-b-2 border-amber-300/70">
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <img
              src="/icon.svg"
              alt="HomeShop Logo"
              className="w-12 h-12 rounded-2xl shadow-lg ring-2 ring-amber-300 object-cover shrink-0"
            />

            <div className="text-left">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-2xl font-black tracking-tight leading-none">
                  HomeShop
                </h1>
                <motion.span
                  animate={{ scale: [1, 1.06, 1] }}
                  transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
                  className="px-2 py-0.5 rounded-md bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-400 text-navy-950 text-[10px] font-black shadow-sm"
                >
                  15%–25% Extra Discount by This App
                </motion.span>
              </div>
              <p className="text-xs font-black mt-0.5 bg-gradient-to-r from-emerald-300 via-yellow-200 to-pink-300 bg-clip-text text-transparent">
                Har Kharidi Par Bachat · Apna Vishwas · Refer ₹500
              </p>
            </div>
          </div>

          <motion.div
            animate={{ opacity: [1, 0.88, 1], scale: [1, 1.015, 1] }}
            transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
            className="mx-auto max-w-md rounded-xl bg-white/95 border-2 border-yellow-300 px-3 py-1.5 flex items-center justify-center gap-2 shadow-md"
          >
            <ThanksCardStackIcon className="w-7 h-5 shrink-0" />
            <span className="text-[10.5px] sm:text-xs font-black bg-gradient-to-r from-orange-600 via-rose-600 to-emerald-600 bg-clip-text text-transparent">
              Shop And Earn Money As Thanks Card (₹100 = 10 Cards)
            </span>
          </motion.div>
        </div>

        {/* Scrollable Form Body while Top Logo & Shop-and-Earn Section Remains Fixed */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3.5 select-text"
        >
          {/* Highlighted Bold Shiny Animated Guarantees */}
          <TrustHighlightsBar compact />

          {/* Ultra-Bold Shiny Colorful Animated Motivational Prompt */}
          <motion.div
            animate={{ boxShadow: ['0 4px 16px rgba(249,115,22,0.18)', '0 6px 24px rgba(236,72,153,0.28)', '0 4px 16px rgba(249,115,22,0.18)'] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-100 via-orange-100 to-rose-100 border-2 border-orange-400 p-3.5 space-y-1.5"
          >
            <motion.div
              animate={{ x: ['-100%', '200%'] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent skew-x-[-20deg]"
            />
            <div className="relative flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider bg-gradient-to-r from-orange-600 to-rose-600 bg-clip-text text-transparent">
                <Flame className="w-4 h-4 text-orange-500 fill-orange-400 animate-pulse" />
                {currentQuote.tag}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuoteIdx((prev) => (prev + 1) % MOTIVATION_QUOTES.length)
                }
                aria-label="Next motivational quote"
                className="text-[11px] font-black text-navy-900 hover:text-orange-600 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Next</span>
              </button>
            </div>
            <p className="relative text-sm sm:text-base font-black leading-snug bg-gradient-to-r from-navy-950 via-indigo-900 to-rose-700 bg-clip-text text-transparent drop-shadow-2xs">
              &ldquo;{currentQuote.line}&rdquo;
            </p>
          </motion.div>

          {/* Profile Picture Picker + Folded-Hands Welcome Popup for Returning Users */}
          <div className="relative bg-gradient-to-br from-orange-50 via-pink-50 to-indigo-50 border border-orange-200/80 rounded-2xl p-3 flex flex-col items-center gap-2">
            {showReturningGreet && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: [0, -3, 0], scale: [1, 1.03, 1] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                className="w-full rounded-xl bg-gradient-to-r from-navy-900 via-indigo-800 to-orange-600 text-white px-3 py-1.5 flex items-center justify-center gap-2 border border-amber-300 shadow-md"
              >
                <span className="text-base" aria-hidden="true">
                  🙏🙏
                </span>
                <span className="text-xs font-black text-amber-200">
                  Welcome Back{fullName ? `, ${fullName.split(' ')[0]}` : ''}! Apka Swagat Hai
                </span>
              </motion.div>
            )}

            <div className="flex items-center gap-3.5">
              <div className="relative">
                <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full p-1 bg-gradient-to-tr from-orange-500 via-pink-500 to-indigo-600 shadow-lg">
                  <div className="w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Profile preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-8 h-8 text-navy-900" />
                    )}
                  </div>
                </div>
                <label
                  htmlFor="login-avatar-capture"
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 text-white flex items-center justify-center shadow-md cursor-pointer ring-2 ring-white"
                  title="Capture or Upload Profile Photo"
                >
                  <Camera className="w-3.5 h-3.5" />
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
                  className="px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-orange-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Profile Photo</span>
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
                      onClick={() => {
                        setAvatarUrl(av);
                        setShowReturningGreet(false);
                      }}
                      className={`w-6 h-6 rounded-full overflow-hidden border-2 transition-transform cursor-pointer ${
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
          </div>

          <div className="space-y-3">
            {/* Full Name with Click Suggestions */}
            <div>
              <label className="block text-xs font-black text-navy-900 mb-1">
                Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-orange-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={fullName}
                  onFocus={() => {
                    setFocusedField('name');
                    setShowReturningGreet(false);
                  }}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Tap to see suggestions or enter name"
                  className="w-full h-11 pl-9 pr-3 rounded-xl border-2 border-slate-200 text-sm font-bold focus:border-orange-500 focus:outline-none"
                />
              </div>
              {focusedField === 'name' && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1.5">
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

            {/* Mobile + Send Demo OTP with Click Suggestions */}
            <div>
              <label className="block text-xs font-black text-navy-900 mb-1">
                Mobile Number &amp; Demo OTP Verification *
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Phone className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    maxLength={10}
                    value={mobile}
                    onFocus={() => {
                      setFocusedField('mobile');
                      setShowReturningGreet(false);
                    }}
                    onChange={(e) => {
                      setMobile(e.target.value.replace(/\D/g, ''));
                      setSentOtp(null);
                      setOtpInput('');
                    }}
                    placeholder="10-digit mobile number"
                    className="w-full h-11 pl-9 pr-3 rounded-xl border-2 border-slate-200 text-sm font-bold tabular-nums focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSendDemoOtp}
                  className="px-3.5 h-11 rounded-xl bg-navy-900 hover:bg-orange-500 text-white text-xs font-black whitespace-nowrap transition-colors cursor-pointer shrink-0 shadow-sm"
                >
                  {sentOtp ? 'Resend OTP' : 'Send Demo OTP'}
                </button>
              </div>
              {focusedField === 'mobile' && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1.5">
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
                        setError('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-600 hover:text-white text-[11px] font-bold text-navy-900 tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Demo OTP Input & Live Shiny Bold Banner */}
            {sentOtp && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-3 rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-orange-50 border-2 border-indigo-300 space-y-2 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-black text-navy-900 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-orange-500" />
                    <span>
                      Your Demo OTP:{' '}
                      <span className="font-mono text-base text-orange-600 font-black tracking-widest bg-white px-2.5 py-0.5 rounded-lg border-2 border-orange-300 shadow-2xs">
                        {sentOtp}
                      </span>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpInput(sentOtp)}
                    className="px-3 py-1 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white text-xs font-black cursor-pointer shadow-xs"
                  >
                    Auto-Fill OTP
                  </button>
                </div>

                <input
                  type="tel"
                  maxLength={4}
                  value={otpInput}
                  onFocus={() => setFocusedField('otp')}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 4-digit Demo OTP"
                  className="w-full h-11 px-3 rounded-xl border-2 border-indigo-300 bg-white text-base font-black tracking-widest text-center tabular-nums focus:border-orange-500 focus:outline-none"
                />
              </motion.div>
            )}

            {/* Choose Location (With Working Auto-Detect & Click Suggestions) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-black text-navy-900">
                  Choose Your Location (City / District) *
                </label>
                <button
                  type="button"
                  onClick={() => void handleDetectLocation()}
                  disabled={detectingLoc}
                  className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-300 text-[11px] font-black text-orange-700 hover:bg-orange-500 hover:text-white flex items-center gap-1 cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {detectingLoc ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Navigation className="w-3 h-3" />
                  )}
                  <span>{detectingLoc ? 'Detecting...' : 'Detect My Location'}</span>
                </button>
              </div>
              <div className="relative">
                <MapPin className="w-4 h-4 text-rose-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={location}
                  onFocus={() => {
                    setFocusedField('location');
                    setShowReturningGreet(false);
                  }}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Tap to pick city or use Detect My Location"
                  className="w-full h-11 pl-9 pr-3 rounded-xl border-2 border-slate-200 text-sm font-bold focus:border-orange-500 focus:outline-none"
                />
              </div>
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
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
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

          {/* Larger, Raised, Ultra-Prominent Verify OTP & Enter Storefront CTA */}
          <div className="pt-1 pb-2 space-y-2">
            <motion.button
              type="submit"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="w-full h-14 rounded-2xl bg-gradient-to-r from-orange-500 via-rose-500 to-navy-900 hover:brightness-110 text-white font-black text-base tracking-wide shadow-xl shadow-orange-500/30 ring-2 ring-amber-300/70 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Sparkles className="w-5 h-5 text-amber-200 animate-pulse" />
              <span>Verify OTP &amp; Enter Storefront</span>
              <CheckCircle2 className="w-5 h-5 text-emerald-300" />
            </motion.button>

            <p className="text-center text-[10px] font-semibold text-slate-500 flex items-center justify-center gap-1 pb-1">
              <Lock className="w-3 h-3" />
              <span>100% Safe · Private Device Login</span>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
