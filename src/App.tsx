import { useEffect, useMemo, useState } from 'react';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminPanel } from './components/AdminPanel';
import {
  BuyNowRequest,
  CartCheckoutDrawer,
} from './components/CartCheckoutDrawer';
import { FireworksCongratulationModal } from './components/FireworksCongratulationModal';
import { Header } from './components/Header';
import { HindiPromoPopup } from './components/HindiPromoPopup';
import { OrdersView } from './components/OrdersView';
import { PartnerPortal } from './components/PartnerPortal';
import { OfflineIndicator } from './components/PWAInstallBanner';
import { ProfileView } from './components/ProfileView';
import { ReferAndEarnModal } from './components/ReferAndEarnModal';
import { Storefront } from './components/Storefront';
import { ThanksCardModal } from './components/ThanksCardModal';
import { UserLoginScreen } from './components/UserLoginScreen';
import {
  AdminSettings,
  AppView,
  CartItem,
  DeliveryAddress,
  Order,
  OrderStatus,
  PartnerAccount,
  Product,
  UserProfile,
} from './types';
import { calculateThanksCardWallet } from './utils/pricing';
import { storage } from './utils/storage';

export default function App() {
  const [isUserLoggedIn, setIsUserLoggedIn] = useState<boolean>(() =>
    storage.loadUserAuth()
  );
  const [activeView, setActiveView] = useState<AppView>('store');
  const [products, setProducts] = useState<Product[]>(() => storage.loadProducts());
  const [cart, setCart] = useState<CartItem[]>(() => storage.loadCart());
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    storage.loadWishlist()
  );
  const [orders, setOrders] = useState<Order[]>(() => storage.loadOrders());
  const [profile, setProfile] = useState<UserProfile>(() => storage.loadProfile());
  const [adminSettings, setAdminSettings] = useState<AdminSettings>(() =>
    storage.loadAdminSettings()
  );
  const [isAdminAuthed, setIsAdminAuthed] = useState<boolean>(() =>
    storage.loadAdminAuth()
  );
  const [rememberAdmin, setRememberAdmin] = useState<boolean>(() =>
    storage.loadAdminAuth()
  );
  const [partners, setPartners] = useState<PartnerAccount[]>(() =>
    storage.loadPartners()
  );
  const [activePartnerId, setActivePartnerId] = useState<string | null>(() =>
    storage.loadActivePartnerId()
  );

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [buyNowRequest, setBuyNowRequest] = useState<BuyNowRequest | null>(
    null
  );
  const [celebratedOrder, setCelebratedOrder] = useState<Order | null>(null);
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);
  const [isReferOpen, setIsReferOpen] = useState(false);
  const [isThanksCardOpen, setIsThanksCardOpen] = useState(false);
  const [isScrolledCompact, setIsScrolledCompact] = useState(false);

  // Collapse header bar & bottom icons (leaving ONLY floating App Logo + HomeShop text) while scrolling products, restore at top or bottom
  useEffect(() => {
    const updateScrollState = () => {
      const browseActive = activeView === 'store' || activeView === 'wishlist';
      if (!browseActive || !isUserLoggedIn) {
        setIsScrolledCompact(false);
        return;
      }
      const docHeight = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight
      );
      const winHeight = window.innerHeight;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const scrollableDistance = docHeight - winHeight;
      const atTop = y <= 14;
      const atBottom = scrollableDistance > 80 && y + winHeight >= docHeight - 36;
      setIsScrolledCompact(scrollableDistance > 80 && !atTop && !atBottom);
    };

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);
    return () => {
      window.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [activeView, isUserLoggedIn, products.length]);

  // Sync changes to localStorage
  useEffect(() => {
    storage.saveUserAuth(isUserLoggedIn);
  }, [isUserLoggedIn]);

  useEffect(() => {
    storage.saveProducts(products);
  }, [products]);

  useEffect(() => {
    storage.saveCart(cart);
  }, [cart]);

  useEffect(() => {
    storage.saveWishlist(wishlistIds);
  }, [wishlistIds]);

  useEffect(() => {
    storage.saveOrders(orders);
  }, [orders]);

  useEffect(() => {
    storage.saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    storage.saveAdminSettings(adminSettings);
  }, [adminSettings]);

  useEffect(() => {
    storage.saveAdminAuth(isAdminAuthed && rememberAdmin);
  }, [isAdminAuthed, rememberAdmin]);

  useEffect(() => {
    storage.savePartners(partners);
  }, [partners]);

  useEffect(() => {
    storage.saveActivePartnerId(activePartnerId);
  }, [activePartnerId]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const thanksCardWallet = useMemo(
    () => calculateThanksCardWallet(orders, profile),
    [orders, profile]
  );

  const handleUserLoginComplete = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
    setIsUserLoggedIn(true);
    setActiveView('store');
  };

  const handleUserLogout = () => {
    setIsUserLoggedIn(false);
    setActiveView('store');
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleAddToCart = (
    productId: string,
    quantity = 1,
    selectedSize?: string,
    selectedColor?: string
  ) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId
            ? {
                ...i,
                quantity: i.quantity + quantity,
                selectedSize: selectedSize || i.selectedSize,
                selectedColor: selectedColor || i.selectedColor,
              }
            : i
        );
      }
      return [...prev, { productId, quantity, selectedSize, selectedColor }];
    });
  };

  const handleBuyNow = (
    productId: string,
    quantity = 1,
    selectedSize?: string,
    selectedColor?: string
  ) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId
            ? {
                ...i,
                quantity: Math.max(quantity, i.quantity),
                selectedSize: selectedSize || i.selectedSize,
                selectedColor: selectedColor || i.selectedColor,
              }
            : i
        );
      }
      return [...prev, { productId, quantity, selectedSize, selectedColor }];
    });
    setBuyNowRequest({
      productId,
      quantity,
      selectedSize,
      selectedColor,
      nonce: Date.now(),
    });
    setIsCartOpen(true);
  };

  const handleUpdateCartItem = (
    productId: string,
    patch: Partial<CartItem>
  ) => {
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, ...patch } : item
      )
    );
  };

  const handleUpdateCartQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: qty } : i))
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  const handlePlaceOrder = (order: Order, savedNewAddress?: DeliveryAddress) => {
    const orderWithReseller: Order = {
      ...order,
      reseller_id: adminSettings.resellerId,
    };
    setOrders((prev) => [orderWithReseller, ...prev]);
    setProducts((prev) =>
      prev.map((prod) => {
        const ordered = order.items.find((i) => i.productId === prod.id);
        if (!ordered) return prod;
        return {
          ...prod,
          stock_quantity: Math.max(0, prod.stock_quantity - ordered.quantity),
        };
      })
    );
    if (savedNewAddress) {
      setProfile((prev) => ({
        ...prev,
        addresses: [savedNewAddress, ...prev.addresses],
      }));
    }
    setCart([]);
    setBuyNowRequest(null);
    setCelebratedOrder(orderWithReseller);
  };

  const handleSyncLatestItems = () => {
    const freshProducts = storage.loadProducts();
    const freshOrders = storage.loadOrders();
    const freshSettings = storage.loadAdminSettings();
    setProducts(freshProducts);
    setOrders(freshOrders);
    setAdminSettings(freshSettings);
  };

  const handleOpenAdmin = () => {
    if (isAdminAuthed) {
      setActiveView('admin');
    } else {
      setIsAdminLoginOpen(true);
    }
  };

  const handleAdminLoginSuccess = (rememberSession: boolean) => {
    setRememberAdmin(rememberSession);
    setIsAdminAuthed(true);
    setIsAdminLoginOpen(false);
    setActiveView('admin');
  };

  const handleAdminLogout = () => {
    setRememberAdmin(false);
    setIsAdminAuthed(false);
    setActiveView('store');
  };

  const handleAddProduct = (product: Product) => {
    setProducts((prev) => [product, ...prev]);
  };

  const handleBulkAddProducts = (newItems: Product[]) => {
    setProducts((prev) => [...newItems, ...prev]);
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status, is_new_for_admin: false } : o
      )
    );
  };

  const handleSyncOrders = (
    syncedOrders: Order[],
    syncedAt: string,
    knownIds: string[]
  ) => {
    setOrders(syncedOrders);
    setAdminSettings((prev) => ({
      ...prev,
      lastSyncedAt: syncedAt,
      knownOrderIds: knownIds,
    }));
  };

  const handleCreatePartner = (partner: PartnerAccount) => {
    setPartners((prev) => [partner, ...prev]);
    setActivePartnerId(partner.id);
  };

  const handleDeletePartner = (partnerId: string) => {
    setPartners((prev) => prev.filter((p) => p.id !== partnerId));
    if (activePartnerId === partnerId) {
      setActivePartnerId(null);
    }
  };

  // Show Login-First Screen with Profile Picture before Storefront Products
  if (!isUserLoggedIn) {
    return (
      <UserLoginScreen
        initialProfile={profile}
        onLoginComplete={handleUserLoginComplete}
      />
    );
  }

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-clip flex flex-col text-slate-900">
      <Header
        activeView={activeView}
        onNavigate={(view) => {
          if (view === 'admin' && !isAdminAuthed) {
            setIsAdminLoginOpen(true);
            return;
          }
          setActiveView(view);
        }}
        cartCount={cartCount}
        orderCount={orders.length}
        wishlistCount={wishlistIds.length}
        availableThanksCards={thanksCardWallet.available}
        onOpenCart={() => {
          setBuyNowRequest(null);
          setIsCartOpen(true);
        }}
        onOpenAdmin={handleOpenAdmin}
        onOpenRefer={() => setIsReferOpen(true)}
        onOpenThanksCards={() => setIsThanksCardOpen(true)}
        onSyncAll={handleSyncLatestItems}
        isAdminAuthed={isAdminAuthed}
        isCompactScroll={isScrolledCompact}
        profile={profile}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-2 sm:px-5 pt-36 sm:pt-38 lg:pt-28 min-w-0">
        {activeView === 'store' && (
          <Storefront
            products={products}
            markupPercent={adminSettings.markupPercent}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onSyncLatestItems={handleSyncLatestItems}
            onOpenAdmin={handleOpenAdmin}
            onOpenPartners={() => setActiveView('partners')}
          />
        )}

        {activeView === 'wishlist' && (
          <Storefront
            products={products}
            markupPercent={adminSettings.markupPercent}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onSyncLatestItems={handleSyncLatestItems}
            wishlistOnly
            onBackToStore={() => setActiveView('store')}
            onOpenAdmin={handleOpenAdmin}
            onOpenPartners={() => setActiveView('partners')}
          />
        )}

        {activeView === 'orders' && (
          <OrdersView
            orders={orders}
            onExploreStore={() => setActiveView('store')}
          />
        )}

        {activeView === 'profile' && (
          <ProfileView
            profile={profile}
            onUpdateProfile={setProfile}
            resellerId={adminSettings.resellerId}
            resellerStoreName={adminSettings.resellerStoreName}
            orderCount={orders.length}
            availableThanksCards={thanksCardWallet.available}
            onOpenThanksCards={() => setIsThanksCardOpen(true)}
            onViewOrders={() => setActiveView('orders')}
            onLogout={handleUserLogout}
          />
        )}

        {activeView === 'partners' && (
          <PartnerPortal
            partners={partners}
            activePartnerId={activePartnerId}
            products={products}
            orders={orders}
            markupPercent={adminSettings.markupPercent}
            onSelectPartner={setActivePartnerId}
            onCreatePartner={handleCreatePartner}
            onPublishProduct={handleAddProduct}
            onDeleteProduct={handleDeleteProduct}
            onBackToStore={() => setActiveView('store')}
          />
        )}

        {activeView === 'admin' && isAdminAuthed && (
          <AdminPanel
            products={products}
            orders={orders}
            partners={partners}
            settings={adminSettings}
            onAddProduct={handleAddProduct}
            onBulkAddProducts={handleBulkAddProducts}
            onDeleteProduct={handleDeleteProduct}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onSyncOrders={handleSyncOrders}
            onSyncItems={handleSyncLatestItems}
            onUpdateSettings={setAdminSettings}
            onDeletePartner={handleDeletePartner}
            onLogout={handleAdminLogout}
            onBackToStore={() => setActiveView('store')}
          />
        )}
      </main>

      <footer className="border-t-2 border-orange-200 bg-gradient-to-br from-navy-950 via-navy-900 to-indigo-950 text-white mt-6 pb-20 lg:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/icon.svg"
                alt="HomeShop"
                className="w-9 h-9 rounded-xl object-cover shadow-xs ring-2 ring-amber-300 shrink-0"
              />
              <div>
                <span className="font-black text-base text-white">HomeShop</span>
                <p className="text-[11px] font-black bg-gradient-to-r from-emerald-300 via-amber-300 to-rose-300 bg-clip-text text-transparent">
                  Har Kharidi Par Bachat, Har Ghar Ki Muskurahat
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-200">
              <button
                type="button"
                onClick={() => setActiveView('store')}
                className="hover:text-amber-300 cursor-pointer"
              >
                Storefront
              </button>
              <button
                type="button"
                onClick={() => setActiveView('orders')}
                className="hover:text-amber-300 cursor-pointer"
              >
                Track Orders
              </button>
              <button
                type="button"
                onClick={() => setActiveView('partners')}
                className="hover:text-amber-300 cursor-pointer"
              >
                Become Reseller / Manufacturer
              </button>
              <button
                type="button"
                onClick={() => setActiveView('profile')}
                className="hover:text-amber-300 cursor-pointer"
              >
                Refunds &amp; UPI
              </button>
            </div>
          </div>

          {/* Contact Us Block at the very bottom */}
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                Contact Us
              </p>
              <p className="text-sm font-black text-white">Amit Kr. Yadav</p>
              <p className="text-slate-200 font-medium leading-relaxed">
                Village Ghongheya, Near Durga Mandir, Benipur, Darbhanga, Bihar, India
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                Business Inquiry Email
              </p>
              <a
                href="mailto:amitjiydv4sindia@gmail.com"
                className="inline-block text-xs sm:text-sm font-black text-emerald-300 hover:text-amber-200 underline break-all"
              >
                amitjiydv4sindia@gmail.com
              </a>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                Customer Service (24x7 Support)
              </p>
              <a
                href="tel:+919241287617"
                className="inline-block text-sm sm:text-base font-black text-yellow-300 hover:text-white tracking-wide tabular-nums"
              >
                9241287617
              </a>
            </div>
          </div>
        </div>
      </footer>

      <CartCheckoutDrawer
        isOpen={isCartOpen}
        onClose={() => {
          setIsCartOpen(false);
          setBuyNowRequest(null);
        }}
        cart={cart}
        products={products}
        markupPercent={adminSettings.markupPercent}
        profile={profile}
        buyNowRequest={buyNowRequest}
        onUpdateQty={handleUpdateCartQty}
        onUpdateCartItem={handleUpdateCartItem}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
        onViewOrders={() => setActiveView('orders')}
      />

      <FireworksCongratulationModal
        order={celebratedOrder}
        onClose={() => setCelebratedOrder(null)}
        onTrackOrder={() => setActiveView('orders')}
      />

      <AdminLoginModal
        isOpen={isAdminLoginOpen}
        onClose={() => setIsAdminLoginOpen(false)}
        onSuccess={handleAdminLoginSuccess}
      />

      <ReferAndEarnModal
        isOpen={isReferOpen}
        onClose={() => setIsReferOpen(false)}
        profile={profile}
        availableThanksCards={thanksCardWallet.available}
        onOpenThanksCardModal={() => setIsThanksCardOpen(true)}
      />

      <ThanksCardModal
        isOpen={isThanksCardOpen}
        onClose={() => setIsThanksCardOpen(false)}
        orders={orders}
        profile={profile}
        onUpdateProfile={setProfile}
        onGoToProfile={() => setActiveView('profile')}
        onExploreStore={() => setActiveView('store')}
      />

      <OfflineIndicator />
      <HindiPromoPopup />
    </div>
  );
}
