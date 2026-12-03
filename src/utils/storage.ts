import {
  AdminSettings,
  CartItem,
  Order,
  PartnerAccount,
  Product,
  ProductCategory,
  UserProfile,
} from '../types';
import {
  getSmartSizeOptionsForProduct,
  stripExternalStoreNames,
} from './pricing';

const KEYS = {
  PRODUCTS: 'homeshop_products_v1',
  DEMO_PURGED_V2: 'homeshop_demo_purged_v2',
  CART: 'homeshop_cart_v1',
  WISHLIST: 'homeshop_wishlist_v1',
  ORDERS: 'homeshop_orders_v1',
  PROFILE: 'homeshop_profile_v1',
  USER_AUTH: 'homeshop_user_auth_v1',
  ADMIN_SETTINGS: 'homeshop_admin_settings_v1',
  ADMIN_AUTH: 'homeshop_admin_auth_v1',
  PARTNERS: 'homeshop_partners_v1',
  ACTIVE_PARTNER_ID: 'homeshop_active_partner_id_v1',
  RECENT_SEARCHES: 'homeshop_recent_searches_v1',
};

const DEMO_PRODUCT_IDS = new Set([
  'prod-kettle-01',
  'prod-earbuds-02',
  'prod-tote-03',
  'prod-serum-04',
  'prod-watch-05',
  'prod-blender-06',
  'prod-organizer-07',
  'prod-bottle-08',
  'prod-trimmer-09',
  'prod-lamp-10',
  'prod-backpack-11',
  'prod-shoes-12',
  'prod-kids-13',
  'prod-men-14',
  'prod-women-15',
  'prod-jeans-16',
  'prod-shirt-17',
  'prod-nightwear-18',
  'prod-winter-19',
  'prod-kurti-20',
  'prod-artificial-21',
]);

export function getDefaultVariantsForCategory(
  category: Exclude<ProductCategory, 'All'>,
  title = ''
): { sizes: string[]; colors: string[] } {
  const sizes = getSmartSizeOptionsForProduct(category, title);
  switch (category) {
    case 'Kids':
      return {
        sizes,
        colors: ['Tangerine Orange', 'Sky Blue', 'Sunny Yellow', 'Royal Navy'],
      };
    case 'Jeans':
      return {
        sizes,
        colors: ['Indigo Blue', 'Ice Wash', 'Jet Black', 'Charcoal'],
      };
    case 'Men':
    case 'Women':
    case 'Shirt':
    case 'Kurti':
    case 'Night Wear':
    case 'Winter':
      return {
        sizes,
        colors: ['Royal Navy', 'Sunset Orange', 'Emerald', 'Rose Pink'],
      };
    case 'Fashion':
      return {
        sizes,
        colors: ['Sunset Tan', 'Midnight Navy', 'Crimson', 'Ivory'],
      };
    case 'Artificial':
      return {
        sizes,
        colors: ['24K Gold Polish', 'Rose Gold', 'Kundan Ruby', 'Emerald'],
      };
    case 'Grocery':
      return {
        sizes,
        colors: ['Fresh Organic', 'Classic Pack'],
      };
    case 'Mobile & Laptops':
      return {
        sizes,
        colors: ['Midnight Black', 'Titanium Silver', 'Sky Blue', 'Forest Green'],
      };
    case 'Electronics':
      return {
        sizes,
        colors: ['Midnight Navy', 'Fiery Orange', 'Arctic White', 'Graphite'],
      };
    case 'Beauty':
      return {
        sizes,
        colors: ['Amber Glow', 'Vitamin Gold', 'Rose Tint', 'Pure Clear'],
      };
    default:
      return {
        sizes,
        colors: ['Royal Navy', 'Tangerine', 'Emerald Teal', 'Pearl White'],
      };
  }
}

