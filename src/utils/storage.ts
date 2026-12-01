import {
  AdminSettings,
  CartItem,
  Order,
  PartnerAccount,
  Product,
  UserProfile,
} from '../types';

const KEYS = {
  PRODUCTS: 'homeshop_products_v1',
  CART: 'homeshop_cart_v1',
  WISHLIST: 'homeshop_wishlist_v1',
  ORDERS: 'homeshop_orders_v1',
  PROFILE: 'homeshop_profile_v1',
  ADMIN_SETTINGS: 'homeshop_admin_settings_v1',
  ADMIN_AUTH: 'homeshop_admin_auth_v1',
  PARTNERS: 'homeshop_partners_v1',
  ACTIVE_PARTNER_ID: 'homeshop_active_partner_id_v1',
};

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-kettle-01',
    title: 'AeroBoil 1.8L Stainless Steel Electric Kettle',
    category: 'Home & Kitchen',
    image_url: 'svg:kettle',
    supplier_base_price: 780,
    product_link: 'https://supplier.indiamart.com/item/aeroboil-18l-kettle',
    stock_quantity: 42,
    rating: 4.8,
    reviews_count: 318,
    description:
      'Rapid-boil 1500W concealed heating element with auto shut-off, cool-touch handle, and 360-degree cordless swivel base for everyday tea, coffee, and instant meals.',
    created_at: '2026-11-28T09:00:00.000Z',
  },
  {
    id: 'prod-earbuds-02',
    title: 'PulsePods Pro ANC Wireless Earbuds (40H Playtime)',
    category: 'Electronics',
    image_url: 'svg:earbuds',
    supplier_base_price: 1120,
    product_link: 'https://supplier.meesho.com/wholesale/pulsepods-anc-pro',
    stock_quantity: 29,
    rating: 4.7,
    reviews_count: 540,
    description:
      'Bluetooth 5.3 low-latency wireless earbuds with dual-mic environmental noise cancellation, USB-C fast charging case, and IPX5 sweat resistance.',
    created_at: '2026-11-28T10:15:00.000Z',
  },
  {
    id: 'prod-tote-03',
    title: 'UrbanWeave Structured Vegan Leather Work Tote',
    category: 'Fashion',
    image_url: 'svg:tote',
    supplier_base_price: 920,
    product_link: 'https://glowroad.com/supplier/urbanweave-tote-navy',
    stock_quantity: 18,
    rating: 4.9,
    reviews_count: 204,
    description:
      'Spacious water-resistant vegan leather tote bag with padded 14-inch laptop sleeve, zippered organizer pocket, and reinforced shoulder straps.',
    created_at: '2026-11-29T08:30:00.000Z',
  },
  {
    id: 'prod-serum-04',
    title: 'GlowDrop 10% Vitamin C + Niacinamide Facial Serum',
    category: 'Beauty',
    image_url: 'svg:serum',
    supplier_base_price: 360,
    product_link: 'https://supplier.nykaa-b2b.in/item/glowdrop-vitc-30ml',
    stock_quantity: 65,
    rating: 4.8,
    reviews_count: 412,
    description:
      'Lightweight dermatologist-tested brightening serum in UV-protected amber glass dropper bottle. Helps even skin tone and boost daily hydration.',
    created_at: '2026-11-29T11:00:00.000Z',
  },
  {
    id: 'prod-watch-05',
    title: 'ChronoFit AMOLED Bluetooth Calling Smartwatch',
    category: 'Electronics',
    image_url: 'svg:watch',
    supplier_base_price: 1650,
    product_link: 'https://supplier.indiamart.com/item/chronofit-amoled-v2',
    stock_quantity: 14,
    rating: 4.6,
    reviews_count: 189,
    description:
      '1.43-inch always-on AMOLED display, continuous SpO2 & heart rate tracking, 100+ sports modes, and 7-day battery backup.',
    created_at: '2026-11-29T13:20:00.000Z',
  },
  {
    id: 'prod-blender-06',
    title: 'FreshBlend Portable USB Rechargeable Smoothie Jar',
    category: 'Home & Kitchen',
    image_url: 'svg:blender',
    supplier_base_price: 690,
    product_link: 'https://supplier.meesho.com/wholesale/freshblend-usb-jar',
    stock_quantity: 33,
    rating: 4.7,
    reviews_count: 276,
    description:
      '6-blade stainless steel portable juicer and protein shaker with BPA-free 450ml borosilicate cup and magnetic safety lock.',
    created_at: '2026-11-30T07:45:00.000Z',
  },
  {
    id: 'prod-organizer-07',
    title: 'NeatNest 6-Piece Modular Pantry & Fridge Container Set',
    category: 'Daily Essentials',
    image_url: 'svg:organizer',
    supplier_base_price: 540,
    product_link: 'https://glowroad.com/supplier/neatnest-pantry-set-6',
    stock_quantity: 50,
    rating: 4.9,
    reviews_count: 630,
    description:
      'Airtight stackable BPA-free kitchen storage containers with silicone gasket lids and dry-fruit drain trays.',
    created_at: '2026-11-30T09:10:00.000Z',
  },
  {
    id: 'prod-bottle-08',
    title: 'ThermoGuard 1L Copper-Insulated Vacuum Flask',
    category: 'Daily Essentials',
    image_url: 'svg:bottle',
    supplier_base_price: 490,
    product_link: 'https://supplier.indiamart.com/item/thermoguard-1l-flask',
    stock_quantity: 74,
    rating: 4.8,
    reviews_count: 485,
    description:
      'Double-wall 304 grade stainless steel bottle keeps water icy cold for 24 hours and beverages piping hot for 18 hours.',
    created_at: '2026-11-30T12:00:00.000Z',
  },
  {
    id: 'prod-trimmer-09',
    title: 'PrecisionPro Titanium Blade Beard & Grooming Kit',
    category: 'Beauty',
    image_url: 'svg:trimmer',
    supplier_base_price: 820,
    product_link: 'https://supplier.meesho.com/wholesale/precisionpro-trimmer',
    stock_quantity: 22,
    rating: 4.6,
    reviews_count: 158,
    description:
      'Self-sharpening titanium blades with 20 precision length settings, LED battery indicator, and 90-minute cordless runtime.',
    created_at: '2026-12-01T06:00:00.000Z',
  },
  {
    id: 'prod-lamp-10',
    title: 'LumaDesk Minimalist Touch LED Study & Bedside Lamp',
    category: 'Home & Kitchen',
    image_url: 'svg:lamp',
    supplier_base_price: 620,
    product_link: 'https://glowroad.com/supplier/lumadesk-touch-led',
    stock_quantity: 27,
    rating: 4.7,
    reviews_count: 142,
    description:
      '3-color temperature eye-care LED lamp with stepless touch dimming, flexible gooseneck, and built-in pen & phone dock.',
    created_at: '2026-12-01T07:20:00.000Z',
  },
  {
    id: 'prod-backpack-11',
    title: 'AeroPack Anti-Theft Water-Repellent Office Backpack',
    category: 'Fashion',
    image_url: 'svg:backpack',
    supplier_base_price: 1050,
    product_link: 'https://supplier.indiamart.com/item/aeropack-laptop-bag',
    stock_quantity: 19,
    rating: 4.8,
    reviews_count: 234,
    description:
      '28L ergonomic travel & college backpack with external USB charging pass-through, breathable mesh back, and hidden passport pocket.',
    created_at: '2026-12-01T08:10:00.000Z',
  },
  {
    id: 'prod-shoes-12',
    title: 'StrideLite Memory Foam Breathable Knit Sneakers',
    category: 'Fashion',
    image_url: 'svg:shoes',
    supplier_base_price: 1280,
    product_link: 'https://supplier.meesho.com/wholesale/stridelite-sneakers',
    stock_quantity: 16,
    rating: 4.7,
    reviews_count: 310,
    description:
      'Ultra-lightweight flyknit running and everyday sneakers with cushioned EVA sole and slip-resistant traction pods.',
    created_at: '2026-12-01T09:00:00.000Z',
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'HS-2026-4812',
    created_at: '2026-11-30T14:22:00.000Z',
    customer_name: 'Rohan Sharma',
    customer_mobile: '9876543210',
    customer_email: 'rohan.sharma@example.com',
    delivery_address: {
      id: 'addr-seed-1',
      label: 'Home',
      fullName: 'Rohan Sharma',
      mobile: '9876543210',
      street: '402 Emerald Residency, Indiranagar 100ft Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      isDefault: true,
    },
    items: [
      {
        productId: 'prod-earbuds-02',
        title: 'PulsePods Pro ANC Wireless Earbuds (40H Playtime)',
        category: 'Electronics',
        image_url: 'svg:earbuds',
        quantity: 1,
        listing_price: 1288,
        app_discount_percent: 6,
        final_unit_price: 1211,
        supplier_base_price: 1120,
        product_link: 'https://supplier.meesho.com/wholesale/pulsepods-anc-pro',
      },
    ],
    listing_total: 1288,
    app_discount_amount: 77,
    app_discount_percent_avg: 6,
    final_paid_amount: 1211,
    supplier_base_cost_total: 1120,
    net_profit: 91,
    payment_method: 'ONLINE_UPI_RAZORPAY',
    payment_reference: 'RZP-UPI-991028',
    status: 'Shipped',
    is_new_for_admin: false,
  },
];

