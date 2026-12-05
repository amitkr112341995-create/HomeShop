import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Gift,
  Heart,
  LogOut,
  MapPin,
  MoreVertical,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { AppView, UserProfile } from '../types';
import { ThanksCardLogoOffer, ThanksCardStackIcon } from './ThanksCardVisual';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  cartCount: number;
  orderCount: number;
  wishlistCount: number;
  availableThanksCards: number;
  onOpenCart: () => void;
  onOpenAdmin: () => void;
  onOpenEarnKaro?: () => void;
  showAdminButton?: boolean;
  onOpenRefer: () => void;
  onOpenThanksCards: () => void;
  onSyncAll: () => void;
  isSyncing?: boolean;
  isAdminAuthed: boolean;
  isUserLoggedIn?: boolean;
  onOpenLogin?: () => void;
  profile: UserProfile;
  onLogout: () => void;
  isThreeDotOpen: boolean;
  onToggleThreeDot: () => void;
  onCloseThreeDot: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  cartCount,
  orderCount,
  wishlistCount,
  availableThanksCards,
  onOpenCart,
  onOpenAdmin,
  onOpenEarnKaro,
  showAdminButton = false,
  onOpenRefer,
  onOpenThanksCards,
  onSyncAll,
  isSyncing = false,
  isAdminAuthed,
  isUserLoggedIn = true,
  onOpenLogin,
  profile,
  onLogout,
  isThreeDotOpen,
  onToggleThreeDot,
  onCloseThreeDot,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [isScrolledCompact, setIsScrolledCompact] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;
    const updateScrollCompact = () => {
      rafId = 0;
      const y = window.scrollY || window.pageYOffset || 0;
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      const hasScrollRoom = docHeight - winHeight > 140;
      if (!hasScrollRoom || y < 18) {
        setIsScrolledCompact(false);
      } else if (y > 55) {
        setIsScrolledCompact(true);
      }
    };
    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollCompact);
      }
    };
    updateScrollCompact();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activeView]);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'store', label: 'Store' },
    { id: 'orders', label: 'Order List' },
    { id: 'partners', label: 'Resell & Mfg' },
    { id: 'wishlist', label: 'Wishlist' },
    { id: 'profile', label: 'Profile' },
  ];

  useEffect(() => {
    if (!isThreeDotOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        menuWrapRef.current &&
        !menuWrapRef.current.contains(e.target as Node)
      ) {
        onCloseThreeDot();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [isThreeDotOpen, onCloseThreeDot]);

  const handleHeaderSync = () => {
    setIsSpinning(true);
    onSyncAll();
    window.setTimeout(() => setIsSpinning(false), 650);
  };

  const firstName = (profile.fullName || 'Guest').trim().split(/\s+/)[0];
  const spinning = isSpinning || isSyncing;

  const handleMenuAction = (fn: () => void) => {
    onCloseThreeDot();
    fn();
  };

  return (
    <>
      <header className="fixed top-2 sm:top-2.5 left-1 right-1 sm:left-4 sm:right-4 z-40 rounded-2xl bg-white/95 backdrop-blur-md border border-orange-200/90 shadow-lg shadow-orange-500/10 max-w-[100vw]">
        {/* Row 1: App Logo + Right Action Cluster (Zero Overlap, Brand Unclipped) */}
        <div className="max-w-7xl mx-auto px-1.5 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
          {/* Brand Zone — shrink-0 keeps HomeShop letters crisp & never crushed */}
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="flex items-center gap-1 sm:gap-2.5 shrink-0 cursor-pointer group active:scale-[0.98] transition-transform"
          >
            <img
              src="/icon.svg"
              alt="HomeShop Logo"
              className="w-7.5 h-7.5 sm:w-10 sm:h-10 rounded-xl object-cover shadow-md ring-2 ring-orange-400 shrink-0"
            />

            <div className="text-left shrink-0 pr-0.5">
              <span className="block text-[13.5px] sm:text-lg font-black tracking-tight leading-none whitespace-nowrap">
                <span className="text-navy-900">Home</span>
                <span className="text-orange-600">Shop</span>
              </span>
              <p className="text-[7px] sm:text-[11px] font-black leading-tight mt-0.5 max-w-[84px] sm:max-w-none truncate text-emerald-700">
                Har Kharidi Par Bachat · Apna Vishwas
              </p>
            </div>
          </button>

          {/* Desktop Center Navigation */}
          <nav className="hidden lg:flex items-center gap-4 text-sm font-bold text-slate-600 shrink-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeView === item.id
                    ? 'text-orange-600'
                    : 'hover:text-navy-900'
                }`}
              >
                {item.label}
                {item.id === 'orders' && orderCount > 0 && (
                  <span className="ml-1 text-xs tabular-nums text-emerald-600 font-black">
                    ({orderCount})
                  </span>
                )}
                {item.id === 'wishlist' && wishlistCount > 0 && (
                  <span className="ml-1 text-xs tabular-nums text-pink-600">
                    ({wishlistCount})
                  </span>
                )}
                {activeView === item.id && (
                  <span className="absolute left-0 right-0 -bottom-1.5 h-0.5 bg-gradient-to-r from-orange-500 to-rose-500 rounded-full" />
                )}
              </button>
            ))}
          </nav>

          {/* Right Action Cluster (Zero Overlapping Icons, Orders removed from top bar) */}
          <div className="relative flex items-center gap-1 sm:gap-1.5 shrink-0 min-w-0">
            {!isScrolledCompact && (
              <div className="hidden lg:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleHeaderSync}
                  title="Sync Latest Items & Orders"
                  className="px-2.5 h-9 rounded-xl bg-sky-50 border border-sky-200 hover:bg-sky-500 hover:text-white text-sky-800 text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer active:scale-95"
                >
                  <RefreshCw
                    className={`w-4 h-4 shrink-0 ${spinning ? 'animate-spin' : ''}`}
                  />
                  <span>{spinning ? 'Syncing...' : 'Sync'}</span>
                </button>

                {showAdminButton && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    title="Admin Console (9241287617)"
                    className={`px-2.5 h-9 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer active:scale-95 ${
                      activeView === 'admin' || isAdminAuthed
                        ? 'bg-navy-900 text-white shadow-xs'
                        : 'bg-indigo-50 text-navy-900 border border-indigo-200 hover:bg-navy-900 hover:text-white'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Admin</span>
                  </button>
                )}

                {showAdminButton && isAdminAuthed && onOpenEarnKaro && (
                  <button
                    type="button"
                    onClick={onOpenEarnKaro}
                    title="EarnKaro.com Direct Order List & Link Import"
                    className="px-2.5 h-9 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white text-xs font-black flex items-center gap-1 shadow-xs whitespace-nowrap cursor-pointer active:scale-95"
                  >
                    <TrendingUp className="w-4 h-4 text-lime-300 shrink-0" />
                    <span>EarnKaro</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenCart}
                  aria-label={`Shopping Cart (${cartCount} items)`}
                  className="px-3 h-9 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 active:scale-95 text-white font-bold text-xs flex items-center gap-1 shadow-sm transition-all whitespace-nowrap cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>Cart</span>
                  <span className="min-w-[17px] h-[17px] px-1 rounded-full bg-white text-orange-600 text-[9px] font-extrabold flex items-center justify-center">
                    {cartCount}
                  </span>
                </button>
              </div>
            )}

            {/* Compact Refer & Earn ₹500 Button */}
            <button
              type="button"
              onClick={onOpenRefer}
              title="Refer & Earn ₹500 Policy"
              aria-label="Refer Earn 500 Rupees"
              className="px-1 sm:px-2 h-7.5 sm:h-9 rounded-lg bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white flex items-center gap-0.5 sm:gap-1 shadow-sm hover:brightness-110 active:scale-95 transition-transform shrink-0 cursor-pointer"
            >
              <Gift className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0" />
              <div className="flex flex-col leading-none text-left">
                <span className="text-[6.5px] sm:text-[8px] font-black uppercase">
                  Refer
                </span>
                <span className="text-[8px] sm:text-[10px] font-black text-yellow-100">
                  ₹500
                </span>
              </div>
            </button>

            {/* Your Earned Card Button */}
            <button
              type="button"
              onClick={onOpenThanksCards}
              title="Your Earned Card Wallet"
              aria-label="Your Earned Card"
              className="px-1 sm:px-2 h-7.5 sm:h-9 rounded-lg bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-500 text-white border border-yellow-200 flex items-center gap-0.5 sm:gap-1 shadow-sm hover:brightness-110 active:scale-95 transition-transform shrink-0 cursor-pointer"
            >
              <ThanksCardStackIcon className="w-3.5 h-3 sm:w-5 sm:h-4 shrink-0" />
              <div className="flex flex-col leading-none text-left">
                <span className="text-[6px] sm:text-[8px] font-black uppercase tracking-tight whitespace-nowrap">
                  <span className="sm:hidden">Card</span>
                  <span className="hidden sm:inline">Your Earned Card</span>
                </span>
                <span className="text-[8px] sm:text-[10px] font-black text-yellow-100 tabular-nums">
                  {availableThanksCards}
                </span>
              </div>
            </button>

            {/* Profile / Login Button */}
            {isUserLoggedIn ? (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                aria-label={`Profile — Welcome ${firstName}`}
                title={`Welcome, ${profile.fullName}`}
                className="h-7.5 sm:h-9 pl-0.5 pr-1 sm:pr-2 rounded-xl bg-orange-50/90 hover:bg-orange-100 border border-orange-200 flex items-center gap-0.5 sm:gap-1.5 shrink-0 active:scale-95 transition-all cursor-pointer"
              >
                <div className="w-6 h-6 sm:w-7.5 sm:h-7.5 rounded-full p-0.5 bg-gradient-to-tr from-orange-500 via-pink-500 to-indigo-600 shrink-0">
                  <div className="w-full h-full rounded-full overflow-hidden bg-navy-900 text-white flex items-center justify-center">
                    {profile.avatarUrl ? (
                      <img
                        src={profile.avatarUrl}
                        alt={profile.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[8px] sm:text-[9px] font-black">
                        {profile.fullName
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase() || 'HS'}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col leading-none text-left max-w-[38px] sm:max-w-[82px]">
                  <span className="text-[6.5px] sm:text-[8px] font-black uppercase text-orange-600 truncate">
                    Welcome
                  </span>
                  <span className="text-[8.5px] sm:text-[11px] font-black text-navy-900 truncate">
                    {firstName}
                  </span>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenLogin?.()}
                aria-label="Login with OTP"
                title="Login to Order & Earn Thanks Cards"
                className="h-7.5 sm:h-9 px-2 sm:px-3 rounded-xl bg-gradient-to-r from-navy-900 to-indigo-800 hover:from-orange-500 hover:to-rose-500 text-white border border-amber-300/80 flex items-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer shadow-xs"
              >
                <User className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="text-[9.5px] sm:text-xs font-black whitespace-nowrap">
                  Login
                </span>
              </button>
            )}

            {/* Three-Dot Settings Menu Button right beside Profile */}
            <div ref={menuWrapRef} className="relative shrink-0">
              <button
                type="button"
                onClick={onToggleThreeDot}
                aria-label="Open Settings & Quick Menu"
                aria-expanded={isThreeDotOpen}
                title="All Settings & Quick Options"
                className={`w-7 h-7 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center transition-colors active:scale-95 cursor-pointer ${
                  isThreeDotOpen
                    ? 'bg-navy-900 border-navy-900 text-white shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-navy-900 hover:bg-orange-50 hover:border-orange-300'
                }`}
              >
                <MoreVertical className="w-4 h-4 shrink-0" />
              </button>

              {isThreeDotOpen && (
                <div
                  role="menu"
                  aria-label="Essential Settings Menu"
                  className="absolute right-0 top-full mt-2 z-50 w-64 rounded-2xl bg-white border-2 border-orange-200 shadow-2xl overflow-hidden"
                >
                  {/* Menu Header */}
                  <div className="bg-gradient-to-r from-navy-900 via-indigo-900 to-orange-600 text-white px-3.5 py-2.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                      {isUserLoggedIn
                        ? `Welcome, ${profile.fullName}`
                        : 'Browse Mode · Login to Order'}
                    </p>
                    <p className="text-[11px] font-bold text-white/90 truncate">
                      {isUserLoggedIn
                        ? `+91 ${profile.mobile} · ${profile.location || 'India'}`
                        : '25%–40% Extra Discount Active'}
                    </p>
                  </div>

                  {/* Quick Essential Settings List */}
                  <div className="p-1.5 space-y-0.5 max-h-[65dvh] overflow-y-auto text-xs font-bold text-slate-800">
                    <button
                      type="button"
                      onClick={() => handleMenuAction(() => onNavigate('profile'))}
                      className="w-full px-2.5 py-2 rounded-xl hover:bg-orange-50 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <User className="w-4 h-4 text-orange-500 shrink-0" />
                        <span>Profile, Bank &amp; UPI Settings</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMenuAction(() => onNavigate('profile'))}
                      className="w-full px-2.5 py-2 rounded-xl hover:bg-orange-50 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                        <span>Saved Delivery Addresses</span>
                      </span>
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {profile.addresses.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMenuAction(onOpenCart)}
                      className="w-full px-2.5 py-2 rounded-xl hover:bg-orange-50 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4 text-orange-600 shrink-0" />
                        <span>Shopping Cart</span>
                      </span>
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-orange-100 text-orange-700 tabular-nums">
                        {cartCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMenuAction(() => onNavigate('orders'))}
                      className="w-full px-2.5 py-2 rounded-xl hover:bg-emerald-50 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>My Orders &amp; Tracking</span>
                      </span>
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                        {orderCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMenuAction(() => onNavigate('wishlist'))}
                      className="w-full px-2.5 py-2 rounded-xl hover:bg-pink-50 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Heart className="w-4 h-4 text-pink-500 shrink-0" />
                        <span>My Wishlist</span>
                      </span>
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-pink-100 text-pink-700">
                        {wishlistCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMenuAction(onOpenThanksCards)}
                      className="w-full px-2.5 py-2 rounded-xl hover:bg-amber-50 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Thanks Card Wallet</span>
                      </span>
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 tabular-nums">
                        {availableThanksCards}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMenuAction(onOpenRefer)}
                      className="w-full px-2.5 py-2 rounded-xl hover:bg-orange-50 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Gift className="w-4 h-4 text-orange-600 shrink-0" />
                        <span>Refer &amp; Earn ₹500</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMenuAction(() => onNavigate('partners'))}
                      className="w-full px-2.5 py-2 rounded-xl hover:bg-indigo-50 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>Partner &amp; Reseller Portal</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMenuAction(handleHeaderSync)}
                      className="w-full px-2.5 py-2 rounded-xl hover:bg-sky-50 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <RefreshCw
                          className={`w-4 h-4 text-sky-600 shrink-0 ${
                            spinning ? 'animate-spin' : ''
                          }`}
                        />
                        <span>Sync New Products Now</span>
                      </span>
                      <span className="text-[10px] font-black text-sky-700">
                        Live
                      </span>
                    </button>

                    {showAdminButton && (
                      <button
                        type="button"
                        onClick={() => handleMenuAction(onOpenAdmin)}
                        className="w-full px-2.5 py-2 rounded-xl bg-indigo-50 hover:bg-navy-900 hover:text-white text-navy-900 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>Admin Console</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {showAdminButton && isAdminAuthed && onOpenEarnKaro && (
                      <button
                        type="button"
                        onClick={() => handleMenuAction(onOpenEarnKaro)}
                        className="w-full px-2.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-700 hover:text-white text-emerald-900 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 shrink-0" />
                          <span>EarnKaro.com Orders &amp; Import</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <div className="border-t border-slate-100 my-1" />

                    {isUserLoggedIn ? (
                      <button
                        type="button"
                        onClick={() => handleMenuAction(onLogout)}
                        className="w-full px-2.5 py-2 rounded-xl hover:bg-rose-50 text-rose-600 flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <LogOut className="w-4 h-4 shrink-0" />
                          <span>Logout / Switch Account</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMenuAction(() => onOpenLogin?.())}
                        className="w-full px-2.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-500 hover:text-white text-orange-700 flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <User className="w-4 h-4 shrink-0" />
                          <span>Login / Verify Mobile</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {!isScrolledCompact && (
          <>
            {/* Dedicated Full-Width "25%–40% Extra Discount by This App" Strip (Clearly below Refer, Card, Welcome & Settings icons — zero overlap) */}
            <div className="border-t border-orange-200/80 bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 px-2.5 sm:px-4 py-1 flex items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-yellow-200 shrink-0" />
                <span className="text-[10.5px] sm:text-xs font-black tracking-wide truncate drop-shadow-2xs">
                  25%–40% Extra Discount by This App
                </span>
              </div>
              <span className="text-[9.5px] sm:text-[11px] font-black text-yellow-100 whitespace-nowrap shrink-0">
                Har Order Par Bachat
              </span>
            </div>

            {/* Row 2 (Mobile Action Strip — Clean Non-Overlapping Grid, Zero Overlap) */}
            <div
              className={`lg:hidden border-t border-orange-100/90 px-1.5 py-1 grid gap-1 bg-slate-50/90 ${
                showAdminButton && isAdminAuthed && onOpenEarnKaro
                  ? 'grid-cols-4'
                  : showAdminButton
                  ? 'grid-cols-3'
                  : 'grid-cols-2'
              }`}
            >
              <button
                type="button"
                onClick={handleHeaderSync}
                className="h-8 px-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-black flex items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer min-w-0"
              >
                <RefreshCw
                  className={`w-3 h-3 shrink-0 ${spinning ? 'animate-spin' : ''}`}
                />
                <span className="truncate">{spinning ? 'Sync...' : 'Sync'}</span>
              </button>

              {showAdminButton && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className={`h-8 px-1 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer min-w-0 ${
                    activeView === 'admin' || isAdminAuthed
                      ? 'bg-navy-900 text-white'
                      : 'bg-indigo-50 text-navy-900 border border-indigo-200'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3 shrink-0" />
                  <span className="truncate">Admin</span>
                </button>
              )}

              {showAdminButton && isAdminAuthed && onOpenEarnKaro && (
                <button
                  type="button"
                  onClick={onOpenEarnKaro}
                  aria-label="Open EarnKaro.com Direct Order Console"
                  className="h-8 px-1 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[10px] font-black flex items-center justify-center gap-1 shadow-2xs active:scale-95 transition-transform cursor-pointer min-w-0"
                >
                  <TrendingUp className="w-3 h-3 text-lime-300 shrink-0" />
                  <span className="truncate">EarnKaro</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenCart}
                className="h-8 px-1 rounded-lg bg-gradient-to-r from-orange-500 to-rose-500 text-white text-[10px] font-black flex items-center justify-center gap-1 shadow-2xs active:scale-95 transition-transform cursor-pointer min-w-0"
              >
                <ShoppingBag className="w-3 h-3 shrink-0" />
                <span className="truncate">Cart</span>
                <span className="px-1 rounded-full bg-white text-orange-600 text-[8.5px] font-black shrink-0">
                  {cartCount}
                </span>
              </button>
            </div>

            {/* Row 3: Extra-Bright Colorful "Shop And Earn Money As Thanks Card" Strip */}
            <div className="border-t border-amber-200 bg-gradient-to-r from-yellow-300 via-orange-400 to-pink-500 rounded-b-2xl px-2 sm:px-4 py-1 flex items-center justify-between gap-2 min-w-0">
              <ThanksCardLogoOffer
                availableCards={availableThanksCards}
                onClick={onOpenThanksCards}
                compact
              />
              <button
                type="button"
                onClick={onOpenThanksCards}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/95 text-navy-900 hover:bg-yellow-50 text-[10px] font-black whitespace-nowrap cursor-pointer shrink-0 shadow-xs active:scale-95 transition-transform"
              >
                <ThanksCardStackIcon className="w-5 h-4 shrink-0" />
                <span>Min 2,000 Cards = Cash Convert →</span>
              </button>
            </div>
          </>
        )}
      </header>

      {/* Fixed Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 w-full max-w-[100vw] bg-white/95 backdrop-blur-md border-t border-orange-200 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(249,115,22,0.12)]"
      >
        <div className="grid grid-cols-5 h-14 items-center px-1">
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className={`min-w-0 px-0.5 relative flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer active:scale-95 transition-transform ${
              activeView === 'orders' ? 'text-emerald-600' : 'text-slate-600'
            }`}
          >
            <div className="relative">
              <Package className="w-4.5 h-4.5 shrink-0" />
              {orderCount > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[14px] h-3.5 px-1 rounded-full bg-emerald-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {orderCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-semibold leading-tight truncate max-w-full">
              Orders
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('partners')}
            className={`min-w-0 px-0.5 flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer active:scale-95 transition-transform ${
              activeView === 'partners' ? 'text-indigo-600' : 'text-slate-600'
            }`}
          >
            <Users className="w-4.5 h-4.5 shrink-0" />
            <span className="text-[10px] font-semibold leading-tight truncate max-w-full">
              Partner
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('store')}
            className={`min-w-0 px-0.5 flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer active:scale-95 transition-transform ${
              activeView === 'store' ? 'text-orange-600' : 'text-slate-600'
            }`}
          >
            <div
              className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors ${
                activeView === 'store'
                  ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-sm'
                  : 'bg-orange-50 text-navy-900'
              }`}
            >
              <Store className="w-4 h-4 shrink-0" />
            </div>
            <span className="text-[10px] font-bold leading-tight truncate max-w-full">
              Home
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('wishlist')}
            className={`min-w-0 px-0.5 relative flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer active:scale-95 transition-transform ${
              activeView === 'wishlist' ? 'text-rose-600' : 'text-slate-600'
            }`}
          >
            <div className="relative">
              <Heart className="w-4.5 h-4.5 shrink-0" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[15px] h-3.5 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold tabular-nums flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-semibold leading-tight truncate max-w-full">
              Wishlist
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className={`min-w-0 px-0.5 flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer active:scale-95 transition-transform ${
              activeView === 'profile' ? 'text-orange-600' : 'text-slate-600'
            }`}
          >
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                className="w-5 h-5 rounded-full object-cover ring-1 ring-orange-400"
              />
            ) : (
              <User className="w-4.5 h-4.5 shrink-0" />
            )}
            <span className="text-[10px] font-semibold leading-tight truncate max-w-full">
              Profile
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};