export function ensureFourProductImages(
  primaryUrl: string,
  existingImages?: string[],
  fallbackKey = 'svg:organizer'
): string[] {
  const cleanPrimary = (primaryUrl || '').trim() || fallbackKey;
  const unique: string[] = [];

  const pushUnique = (val: string) => {
    const trimmed = val.trim();
    if (trimmed && !unique.includes(trimmed)) {
      unique.push(trimmed);
    }
  };

  pushUnique(cleanPrimary);
  if (Array.isArray(existingImages)) {
    for (const img of existingImages) {
      if (typeof img === 'string') {
        pushUnique(img);
      }
    }
  }

  // Always guarantee minimum 4 distinct clear views
  if (cleanPrimary.startsWith('svg:')) {
    const baseKey = cleanPrimary.split('#')[0];
    const angles = ['#angle=1', '#angle=2', '#angle=3', '#angle=4'];
    for (const angle of angles) {
      if (unique.length >= 4) break;
      pushUnique(`${baseKey}${angle}`);
    }
  } else {
    const baseFallback = fallbackKey.startsWith('svg:')
      ? fallbackKey.split('#')[0]
      : 'svg:organizer';
    const queryAngles = ['angle=2', 'angle=3', 'angle=4'];
    for (const q of queryAngles) {
      if (unique.length >= 4) break;
      if (cleanPrimary.startsWith('data:')) {
        pushUnique(`${baseFallback}#${q}`);
      } else {
        const sep = cleanPrimary.includes('#') ? '&' : '#';
        pushUnique(`${cleanPrimary}${sep}${q}`);
      }
    }
  }

  return unique.slice(0, Math.max(4, unique.length));
}

export function enrichProduct(product: Product): Product {
  const cleanTitle =
    stripExternalStoreNames(product.title) || `${product.category} Signature Collection`;
  const defaults = getDefaultVariantsForCategory(product.category, cleanTitle);
  const images = ensureFourProductImages(
    product.image_url,
    product.images,
    product.image_url.startsWith('svg:') ? product.image_url : 'svg:organizer'
  );
  const hasGenericOnly =
    !product.sizes ||
    product.sizes.length === 0 ||
    (product.sizes.length === 1 && product.sizes[0] === 'Standard');
  const sizes = hasGenericOnly ? defaults.sizes : product.sizes!;
  const colors =
    product.colors && product.colors.length > 0
      ? product.colors
      : defaults.colors;

  const rawProse =
    product.prose ||
    product.description ||
    `${cleanTitle} is crafted for durable everyday performance, smart design, and verified quality checks.`;
  const cleanProse = stripExternalStoreNames(rawProse);
  const cleanDescription = stripExternalStoreNames(product.description || cleanProse);
  const finalProse =
    cleanProse.length >= 110
      ? cleanProse
      : `${cleanProse} Verified for comfortable fit and lasting durability with 15%–25% Extra Discount by This App, Cash on Delivery, 7 Days Easy Return Policy, Superfast Refund, and 24x7 Customer Support.`;

  return {
    ...product,
    title: cleanTitle,
    description: cleanDescription,
    image_url: images[0] || product.image_url,
    images,
    sizes,
    colors,
    prose: finalProse,
  };
}

export const INITIAL_PRODUCTS: Product[] = [];

export const INITIAL_ORDERS: Order[] = [];

export const DEFAULT_PROFILE: UserProfile = {
  fullName: '',
  mobile: '',
  email: '',
  avatarUrl: '',
  addresses: [],
  bankAccount: null,
  upi: null,
  redeemedThanksCards: 0,
  thanksCardCashouts: [],
};

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  resellerId: 'HS-RES-9217',
  resellerStoreName: 'HomeShop Reseller App',
  markupPercent: 15,
  settlementUpi: {
    upiId: 'homeshop@ybl',
    verified: true,
    linkedAt: '2026-11-25T10:00:00.000Z',
  },
  settlementBank: {
    accountHolderName: 'HomeShop Reseller Hub',
    bankName: 'HDFC Bank',
    accountNumber: '50200041298821',
    ifscCode: 'HDFC0001245',
    linkedAt: '2026-11-25T10:00:00.000Z',
  },
  lastSyncedAt: '2026-12-01T10:00:00.000Z',
  knownOrderIds: ['HS-2026-4812'],
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Handle storage quota gracefully
  }
}

