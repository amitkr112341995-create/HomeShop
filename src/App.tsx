import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LogOut, ShieldAlert } from 'lucide-react';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminPanel } from './components/AdminPanel';
import {
  BuyNowRequest,
  CartCheckoutDrawer,
} from './components/CartCheckoutDrawer';
import { EarnKaroModal } from './components/EarnKaroModal';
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

const ADMIN_ALLOWED_MOBILE = '9241287617';

const isAdminPhoneMatch = (mobile?: string): boolean =>
  (mobile || '').replace(/\D/g, '').slice(-10) === ADMIN_ALLOWED_MOBILE;

interface StoreSyncResponse {
  ok?: boolean;
  unchanged?: boolean;
  catalogVersion?: number;
  products?: Product[];
  orders?: Order[];
  settings?: AdminSettings | null;
}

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
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isThreeDotOpen, setIsThreeDotOpen] = useState(false);
  const [isSyncingCatalog, setIsSyncingCatalog] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginPromptMessage, setLoginPromptMessage] = useState('');
  const [loginSessionNonce, setLoginSessionNonce] = useState(0);
  const [isEarnKaroOpen, setIsEarnKaroOpen] = useState(false);
  const [sewaPopupKey, setSewaPopupKey] = useState(0);

  const [wasLoggedOut, setWasLoggedOut] = useState<boolean>(() => {
    try {
      return localStorage.getItem('homeshop_exited_session_v1') === 'true';
    } catch {
      return false;
    }
  });

  const isAdminMobile = useMemo(
    () => isUserLoggedIn && isAdminPhoneMatch(profile.mobile),
    [isUserLoggedIn, profile.mobile]
  );

  type PendingPostLoginAction =
    | {
        type: 'buyNow';
        productId: string;
        quantity: number;
        selectedSize?: string;
        selectedColor?: string;
      }
    | { type: 'openCartCheckout' }
    | { type: 'view'; view: AppView }
    | { type: 'refer' }
    | { type: 'thanks' };

  const pendingPostLoginRef = useRef<PendingPostLoginAction | null>(null);
  const catalogVersionRef = useRef<number>(0);
  const syncInFlightRef = useRef<boolean>(false);
  const productsRef = useRef<Product[]>(products);
  productsRef.current = products;

  const sewaLoginShownRef = useRef<boolean>(false);
  const sewaOrderShownRef = useRef<boolean>(false);
  const viewHistoryRef = useRef<AppView[]>(['store']);

  // Restrict Admin access strictly to ADMIN_ALLOWED_MOBILE (9241287617)
  useEffect(() => {
    if (!isAdminMobile) {
      if (isAdminAuthed) setIsAdminAuthed(false);
      if (rememberAdmin) setRememberAdmin(false);
      if (isAdminLoginOpen) setIsAdminLoginOpen(false);
      if (isEarnKaroOpen) setIsEarnKaroOpen(false);
      if (activeView === 'admin') {
        viewHistoryRef.current = ['store'];
        setActiveView('store');
      }
    }
  }, [isAdminMobile, isAdminAuthed, rememberAdmin, isAdminLoginOpen, isEarnKaroOpen, activeView]);

  const requireLoginFor = useCallback(
    (action: PendingPostLoginAction | null, message: string) => {
      pendingPostLoginRef.current = action;
      setLoginPromptMessage(message);
      setIsThreeDotOpen(false);
      setIsCartOpen(false);
      try {
        window.history.pushState({ hsLogin: Date.now() }, '', window.location.href);
      } catch {
        // ignore
      }
      setIsLoginModalOpen(true);
    },
    []
  );

  const navigateWithHistory = useCallback(
    (nextView: AppView) => {
      if (nextView === 'admin' && !isAdminMobile) {
        return;
      }
      if (
        !isUserLoggedIn &&
        (nextView === 'orders' || nextView === 'profile' || nextView === 'partners')
      ) {
        requireLoginFor(
          { type: 'view', view: nextView },
          'Aapke orders, profile aur rewards dekhne ke liye OTP Login karein!'
        );
        return;
      }
      setIsThreeDotOpen(false);
      setActiveView((prev) => {
        if (prev !== nextView) {
          viewHistoryRef.current = [...viewHistoryRef.current.slice(-12), nextView];
          try {
            window.history.pushState({ hsView: nextView, ts: Date.now() }, '', window.location.href);
          } catch {
            // ignore
          }
        }
        return nextView;
      });
    },
    [isAdminMobile, isUserLoggedIn, requireLoginFor]
  );

  // Live Multi-Device Catalog & Orders Sync against Express Backend DB
  const syncWithServer = useCallback(async (forceFull = false) => {
    if (syncInFlightRef.current && !forceFull) return;
    syncInFlightRef.current = true;
    try {
      if (forceFull) setIsSyncingCatalog(true);
      const sinceParam =
        !forceFull && catalogVersionRef.current > 0
          ? `?since=${catalogVersionRef.current}`
          : '';
      const resp = await fetch(`/api/store-sync${sinceParam}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as StoreSyncResponse;
      if (data.unchanged) return;

      const serverVersion = Number(data.catalogVersion || 0);
      const serverProducts = Array.isArray(data.products) ? data.products : [];
      const hadLocalBeforeFirstSync =
        catalogVersionRef.current === 0 && productsRef.current.length > 0;

      if (serverProducts.length === 0 && hadLocalBeforeFirstSync) {
        // Seed backend once with existing local products on initial clean server start
        try {
          const seedResp = await fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ products: productsRef.current }),
          });
          if (seedResp.ok) {
            const seedData = (await seedResp.json()) as StoreSyncResponse;
            if (seedData.catalogVersion) {
              catalogVersionRef.current = seedData.catalogVersion;
            }
          }
        } catch {
          // ignore transient seed error
        }
      } else if (serverVersion === 0 || serverVersion >= catalogVersionRef.current) {
        if (serverVersion > 0) {
          catalogVersionRef.current = serverVersion;
        }
        setProducts(serverProducts);
      }

      if (Array.isArray(data.orders) && data.orders.length > 0) {
        const serverOrders = data.orders;
        setOrders((prev) => {
          const map = new Map<string, Order>();
          for (const localOrder of prev) {
            map.set(localOrder.id, localOrder);
          }
          for (const remoteOrder of serverOrders) {
            map.set(remoteOrder.id, remoteOrder);
          }
          return Array.from(map.values()).sort((a, b) =>
            String(b.created_at || '').localeCompare(String(a.created_at || ''))
          );
        });
      }

      if (data.settings) {
        const syncedSettings = data.settings;
        setAdminSettings((prev) => ({
          ...prev,
          ...syncedSettings,
        }));
      }
    } catch {
      // Offline or unreachable — keep localStorage state cleanly
    } finally {
      syncInFlightRef.current = false;
      if (forceFull) {
        window.setTimeout(() => setIsSyncingCatalog(false), 300);
      }
    }
  }, []);

  // Auto-sync on mount, every 3.5s while logged in, on tab focus, and on network reconnect
  useEffect(() => {
    void syncWithServer(true);
  }, [syncWithServer]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void syncWithServer(false);
    }, 3500);

    const handleWakeSync = () => {
      if (document.visibilityState !== 'hidden') {
        void syncWithServer(false);
      }
    };

    window.addEventListener('focus', handleWakeSync);
    window.addEventListener('online', handleWakeSync);
    document.addEventListener('visibilitychange', handleWakeSync);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', handleWakeSync);
      window.removeEventListener('online', handleWakeSync);
      document.removeEventListener('visibilitychange', handleWakeSync);
    };
  }, [syncWithServer]);

  // Ref snapshot for rock-solid 1-step mobile/hardware Back navigation
  const navSnapshotRef = useRef({
    activeView,
    isCartOpen,
    celebratedOrder,
    isAdminLoginOpen,
    isEarnKaroOpen,
    isReferOpen,
    isThanksCardOpen,
    isProductModalOpen,
    isExitConfirmOpen,
    isThreeDotOpen,
    isLoginModalOpen,
  });
  navSnapshotRef.current = {
    activeView,
    isCartOpen,
    celebratedOrder,
    isAdminLoginOpen,
    isEarnKaroOpen,
    isReferOpen,
    isThanksCardOpen,
    isProductModalOpen,
    isExitConfirmOpen,
    isThreeDotOpen,
    isLoginModalOpen,
  };

  useEffect(() => {
    try {
      window.history.pushState({ hsRoot: true }, '', window.location.href);
    } catch {
      // ignore
    }

    const handlePopState = () => {
      const snap = navSnapshotRef.current;

      if (snap.isThreeDotOpen) {
        setIsThreeDotOpen(false);
      } else if (snap.isExitConfirmOpen) {
        setIsExitConfirmOpen(false);
      } else if (snap.isLoginModalOpen) {
        setIsLoginModalOpen(false);
        pendingPostLoginRef.current = null;
      } else if (snap.isEarnKaroOpen) {
        setIsEarnKaroOpen(false);
      } else if (snap.celebratedOrder) {
        setCelebratedOrder(null);
      } else if (snap.isCartOpen) {
        // Ask CartCheckoutDrawer to step back 1 wizard step (or close if at step 1)
        window.dispatchEvent(new CustomEvent('homeshop:cart-back-step'));
      } else if (snap.isAdminLoginOpen) {
        setIsAdminLoginOpen(false);
      } else if (snap.isReferOpen) {
        setIsReferOpen(false);
      } else if (snap.isThanksCardOpen) {
        setIsThanksCardOpen(false);
      } else if (snap.isProductModalOpen) {
        window.dispatchEvent(new CustomEvent('homeshop:close-product-modal'));
        setIsProductModalOpen(false);
      } else if (viewHistoryRef.current.length > 1) {
        viewHistoryRef.current = viewHistoryRef.current.slice(0, -1);
        const prevView =
          viewHistoryRef.current[viewHistoryRef.current.length - 1] || 'store';
        setActiveView(prevView);
      } else if (snap.activeView !== 'store') {
        viewHistoryRef.current = ['store'];
        setActiveView('store');
      } else {
        setIsExitConfirmOpen(true);
      }

      try {
        window.history.pushState({ hsGuard: Date.now() }, '', window.location.href);
      } catch {
        // ignore
      }
    };

    const handlePushGuard = () => {
      try {
        window.history.pushState({ hsStep: Date.now() }, '', window.location.href);
      } catch {
        // ignore
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('homeshop:push-back-guard', handlePushGuard);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('homeshop:push-back-guard', handlePushGuard);
    };
  }, []);

  // Persist changes to localStorage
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
    storage.saveAdminAuth(isAdminAuthed && rememberAdmin && isAdminMobile);
  }, [isAdminAuthed, rememberAdmin, isAdminMobile]);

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

  const openBuyNowCheckout = (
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
    try {
      window.history.pushState({ hsCart: Date.now() }, '', window.location.href);
    } catch {
      // ignore
    }
    setIsCartOpen(true);
  };

  const handleUserLoginComplete = (updatedProfile: UserProfile) => {
    const allowedAdmin = isAdminPhoneMatch(updatedProfile.mobile);
    if (!allowedAdmin) {
      setIsAdminAuthed(false);
      setRememberAdmin(false);
    }
    setProfile(updatedProfile);
    setIsUserLoggedIn(true);
    setIsLoginModalOpen(false);
    setLoginPromptMessage('');
    try {
      localStorage.removeItem('homeshop_exited_session_v1');
    } catch {
      // ignore
    }
    setWasLoggedOut(false);

    // Show "Ek baar sewa ka mauka" once on login
    if (!sewaLoginShownRef.current) {
      sewaLoginShownRef.current = true;
      setSewaPopupKey((k) => k + 1);
    }

    const pending = pendingPostLoginRef.current;
    pendingPostLoginRef.current = null;

    if (pending?.type === 'buyNow') {
      openBuyNowCheckout(
        pending.productId,
        pending.quantity,
        pending.selectedSize,
        pending.selectedColor
      );
      return;
    }
    if (pending?.type === 'openCartCheckout') {
      setIsCartOpen(true);
      return;
    }
    if (pending?.type === 'refer') {
      setIsReferOpen(true);
      return;
    }
    if (pending?.type === 'thanks') {
      setIsThanksCardOpen(true);
      return;
    }
    if (pending?.type === 'view') {
      const target = pending.view;
      if (target !== 'admin' || allowedAdmin) {
        setActiveView(target);
        viewHistoryRef.current = ['store', target];
        return;
      }
    }

    setActiveView('store');
    viewHistoryRef.current = ['store'];
  };

  const handleUserLogout = () => {
    try {
      localStorage.setItem('homeshop_exited_session_v1', 'true');
    } catch {
      // ignore
    }
    setIsThreeDotOpen(false);
    setWasLoggedOut(true);
    setIsExitConfirmOpen(false);
    setIsEarnKaroOpen(false);
    setIsUserLoggedIn(false);
    setIsAdminAuthed(false);
    setRememberAdmin(false);
    pendingPostLoginRef.current = null;
    sewaLoginShownRef.current = false;
    sewaOrderShownRef.current = false;
    setActiveView('store');
    viewHistoryRef.current = ['store'];
    setLoginSessionNonce((n) => n + 1);
    setLoginPromptMessage(
      'Aap logout ho chuke hain — dobara login ke liye fresh OTP verify karein!'
    );
    setIsLoginModalOpen(true);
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
    if (!isUserLoggedIn) {
      handleAddToCart(productId, quantity, selectedSize, selectedColor);
      requireLoginFor(
        {
          type: 'buyNow',
          productId,
          quantity,
          selectedSize,
          selectedColor,
        },
        'Is product ko order karne ke liye apna quick OTP Login complete karein — checkout turant khul jayega!'
      );
      return;
    }
    openBuyNowCheckout(productId, quantity, selectedSize, selectedColor);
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

    // Show "Ek baar sewa ka mauka" once after final Buy Now / Order placement, then never again
    if (!sewaOrderShownRef.current) {
      sewaOrderShownRef.current = true;
      setSewaPopupKey((k) => k + 1);
    }

    // Push order to shared backend DB so Admin sees it across devices
    void fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order: orderWithReseller }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((res: StoreSyncResponse | null) => {
        if (res?.catalogVersion) {
          catalogVersionRef.current = res.catalogVersion;
        }
      })
      .catch(() => {
        // ignore network hiccup
      });
  };

  const handleEarnKaroDirectOrder = (order: Order) => {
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

    void fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order: orderWithReseller }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((res: StoreSyncResponse | null) => {
        if (res?.catalogVersion) {
          catalogVersionRef.current = res.catalogVersion;
        }
      })
      .catch(() => {
        // ignore
      });
  };

  const handleSyncLatestItems = () => {
    void syncWithServer(true);
  };

  const handleOpenAdmin = () => {
    if (!isAdminMobile) return;
    if (isAdminAuthed) {
      navigateWithHistory('admin');
    } else {
      setIsAdminLoginOpen(true);
    }
  };

  const handleAdminLoginSuccess = (rememberSession: boolean) => {
    if (!isAdminMobile) return;
    setRememberAdmin(rememberSession);
    setIsAdminAuthed(true);
    setIsAdminLoginOpen(false);
    navigateWithHistory('admin');
  };

  const handleAdminLogout = () => {
    setRememberAdmin(false);
    setIsAdminAuthed(false);
    navigateWithHistory('store');
  };

  const handleAddProduct = (product: Product) => {
    setProducts((prev) => [product, ...prev]);
    void fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((res: StoreSyncResponse | null) => {
        if (res?.catalogVersion) {
          catalogVersionRef.current = res.catalogVersion;
        }
      })
      .catch(() => {
        // ignore
      });
  };

  const handleBulkAddProducts = (newItems: Product[]) => {
    setProducts((prev) => [...newItems, ...prev]);
    void fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ products: newItems }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((res: StoreSyncResponse | null) => {
        if (res?.catalogVersion) {
          catalogVersionRef.current = res.catalogVersion;
        }
      })
      .catch(() => {
        // ignore
      });
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    void fetch(`/api/products/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((res: StoreSyncResponse | null) => {
        if (res?.catalogVersion) {
          catalogVersionRef.current = res.catalogVersion;
        }
      })
      .catch(() => {
        // ignore
      });
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status, is_new_for_admin: false } : o
      )
    );
    void fetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((res: StoreSyncResponse | null) => {
        if (res?.catalogVersion) {
          catalogVersionRef.current = res.catalogVersion;
        }
      })
      .catch(() => {
        // ignore
      });
  };

  const handleUpdateAdminSettings = (nextSettings: AdminSettings) => {
    setAdminSettings(nextSettings);
    void fetch('/api/admin-settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings: nextSettings }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((res: StoreSyncResponse | null) => {
        if (res?.catalogVersion) {
          catalogVersionRef.current = res.catalogVersion;
        }
      })
      .catch(() => {
        // ignore
      });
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
    void syncWithServer(true);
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

  const visibleTrendingForModal = [...products]
    .filter((item) => item.stock_quantity > 0)
    .sort((a, b) => (b.reviews_count || 0) - (a.reviews_count || 0))
    .slice(0, 6);

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-clip flex flex-col text-slate-900">
      <Header
        activeView={activeView}
        onNavigate={(view) => {
          if (view === 'admin') {
            handleOpenAdmin();
            return;
          }
          navigateWithHistory(view);
        }}
        cartCount={cartCount}
        orderCount={orders.length}
        wishlistCount={wishlistIds.length}
        availableThanksCards={thanksCardWallet.available}
        onOpenCart={() => {
          setIsThreeDotOpen(false);
          setBuyNowRequest(null);
          setIsCartOpen(true);
        }}
        onOpenAdmin={handleOpenAdmin}
        onOpenEarnKaro={
          isAdminMobile && isAdminAuthed
            ? () => {
                setIsThreeDotOpen(false);
                setIsEarnKaroOpen(true);
              }
            : undefined
        }
        showAdminButton={isAdminMobile}
        onOpenRefer={() => {
          setIsThreeDotOpen(false);
          if (!isUserLoggedIn) {
            requireLoginFor(
              { type: 'refer' },
              'Refer & Earn ₹500 link pane ke liye OTP Login karein!'
            );
            return;
          }
          setIsReferOpen(true);
        }}
        onOpenThanksCards={() => {
          setIsThreeDotOpen(false);
          if (!isUserLoggedIn) {
            requireLoginFor(
              { type: 'thanks' },
              'Apna Thanks Card Wallet dekhne ke liye OTP Login karein!'
            );
            return;
          }
          setIsThanksCardOpen(true);
        }}
        onSyncAll={handleSyncLatestItems}
        isSyncing={isSyncingCatalog}
        isAdminAuthed={isAdminAuthed && isAdminMobile}
        isUserLoggedIn={isUserLoggedIn}
        onOpenLogin={() =>
          requireLoginFor(
            null,
            'Fast order checkout, live tracking aur Thanks Cards pane ke liye OTP Login karein!'
          )
        }
        profile={profile}
        onLogout={handleUserLogout}
        isThreeDotOpen={isThreeDotOpen}
        onToggleThreeDot={() => setIsThreeDotOpen((prev) => !prev)}
        onCloseThreeDot={() => setIsThreeDotOpen(false)}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-2 sm:px-5 pt-[174px] sm:pt-[176px] lg:pt-[150px] min-w-0">
        {activeView === 'store' && (
          <Storefront
            products={products}
            markupPercent={adminSettings.markupPercent}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onSyncLatestItems={handleSyncLatestItems}
            onOpenAdmin={isAdminMobile ? handleOpenAdmin : undefined}
            onOpenPartners={() => navigateWithHistory('partners')}
            onProductModalOpenChange={(isOpen) => {
              setIsProductModalOpen(isOpen);
            }}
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
            onBackToStore={() => navigateWithHistory('store')}
            onOpenAdmin={isAdminMobile ? handleOpenAdmin : undefined}
            onOpenPartners={() => navigateWithHistory('partners')}
            onProductModalOpenChange={(isOpen) => {
              setIsProductModalOpen(isOpen);
            }}
          />
        )}

        {activeView === 'orders' && (
          <OrdersView
            orders={orders}
            onExploreStore={() => navigateWithHistory('store')}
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
            onViewOrders={() => navigateWithHistory('orders')}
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
            onBackToStore={() => navigateWithHistory('store')}
          />
        )}

        {activeView === 'admin' && isAdminMobile && isAdminAuthed && (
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
            onUpdateSettings={handleUpdateAdminSettings}
            onDeletePartner={handleDeletePartner}
            onLogout={handleAdminLogout}
            onBackToStore={() => navigateWithHistory('store')}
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
                onClick={() => navigateWithHistory('store')}
                className="hover:text-amber-300 cursor-pointer"
              >
                Storefront
              </button>
              <button
                type="button"
                onClick={() => navigateWithHistory('orders')}
                className="hover:text-amber-300 cursor-pointer"
              >
                Track Orders
              </button>
              <button
                type="button"
                onClick={() => navigateWithHistory('partners')}
                className="hover:text-amber-300 cursor-pointer"
              >
                Become Reseller / Manufacturer
              </button>
              <button
                type="button"
                onClick={() => navigateWithHistory('profile')}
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
              <p className="text-sm font-black text-white">
                The Meet Multi Business Hub Pvt. Ltd.
              </p>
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
        onViewOrders={() => navigateWithHistory('orders')}
        isUserLoggedIn={isUserLoggedIn}
        onRequireLogin={() =>
          requireLoginFor(
            { type: 'openCartCheckout' },
            'Order place karne ke liye pehle apna quick OTP Login complete karein!'
          )
        }
      />

      {isLoginModalOpen && (
        <UserLoginScreen
          key={`login-session-${loginSessionNonce}`}
          initialProfile={profile}
          onLoginComplete={handleUserLoginComplete}
          wasLoggedOut={wasLoggedOut}
          trendingProducts={
            visibleTrendingForModal.length > 0
              ? visibleTrendingForModal
              : products.slice(0, 6)
          }
          markupPercent={adminSettings.markupPercent}
          promptMessage={loginPromptMessage}
          onClose={() => {
            setIsLoginModalOpen(false);
            pendingPostLoginRef.current = null;
          }}
        />
      )}

      <FireworksCongratulationModal
        order={celebratedOrder}
        onClose={() => setCelebratedOrder(null)}
        onTrackOrder={() => navigateWithHistory('orders')}
      />

      {isAdminMobile && (
        <AdminLoginModal
          isOpen={isAdminLoginOpen}
          onClose={() => setIsAdminLoginOpen(false)}
          onSuccess={handleAdminLoginSuccess}
        />
      )}

      {isAdminMobile && isAdminAuthed && (
        <EarnKaroModal
          isOpen={isEarnKaroOpen}
          onClose={() => setIsEarnKaroOpen(false)}
          products={products}
          orders={orders}
          markupPercent={adminSettings.markupPercent}
          onAddProduct={handleAddProduct}
          onPlaceDirectOrder={handleEarnKaroDirectOrder}
          onUpdateOrderStatus={handleUpdateOrderStatus}
        />
      )}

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
        onGoToProfile={() => navigateWithHistory('profile')}
        onExploreStore={() => navigateWithHistory('store')}
      />

      <OfflineIndicator />
      <HindiPromoPopup triggerKey={sewaPopupKey} />

      {/* Back Button App Exit Confirmation Modal */}
      {isExitConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Exit App Confirmation"
          className="fixed inset-0 z-[70] bg-navy-950/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white border-2 border-orange-300 shadow-2xl p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 text-white flex items-center justify-center mx-auto shadow-md">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-black text-navy-900">
                Kya aap HomeShop se Exit karna chahte hain?
              </h2>
              <p className="text-xs font-medium text-slate-600 leading-relaxed">
                25%–40% Extra Discount by This App aur Thanks Card offers abhi active hain!
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsExitConfirmOpen(false)}
                className="h-11 rounded-xl bg-navy-900 hover:bg-indigo-800 text-white text-xs font-black cursor-pointer"
              >
                Stay in App
              </button>
              <button
                type="button"
                onClick={handleUserLogout}
                className="h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Confirm Exit</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
