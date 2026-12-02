import React, { useState } from 'react';
import {
  Heart,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
  Users,
} from 'lucide-react';
import { AppView, UserProfile } from '../types';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  cartCount: number;
  orderCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenAdmin: () => void;
  onSyncAll: () => void;
  isAdminAuthed: boolean;
  profile: UserProfile;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  cartCount,
  orderCount,
  wishlistCount,
  onOpenCart,
  onOpenAdmin,
  onSyncAll,
  isAdminAuthed,
  profile,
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

  return (
    <>
      {/* Slightly lower, crystal-clear colorful header bar */}
      <header className="fixed top-2 sm:top-2.5 left-2 right-2 sm:left-4 sm:right-4 z-40 rounded-2xl bg-white/95 backdrop-blur-lg border border-orange-200/90 shadow-lg shadow-orange-500/10 max-w-[100vw]">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-5 h-14 sm:h-15 flex items-center justify-between gap-1.5 sm:gap-4 min-w-0">
          {/* Brand Zone: HomeShop Logo & Vibrant Name */}
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="flex items-center gap-2 min-w-0 shrink cursor-pointer group"
          >
            <img
              src="/icon.svg"
              alt="HomeShop Logo"
              className="w-9 h-9 rounded-xl object-cover shadow-sm ring-2 ring-orange-300/80 shrink-0"
            />
            <div className="text-left min-w-0">
              <span className="block text-base sm:text-lg font-black tracking-tight bg-gradient-to-r from-navy-900 via-indigo-700 to-orange-600 bg-clip-text text-transparent whitespace-nowrap truncate">
                HomeShop
              </span>
              <span className="hidden sm:block text-[10px] font-semibold text-orange-600 -mt-1">
                4%–8% Extra OFF
              </span>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-bold text-slate-600">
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
                  <span className="absolute left-0 right-0 -bottom-2 h-0.5 bg-gradient-to-r from-orange-500 to-rose-500 rounded-full" />
                )}
              </button>
            ))}
          </nav>

          {/* Action Zone: 1-Click Orders, Sync, Admin, Cart, Profile Pic */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* 1-Click Order List Button */}
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              title="1-Click Order List"
              className={`relative px-2 sm:px-2.5 h-9 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'orders'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-500 hover:text-white'
              }`}
            >
              <Package className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Orders</span>
              {orderCount > 0 && (
                <span className="min-w-[16px] h-4 px-1 rounded-full bg-white text-emerald-700 text-[9px] font-extrabold tabular-nums flex items-center justify-center shadow-2xs">
                  {orderCount}
                </span>
              )}
            </button>

            {/* 1-Click Sync Button */}
            <button
              type="button"
              onClick={handleHeaderSync}
              title="Sync Latest Items & Orders"
              className="px-2 sm:px-2.5 h-9 rounded-xl bg-sky-50 border border-sky-200 hover:bg-sky-500 hover:text-white text-sky-800 text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${isSpinning ? 'animate-spin' : ''}`}
              />
              <span className="hidden md:inline">Sync</span>
            </button>

            {/* Admin Button */}
            <button
              type="button"
              onClick={onOpenAdmin}
              title="Admin Panel"
              className={`px-2 sm:px-2.5 h-9 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'admin' || isAdminAuthed
                  ? 'bg-navy-900 text-white shadow-xs'
                  : 'bg-indigo-50 text-navy-900 border border-indigo-200 hover:bg-navy-900 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Admin</span>
            </button>

            {/* Cart Button */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Shopping Cart (${cartCount} items)`}
              className="relative px-2 sm:px-3 h-9 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white font-bold text-xs flex items-center gap-1 shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Cart</span>
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-white text-orange-600 text-[10px] font-extrabold tabular-nums flex items-center justify-center">
                {cartCount}
              </span>
            </button>

            {/* Profile Picture Avatar (Clearly Visible) */}
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="User Profile Picture"
              title={`${profile.fullName} — View Profile & Logout`}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full p-0.5 bg-gradient-to-tr from-orange-500 via-pink-500 to-indigo-600 shadow-sm shrink-0 transition-transform hover:scale-105 cursor-pointer"
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-navy-900 text-white flex items-center justify-center">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[11px] font-extrabold">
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
          </div>
        </div>
      </header>

      {/* Fixed Mobile Bottom Navigation Bar — stays locked cleanly */}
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
