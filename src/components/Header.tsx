import React from 'react';
import {
  Heart,
  Package,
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
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenAdmin: () => void;
  isAdminAuthed: boolean;
  profile: UserProfile;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  cartCount,
  wishlistCount,
  onOpenCart,
  onOpenAdmin,
  isAdminAuthed,
  profile,
}) => {
  const navItems: { id: AppView; label: string }[] = [
    { id: 'store', label: 'Store' },
    { id: 'orders', label: 'My Orders' },
    { id: 'partners', label: 'Resell & Mfg' },
    { id: 'wishlist', label: 'Wishlist' },
    { id: 'profile', label: 'Profile' },
  ];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 w-full max-w-[100vw]">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-full flex items-center justify-between gap-2 sm:gap-6 min-w-0">
          {/* Brand Zone */}
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="flex items-center gap-2 min-w-0 shrink cursor-pointer group"
          >
            <img
              src="/icon.svg"
              alt="HomeShop Logo"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl object-cover shadow-xs ring-1 ring-orange-200 shrink-0"
            />
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-navy-900 whitespace-nowrap truncate group-hover:text-orange-600 transition-colors">
              HomeShop
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-600">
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
                  <span className="ml-1.5 text-xs tabular-nums text-slate-400">
                    ({wishlistCount})
                  </span>
                )}
                {activeView === item.id && (
                  <span className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-orange-500 rounded-full" />
                )}
              </button>
            ))}
          </nav>

          {/* Action Zone — No top Install App icon */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAdmin}
              className={`px-2 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'admin' || isAdminAuthed
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-100 text-navy-900 hover:bg-navy-900 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Admin</span>
              <span className="hidden sm:inline">Admin Panel</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('wishlist')}
              aria-label={`Wishlist (${wishlistCount} items)`}
              className="hidden sm:flex relative w-9 h-9 rounded-xl border border-slate-200 hover:border-orange-300 items-center justify-center text-navy-900 hover:text-orange-600 transition-colors cursor-pointer"
            >
              <Heart className="w-4 h-4" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-navy-900 text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Shopping Cart (${cartCount} items)`}
              className="relative px-2.5 sm:px-3.5 h-9 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Cart</span>
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-white text-orange-600 text-[10px] font-bold tabular-nums flex items-center justify-center">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="User Profile"
              className="w-9 h-9 rounded-full border-2 border-slate-200 hover:border-orange-500 overflow-hidden bg-navy-900 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[11px] font-bold">
                  {profile.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase() || 'HS'}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Fixed Mobile Bottom Navigation Bar — stays locked on screen */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 w-full max-w-[100vw] bg-white/95 backdrop-blur-md border-t border-slate-200 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,33,77,0.06)]"
      >
        <div className="grid grid-cols-5 h-14 items-center px-1">
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className={`min-w-0 px-0.5 flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer ${
              activeView === 'orders' ? 'text-orange-600' : 'text-slate-600'
            }`}
          >
            <Package className="w-4.5 h-4.5 shrink-0" />
            <span className="text-[10px] font-semibold leading-tight truncate max-w-full">
              Orders
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('partners')}
            className={`min-w-0 px-0.5 flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer ${
              activeView === 'partners' ? 'text-orange-600' : 'text-slate-600'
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
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'bg-slate-100 text-navy-900'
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
              activeView === 'wishlist' ? 'text-orange-600' : 'text-slate-600'
            }`}
          >
            <div className="relative">
              <Heart className="w-4.5 h-4.5 shrink-0" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[15px] h-3.5 px-1 rounded-full bg-orange-500 text-white text-[9px] font-bold tabular-nums flex items-center justify-center">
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
            <User className="w-4.5 h-4.5 shrink-0" />
            <span className="text-[10px] font-semibold leading-tight truncate max-w-full">
              Profile
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};