export const DEFAULT_PROFILE: UserProfile = {
  fullName: 'Priya Verma',
  mobile: '9811223344',
  email: 'priya.verma@example.com',
  avatarUrl: '',
  addresses: [
    {
      id: 'addr-default-1',
      label: 'Home',
      fullName: 'Priya Verma',
      mobile: '9811223344',
      street: 'B-14 Shanti Niketan Apartments, Sector 18',
      city: 'Noida',
      state: 'Uttar Pradesh',
      pincode: '201301',
      isDefault: true,
    },
  ],
  bankAccount: null,
  upi: null,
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
  loadProducts: (): Product[] => safeRead<Product[]>(KEYS.PRODUCTS, INITIAL_PRODUCTS),
  saveProducts: (products: Product[]) => safeWrite(KEYS.PRODUCTS, products),

  loadCart: (): CartItem[] => safeRead<CartItem[]>(KEYS.CART, []),
  saveCart: (cart: CartItem[]) => safeWrite(KEYS.CART, cart),

  loadWishlist: (): string[] => safeRead<string[]>(KEYS.WISHLIST, ['prod-kettle-01', 'prod-tote-03']),
  saveWishlist: (ids: string[]) => safeWrite(KEYS.WISHLIST, ids),

  loadOrders: (): Order[] => safeRead<Order[]>(KEYS.ORDERS, INITIAL_ORDERS),
  saveOrders: (orders: Order[]) => safeWrite(KEYS.ORDERS, orders),

  loadProfile: (): UserProfile => safeRead<UserProfile>(KEYS.PROFILE, DEFAULT_PROFILE),
  saveProfile: (profile: UserProfile) => safeWrite(KEYS.PROFILE, profile),

  loadAdminSettings: (): AdminSettings => {
    const stored = safeRead<Partial<AdminSettings>>(KEYS.ADMIN_SETTINGS, DEFAULT_ADMIN_SETTINGS);
    return {
      ...DEFAULT_ADMIN_SETTINGS,
      ...stored,
      resellerId: stored.resellerId || DEFAULT_ADMIN_SETTINGS.resellerId,
      resellerStoreName: stored.resellerStoreName || DEFAULT_ADMIN_SETTINGS.resellerStoreName,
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
};
