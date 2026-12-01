import { useEffect, useMemo, useState } from 'react';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminPanel } from './components/AdminPanel';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { Header } from './components/Header';
import { HindiPromoPopup } from './components/HindiPromoPopup';
import { OrdersView } from './components/OrdersView';
import { PartnerPortal } from './components/PartnerPortal';
import {
  FloatingMobileAppIcon,
  OfflineIndicator,
} from './components/PWAInstallBanner';
import { ProfileView } from './components/ProfileView';
import { Storefront } from './components/Storefront';
import {
  AdminSettings,
  AppView,
  CartItem,
  Order,
  OrderStatus,
  PartnerAccount,
  Product,
  UserProfile,
} from './types';
import { storage } from './utils/storage';

export default function App() {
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
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);

  // Sync changes to localStorage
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

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleAddToCart = (productId: string, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId
            ? { ...i, quantity: i.quantity + quantity }
            : i
        );
      }
      return [...prev, { productId, quantity }];
    });
  };

  const handleBuyNow = (productId: string, quantity = 1) => {
    handleAddToCart(productId, quantity);
    setIsCartOpen(true);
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

  const handlePlaceOrder = (order: Order) => {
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
    setCart([]);
  };

  const handleSyncLatestItems = () => {
    const freshProducts = storage.loadProducts();
    const freshSettings = storage.loadAdminSettings();
    setProducts(freshProducts);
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

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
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
        wishlistCount={wishlistIds.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAdmin={handleOpenAdmin}
        isAdminAuthed={isAdminAuthed}
        profile={profile}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-6">
        {activeView === 'store' && (
          <Storefront
            products={products}
            markupPercent={adminSettings.markupPercent}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onSyncLatestItems={handleSyncLatestItems}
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
            onViewOrders={() => setActiveView('orders')}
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

      <footer className="hidden lg:block border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <img
              src="/icon.svg"
              alt="HomeShop"
              className="w-7 h-7 rounded-lg object-cover shadow-xs"
            />
            <span className="font-bold text-navy-900">HomeShop</span>
            <span aria-hidden="true">·</span>
            <span>Har Kharidi Par Bachat, Har Ghar Ki Muskurahat</span>
          </div>
          <div className="flex items-center gap-5 font-medium">
            <button
              type="button"
              onClick={() => setActiveView('store')}
              className="hover:text-navy-900 cursor-pointer"
            >
              Storefront
            </button>
            <button
              type="button"
              onClick={() => setActiveView('orders')}
              className="hover:text-navy-900 cursor-pointer"
            >
              Track Orders
            </button>
            <button
              type="button"
              onClick={() => setActiveView('partners')}
              className="hover:text-navy-900 cursor-pointer"
            >
              Become Reseller / Manufacturer
            </button>
            <button
              type="button"
              onClick={() => setActiveView('profile')}
              className="hover:text-navy-900 cursor-pointer"
            >
              Refunds & UPI
            </button>
          </div>
        </div>
      </footer>

      <CartCheckoutDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        products={products}
        markupPercent={adminSettings.markupPercent}
        profile={profile}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
        onViewOrders={() => setActiveView('orders')}
      />

      <AdminLoginModal
        isOpen={isAdminLoginOpen}
        onClose={() => setIsAdminLoginOpen(false)}
        onSuccess={handleAdminLoginSuccess}
      />

      <FloatingMobileAppIcon onGoHome={() => setActiveView('store')} />
      <OfflineIndicator />
      <HindiPromoPopup />
    </div>
  );
}
