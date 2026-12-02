import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Flame,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
} from 'lucide-react';
import { UserProfile } from '../types';

interface UserLoginScreenProps {
  initialProfile: UserProfile;
  onLoginComplete: (updatedProfile: UserProfile) => void;
}

const MOTIVATION_QUOTES = [
  {
    line: 'Har bada sapna ek chhote kadam se shuru hota hai — Aaj hi apni kamyabi ki shuruwat karein!',
    tag: 'Daily Inspiration',
  },
  {
    line: 'Mehnat aur vishwas saath ho, toh har manzil aasaan ho jaati hai. HomeShop par aapka swagat hai!',
    tag: 'Apna Business, Apna Pride',
  },
  {
    line: 'Smart shopping aur smart reselling se har din nayi bachat aur kamai ka mauka paayein!',
    tag: 'Save & Grow Every Day',
  },
  {
    line: 'Khud par bharosa rakho — Aaj ka ek sahi faisla kal ki badi pehchan banta hai!',
    tag: 'Believe & Achieve',
  },
];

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
}) => {
  const [fullName, setFullName] = useState(initialProfile.fullName || '');
  const [mobile, setMobile] = useState(initialProfile.mobile || '');
  const [email, setEmail] = useState(initialProfile.email || '');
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
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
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

    onLoginComplete({
      ...initialProfile,
      fullName: fullName.trim(),
      mobile: mobile.trim(),
      email: email.trim() || initialProfile.email || 'customer@homeshop.in',
      avatarUrl: avatarUrl || QUICK_AVATARS[0],
    });
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-orange-500 via-rose-500 to-navy-900 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/60 overflow-hidden">
        {/* Vibrant Top Brand Header */}
        <div className="bg-gradient-to-r from-navy-900 via-indigo-900 to-orange-600 px-6 py-4 text-white text-center space-y-2">
          <div className="flex items-center justify-center gap-2.5">
            <img
              src="/icon.svg"
              alt="HomeShop Logo"
              className="w-11 h-11 rounded-2xl shadow-lg ring-2 ring-white/50 object-cover"
            />
            <div className="text-left">
              <h1 className="text-2xl font-black tracking-tight leading-none">
                HomeShop
              </h1>
              <p className="text-[11px] text-orange-200 font-semibold mt-0.5">
                Har Kharidi Par Bachat · 4%–8% Extra OFF
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {/* Motivational Line Card */}
          <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 border border-amber-300/80 p-3.5 shadow-xs space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-orange-700">
                <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-400" />
                {currentQuote.tag}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuoteIdx((prev) => (prev + 1) % MOTIVATION_QUOTES.length)
                }
                aria-label="Next motivational quote"
                className="text-[10px] font-bold text-navy-900 hover:text-orange-600 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Next</span>
              </button>
            </div>
            <p className="text-xs sm:text-sm font-bold text-navy-900 leading-snug">
              &ldquo;{currentQuote.line}&rdquo;
            </p>
          </div>

          <div className="text-center space-y-0.5">
            <h2 className="text-lg font-extrabold text-navy-900">
              Login &amp; Set Profile Picture
            </h2>
            <p className="text-xs text-slate-500">
              Login once to unlock products — stays signed in until you logout
            </p>
          </div>

          {/* Profile Picture Picker */}
          <div className="bg-gradient-to-br from-orange-50 via-pink-50 to-indigo-50 border border-orange-200/80 rounded-2xl p-4 flex flex-col items-center gap-3">
            <div className="relative">
              <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-orange-500 via-pink-500 to-indigo-600 shadow-lg">
                <div className="w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-10 h-10 text-navy-900" />
                  )}
                </div>
              </div>
              <label
                htmlFor="login-avatar-capture"
                className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 text-white flex items-center justify-center shadow-md cursor-pointer ring-2 ring-white"
                title="Capture or Upload Profile Photo"
              >
                <Camera className="w-4 h-4" />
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

            <div className="flex flex-wrap items-center justify-center gap-2">
              <label
                htmlFor="login-avatar-gallery"
                className="px-3.5 py-1.5 rounded-xl bg-navy-900 hover:bg-orange-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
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
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className="text-[10px] font-semibold text-slate-500">
                Or pick avatar:
              </span>
              {QUICK_AVATARS.map((av, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAvatarUrl(av)}
                  className={`w-7 h-7 rounded-full overflow-hidden border-2 transition-transform cursor-pointer ${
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

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-orange-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your name (e.g. Priya Verma)"
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 text-sm font-medium focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 text-sm font-semibold tabular-nums focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">
                Email (Optional)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-[11px] font-semibold text-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Auto-Remember Active: Jab tak aap Logout nahi karenge, account login rahega.
            </span>
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-gradient-to-r from-orange-500 via-rose-500 to-navy-900 hover:brightness-110 text-white font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Login &amp; Show Products</span>
            <CheckCircle2 className="w-4 h-4" />
          </button>

          <p className="text-center text-[10px] text-slate-400 flex items-center justify-center gap-1">
            <Lock className="w-3 h-3" />
            <span>100% Safe · Saved locally on your device</span>
          </p>
        </form>
      </div>
    </div>
  );
};