export const storage = {
  loadProducts: (): Product[] => {
    const existing = safeRead<Product[]>(KEYS.PRODUCTS, []);
    const demoPurged = safeRead<boolean>(KEYS.DEMO_PURGED_V2, false);
    if (!demoPurged) {
      const cleaned = existing
        .filter((p) => !DEMO_PRODUCT_IDS.has(p.id))
        .map(enrichProduct);
      safeWrite(KEYS.PRODUCTS, cleaned);
      safeWrite(KEYS.DEMO_PURGED_V2, true);
      // Also clear old demo wishlist & demo profile seed once
      const oldWishlist = safeRead<string[]>(KEYS.WISHLIST, []);
      safeWrite(
        KEYS.WISHLIST,
        oldWishlist.filter((id) => !DEMO_PRODUCT_IDS.has(id))
      );
      const oldProfile = safeRead<UserProfile>(KEYS.PROFILE, DEFAULT_PROFILE);
      if (
        oldProfile.fullName === 'Priya Verma' &&
        oldProfile.mobile === '9811223344'
      ) {
        safeWrite(KEYS.PROFILE, DEFAULT_PROFILE);
      }
      return cleaned;
    }
    return existing.map(enrichProduct);
  },
  saveProducts: (products: Product[]) =>
    safeWrite(KEYS.PRODUCTS, products.map(enrichProduct)),

  loadCart: (): CartItem[] => safeRead<CartItem[]>(KEYS.CART, []),
  saveCart: (cart: CartItem[]) => safeWrite(KEYS.CART, cart),

  loadWishlist: (): string[] => safeRead<string[]>(KEYS.WISHLIST, []),
  saveWishlist: (ids: string[]) => safeWrite(KEYS.WISHLIST, ids),

  loadOrders: (): Order[] => safeRead<Order[]>(KEYS.ORDERS, []),
  saveOrders: (orders: Order[]) => safeWrite(KEYS.ORDERS, orders),

  loadProfile: (): UserProfile => safeRead<UserProfile>(KEYS.PROFILE, DEFAULT_PROFILE),
  saveProfile: (profile: UserProfile) => safeWrite(KEYS.PROFILE, profile),

  loadUserAuth: (): boolean => safeRead<boolean>(KEYS.USER_AUTH, false),
  saveUserAuth: (isLoggedIn: boolean) => safeWrite(KEYS.USER_AUTH, isLoggedIn),

  loadAdminSettings: (): AdminSettings => {
    const stored = safeRead<Partial<AdminSettings>>(
      KEYS.ADMIN_SETTINGS,
      DEFAULT_ADMIN_SETTINGS
    );
    return {
      ...DEFAULT_ADMIN_SETTINGS,
      ...stored,
      resellerId: stored.resellerId || DEFAULT_ADMIN_SETTINGS.resellerId,
      resellerStoreName:
        stored.resellerStoreName || DEFAULT_ADMIN_SETTINGS.resellerStoreName,
    };
  },
  saveAdminSettings: (settings: AdminSettings) =>
    safeWrite(KEYS.ADMIN_SETTINGS, settings),

  loadAdminAuth: (): boolean => safeRead<boolean>(KEYS.ADMIN_AUTH, false),
  saveAdminAuth: (isAuthed: boolean) => safeWrite(KEYS.ADMIN_AUTH, isAuthed),

  loadPartners: (): PartnerAccount[] =>
    safeRead<PartnerAccount[]>(KEYS.PARTNERS, [
      {
        id: 'HS-RES-9217',
        role: 'reseller',
        fullName: 'Amit Kumar',
        businessName: 'HomeShop Official Reseller',
        mobile: '92XXXXXX17',
        city: 'Noida',
        upiId: 'ho****@ybl',
        status: 'Active',
        createdAt: '2026-11-25T10:00:00.000Z',
      },
      {
        id: 'HS-MFG-4105',
        role: 'manufacturer',
        fullName: 'Rajesh Gupta',
        businessName: 'AeroHome Appliances Mfg',
        mobile: '98XXXXXX44',
        city: 'Delhi NCR',
        upiId: 'ae****@icici',
        gstOrBrand: '07AABCA1234F1Z5',
        status: 'Active',
        createdAt: '2026-11-27T09:30:00.000Z',
      },
    ]),
  savePartners: (partners: PartnerAccount[]) =>
    safeWrite(KEYS.PARTNERS, partners),

  loadActivePartnerId: (): string | null =>
    safeRead<string | null>(KEYS.ACTIVE_PARTNER_ID, null),
  saveActivePartnerId: (id: string | null) =>
    safeWrite(KEYS.ACTIVE_PARTNER_ID, id),

  loadRecentSearches: (): string[] =>
    safeRead<string[]>(KEYS.RECENT_SEARCHES, []),
  saveRecentSearches: (terms: string[]) =>
    safeWrite(KEYS.RECENT_SEARCHES, terms.slice(0, 8)),
};
