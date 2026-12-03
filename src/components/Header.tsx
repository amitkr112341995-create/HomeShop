import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Gift,
  Heart,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  User,
  Users,
  X,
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
  onOpenRefer: () => void;
  onOpenThanksCards: () => void;
  onSyncAll: () => void;
  isAdminAuthed: boolean;
  profile: UserProfile;
  showWelcomePopup?: boolean;
  onDismissWelcomePopup?: () => void;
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
  onOpenRefer,
  onOpenThanksCards,
  onSyncAll,
  isAdminAuthed,
  profile,
  showWelcomePopup = false,
  onDismissWelcomePopup,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'store', label: 'Store' },
    { id: 'orders', label: 'Order List' },
    { id: 'partners', label: 'Resell & Mfg' },
    { id: 'wishlist', label: 'Wishlist' },
    { id: 'profile', label: 'Profile' },
  ];

  const handleHeaderSync = () => {
    setIsSpinning(true);
    onSyncAll();
    window.setTimeout(() => setIsSpinning(false), 600);
  };

  const firstName = (profile.fullName || 'Dost').trim().split(/\s+/)[0];

  return (
    <>
      <header className="fixed top-4 sm:top-2.5 left-1.5 right-1.5 sm:left-4 sm:right-4 z-40 rounded-2xl bg-white/95 backdrop-blur-lg border border-orange-200/90 shadow-lg shadow-orange-500/10 max-w-[100vw]">
        {/* Row 1: Fixed App Logo (with Motivation + 15%–25% Extra Discount by This App) + Non-overlapping Action Cluster */}
        <div className="max-w-7xl mx-auto px-2 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
          {/* Brand Zone */}
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 lg:flex-none cursor-pointer group"
          >
            <img
              src="/icon.svg"
              alt="HomeShop Logo"
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl object-cover shadow-md ring-2 ring-orange-400 shrink-0"
            />

            <div className="text-left min-w-0">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-sm sm:text-lg font-black tracking-tight whitespace-nowrap bg-gradient-to-r from-navy-900 via-indigo-700 to-orange-600 bg-clip-text text-transparent">
                  HomeShop
                </span>
                <motion.span
                  animate={{ scale: [1, 1.04, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 text-white text-[8px] sm:text-[10px] font-black shadow-2xs whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-2.5 h-2.5 text-amber-200 hidden sm:inline" />
                  <span className="sm:hidden">15%–25% Extra App OFF</span>
                  <span className="hidden sm:inline">15%–25% Extra Discount by This App</span>
                </motion.span>
              </div>
              <p className="text-[8.5px] sm:text-[11px] font-black leading-tight truncate bg-gradient-to-r from-emerald-600 via-orange-600 to-rose-600 bg-clip-text text-transparent">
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

          {/* Right Action Cluster (Zero Overlapping Icons) */}
          <div className="relative flex items-center gap-1 sm:gap-2 shrink-0">
            <div className="hidden lg:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                title="1-Click Order List"
                className={`px-2.5 h-9 rounded-xl text-xs font-bold flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer ${
                  activeView === 'orders'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-xs'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-500 hover:text-white'
                }`}
              >
                <Package className="w-4 h-4 shrink-0" />
                <span>Orders</span>
                {orderCount > 0 && (
                  <span className="min-w-[16px] h-4 px-1 rounded-full bg-white text-emerald-700 text-[9px] font-extrabold flex items-center justify-center">
                    {orderCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleHeaderSync}
                title="Sync Latest Items & Orders"
                className="px-2.5 h-9 rounded-xl bg-sky-50 border border-sky-200 hover:bg-sky-500 hover:text-white text-sky-800 text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${isSpinning ? 'animate-spin' : ''}`}
                />
                <span>Sync</span>
              </button>

              <button
                type="button"
                onClick={onOpenAdmin}
                title="Admin Panel"
                className={`px-2.5 h-9 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                  activeView === 'admin' || isAdminAuthed
                    ? 'bg-navy-900 text-white shadow-xs'
                    : 'bg-indigo-50 text-navy-900 border border-indigo-200 hover:bg-navy-900 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Admin</span>
              </button>

              <button
                type="button"
                onClick={onOpenCart}
                aria-label={`Shopping Cart (${cartCount} items)`}
                className="px-3 h-9 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white font-bold text-xs flex items-center gap-1 shadow-sm transition-all whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>Cart</span>
                <span className="min-w-[17px] h-[17px] px-1 rounded-full bg-white text-orange-600 text-[9px] font-extrabold flex items-center justify-center">
                  {cartCount}
                </span>
              </button>
            </div>

            {/* Small Compact Refer & Earn ₹500 Button */}
            <motion.button
              type="button"
              onClick={onOpenRefer}
              title="Refer & Earn ₹500 Policy"
              aria-label="Refer Earn 500 Rupees"
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="px-1.5 sm:px-2 h-8 sm:h-9 rounded-lg bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white flex items-center gap-0.5 sm:gap-1 shadow-sm hover:brightness-110 shrink-0 cursor-pointer"
            >
              <Gift className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <div className="flex flex-col leading-none text-left">
                <span className="text-[7px] sm:text-[8px] font-black uppercase">
                  Refer
                </span>
                <span className="text-[8px] sm:text-[10px] font-black text-yellow-100">
                  ₹500
                </span>
              </div>
            </motion.button>

            {/* Your Earned Card Button right beside Refer Earn */}
            <motion.button
              type="button"
              onClick={onOpenThanksCards}
              title="Your Earned Card Wallet"
              aria-label="Your Earned Card"
              animate={{ opacity: [1, 0.88, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="px-1.5 sm:px-2 h-8 sm:h-9 rounded-lg bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-500 text-white border border-yellow-200 flex items-center gap-0.5 sm:gap-1 shadow-sm hover:brightness-110 shrink-0 cursor-pointer"
            >
              <ThanksCardStackIcon className="w-4 h-3.5 sm:w-5 sm:h-4 shrink-0" />
              <div className="flex flex-col leading-none text-left">
                <span className="text-[6px] sm:text-[8px] font-black uppercase tracking-tight whitespace-nowrap">
                  <span className="sm:hidden">Card</span>
                  <span className="hidden sm:inline">Your Earned Card</span>
                </span>
                <span className="text-[8px] sm:text-[10px] font-black text-yellow-100 tabular-nums">
                  {availableThanksCards}
                </span>
              </div>
            </motion.button>

            {/* Profile Picture Avatar + Animated Welcome Folded-Hands Popup */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  onDismissWelcomePopup?.();
                  onNavigate('profile');
                }}
                aria-label="User Profile Picture"
                title={`${profile.fullName} — View Profile & Logout`}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full p-0.5 bg-gradient-to-tr from-orange-500 via-pink-500 to-indigo-600 shadow-sm shrink-0 transition-transform hover:scale-105 cursor-pointer block"
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-navy-900 text-white flex items-center justify-center">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[10px] font-black">
                      {profile.fullName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase() || 'HS'}
                    </span>
                  )}
                </div>
              </button>

              <AnimatePresence>
                {showWelcomePopup && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8, y: -6 }}
                    animate={{ opacity: 1, scale: [1, 1.04, 1], y: [0, -2, 0] }}
                    exit={{ opacity: 0, scale: 0.85, y: -6 }}
                    transition={{
                      opacity: { duration: 0.2 },
                      scale: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
                      y: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
                    }}
                    className="absolute right-0 top-full mt-2 z-50 w-56 sm:w-64 rounded-2xl bg-gradient-to-r from-navy-900 via-indigo-900 to-orange-600 text-white border-2 border-amber-300 shadow-2xl p-2.5 pr-7"
                  >
                    <div className="absolute -top-2 right-3 w-3.5 h-3.5 rotate-45 bg-navy-900 border-l-2 border-t-2 border-amber-300" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDismissWelcomePopup?.();
                      }}
                      aria-label="Close welcome greeting"
                      className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    <div className="flex items-center gap-2">
                      <motion.span
                        animate={{ rotate: [0, -10, 10, 0], scale: [1, 1.15, 1] }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                        className="text-xl shrink-0"
                        aria-hidden="true"
                      >
                        🙏🙏
                      </motion.span>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-amber-200 truncate">
                          Welcome Back, {firstName}!
                        </p>
                        <p className="text-[10px] font-bold text-white/95 leading-tight">
                          HomeShop mein aapka fir se hardik swagat hai!
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Row 2 (Mobile Action Strip — Always Fixed & Non-Overlapping) */}
        <div className="lg:hidden border-t border-orange-100/90 px-2 py-1 grid grid-cols-4 gap-1.5 bg-slate-50/80">
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className={`h-8 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 transition-all cursor-pointer ${
              activeView === 'orders'
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}
          >
            <Package className="w-3.5 h-3.5 shrink-0" />
            <span>Orders</span>
            {orderCount > 0 && (
              <span className="px-1 rounded-full bg-white text-emerald-700 text-[9px] font-black">
                {orderCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleHeaderSync}
            className="h-8 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 shrink-0 ${isSpinning ? 'animate-spin' : ''}`}
            />
            <span>Sync</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            className={`h-8 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer ${
              activeView === 'admin' || isAdminAuthed
                ? 'bg-navy-900 text-white'
                : 'bg-indigo-50 text-navy-900 border border-indigo-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Admin</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="h-8 rounded-lg bg-gradient-to-r from-orange-500 to-rose-500 text-white text-[10px] font-black flex items-center justify-center gap-1 shadow-2xs cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>Cart</span>
            <span className="px-1 rounded-full bg-white text-orange-600 text-[9px] font-black">
              {cartCount}
            </span>
          </button>
        </div>

        {/* Row 3: Extra-Bright Colorful "Shop And Earn Money As Thanks Card" Strip near App Logo */}
        <div className="border-t border-amber-200 bg-gradient-to-r from-yellow-300 via-orange-400 to-pink-500 rounded-b-2xl px-2 sm:px-4 py-1 flex items-center justify-between gap-2 min-w-0">
          <ThanksCardLogoOffer
            availableCards={availableThanksCards}
            onClick={onOpenThanksCards}
            compact
          />
          <button
            type="button"
            onClick={onOpenThanksCards}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/95 text-navy-900 hover:bg-yellow-50 text-[10px] font-black whitespace-nowrap cursor-pointer shrink-0 shadow-xs"
          >
            <ThanksCardStackIcon className="w-5 h-4 shrink-0" />
            <span>Min 2,000 Cards = Cash Convert →</span>
          </button>
        </div>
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
            className={`min-w-0 px-0.5 relative flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer ${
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
            className={`min-w-0 px-0.5 flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer ${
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
            className={`min-w-0 px-0.5 flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer ${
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
            className={`min-w-0 px-0.5 relative flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer ${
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
            className={`min-w-0 px-0.5 flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer ${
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
