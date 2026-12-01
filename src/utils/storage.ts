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
  CATALOG_V2_MERGED: 'homeshop_catalog_v2_merged',
  CART: 'homeshop_cart_v1',
  WISHLIST: 'homeshop_wishlist_v1',
  ORDERS: 'homeshop_orders_v1',
  ORDERS_V2_MERGED: 'homeshop_orders_v2_merged',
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
  {
    id: 'prod-kids-13',
    title: 'JuniorJoy Cotton Graphic T-Shirt & Shorts Combo (2–8 Yrs)',
    category: 'Kids',
    image_url: 'svg:kids',
    supplier_base_price: 340,
    product_link: 'https://supplier.meesho.com/wholesale/juniorjoy-kids-combo',
    stock_quantity: 55,
    rating: 4.8,
    reviews_count: 274,
    description:
      '100% breathable bio-washed combed cotton summer combo set for kids with soft elastic waistband and skin-safe prints.',
    created_at: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'prod-men-14',
    title: 'UrbanPolo Classic Men Pique Collar Cotton T-Shirt',
    category: 'Men',
    image_url: 'svg:men',
    supplier_base_price: 420,
    product_link: 'https://supplier.indiamart.com/item/urbanpolo-men-tee',
    stock_quantity: 48,
    rating: 4.7,
    reviews_count: 392,
    description:
      'Regular-fit 220 GSM cotton pique polo with contrast tipping collar, breathable weave, and pre-shrunk fabric.',
    created_at: '2026-12-01T10:15:00.000Z',
  },
  {
    id: 'prod-women-15',
    title: 'AuraGrace Floral Belted Midi Wrap Dress',
    category: 'Women',
    image_url: 'svg:women',
    supplier_base_price: 610,
    product_link: 'https://glowroad.com/supplier/auragrace-midi-dress',
    stock_quantity: 34,
    rating: 4.9,
    reviews_count: 418,
    description:
      'Flowy soft georgette A-line midi dress with tie waist belt and lined bodice, ideal for outings and festive wear.',
    created_at: '2026-12-01T10:30:00.000Z',
  },
  {
    id: 'prod-jeans-16',
    title: 'DenimCraft Stretch Slim-Fit Mid-Rise Blue Jeans',
    category: 'Jeans',
    image_url: 'svg:jeans',
    supplier_base_price: 680,
    product_link: 'https://supplier.meesho.com/wholesale/denimcraft-slim-jeans',
    stock_quantity: 41,
    rating: 4.6,
    reviews_count: 512,
    description:
      '2% lycra comfort-stretch indigo denim jeans with reinforced rivets, 5-pocket styling, and color-lock wash.',
    created_at: '2026-12-01T10:45:00.000Z',
  },
  {
    id: 'prod-shirt-17',
    title: 'OxfordLine Casual Full-Sleeve Checked Cotton Shirt',
    category: 'Shirt',
    image_url: 'svg:shirt',
    supplier_base_price: 470,
    product_link: 'https://supplier.indiamart.com/item/oxfordline-cotton-shirt',
    stock_quantity: 62,
    rating: 4.8,
    reviews_count: 345,
    description:
      'Soft brushed oxford cotton casual shirt with chest patch pocket and curved hem for office or weekend wear.',
    created_at: '2026-12-01T11:00:00.000Z',
  },
  {
    id: 'prod-nightwear-18',
    title: 'CloudRest Soft Satin & Cotton Printed Night Suit Set',
    category: 'Night Wear',
    image_url: 'svg:nightwear',
    supplier_base_price: 440,
    product_link: 'https://glowroad.com/supplier/cloudrest-nightwear-set',
    stock_quantity: 39,
    rating: 4.9,
    reviews_count: 289,
    description:
      '2-piece notched collar sleepwear top and pyjama set crafted in ultra-soft breathable cotton blend for all-night comfort.',
    created_at: '2026-12-01T11:15:00.000Z',
  },
  {
    id: 'prod-winter-19',
    title: 'FrostShield Fleece-Lined Zip Winter Hoodie Jacket',
    category: 'Winter',
    image_url: 'svg:winter',
    supplier_base_price: 790,
    product_link: 'https://supplier.meesho.com/wholesale/frostshield-winter-hoodie',
    stock_quantity: 28,
    rating: 4.8,
    reviews_count: 261,
    description:
      'Heavyweight 320 GSM warm fleece hoodie with wind-resistant ribbed cuffs, drawstring hood, and kangaroo pockets.',
    created_at: '2026-12-01T11:30:00.000Z',
  },
  {
    id: 'prod-kurti-20',
    title: 'JaipurEthnic Embroidered Straight Cotton Kurti',
    category: 'Kurti',
    image_url: 'svg:kurti',
    supplier_base_price: 460,
    product_link: 'https://supplier.meesho.com/wholesale/jaipurethnic-kurti',
    stock_quantity: 68,
    rating: 4.9,
    reviews_count: 720,
    description:
      'Handcrafted mirror & zari yoke embroidery on pure Jaipur cotton straight kurti with 3/4th sleeves and side slits.',
    created_at: '2026-12-01T11:45:00.000Z',
  },
  {
    id: 'prod-artificial-21',
    title: 'RoyalKundan Gold-Plated Necklace & Jhumka Earring Set',
    category: 'Artificial',
    image_url: 'svg:artificial',
    supplier_base_price: 290,
    product_link: 'https://glowroad.com/supplier/royalkundan-jewellery-set',
    stock_quantity: 84,
    rating: 4.8,
    reviews_count: 495,
    description:
      'Skin-friendly micro-gold plated artificial Kundan choker necklace with matching pearl drop jhumka earrings and maang tikka.',
    created_at: '2026-12-01T12:00:00.000Z',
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
  {
    id: 'HS-2026-4895',
    created_at: '2026-12-01T08:15:00.000Z',
    customer_name: 'Priya Verma',
    customer_mobile: '9811223344',
    customer_email: 'priya.verma@example.com',
    delivery_address: {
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
    items: [
      {
        productId: 'prod-kurti-20',
        title: 'JaipurEthnic Embroidered Straight Cotton Kurti',
        category: 'Kurti',
        image_url: 'svg:kurti',
        quantity: 1,
        listing_price: 529,
        app_discount_percent: 6,
        final_unit_price: 497,
        supplier_base_price: 460,
        product_link: 'https://supplier.meesho.com/wholesale/jaipurethnic-kurti',
      },
      {
        productId: 'prod-artificial-21',
        title: 'RoyalKundan Gold-Plated Necklace & Jhumka Earring Set',
        category: 'Artificial',
        image_url: 'svg:artificial',
        quantity: 1,
        listing_price: 334,
        app_discount_percent: 6,
        final_unit_price: 314,
        supplier_base_price: 290,
        product_link: 'https://glowroad.com/supplier/royalkundan-jewellery-set',
      },
    ],
    listing_total: 863,
    app_discount_amount: 52,
    app_discount_percent_avg: 6,
    final_paid_amount: 811,
    supplier_base_cost_total: 750,
    net_profit: 61,
    payment_method: 'COD',
    status: 'Forwarded to Supplier',
    is_new_for_admin: false,
  },
  {
    id: 'HS-2026-4910',
    created_at: '2026-12-01T11:30:00.000Z',
    customer_name: 'Amit Sharma',
    customer_mobile: '9822334455',
    customer_email: 'amit.s@example.com',
    delivery_address: {
      id: 'addr-seed-3',
      label: 'Home',
      fullName: 'Amit Sharma',
      mobile: '9822334455',
      street: '22 Civil Lines, Near Station Road',
      city: 'Jaipur',
      state: 'Rajasthan',
      pincode: '302006',
      isDefault: true,
    },
    items: [
      {
        productId: 'prod-kids-13',
        title: 'JuniorJoy Cotton Graphic T-Shirt & Shorts Combo (2–8 Yrs)',
        category: 'Kids',
        image_url: 'svg:kids',
        quantity: 1,
        listing_price: 391,
        app_discount_percent: 5,
        final_unit_price: 371,
        supplier_base_price: 340,
        product_link: 'https://supplier.meesho.com/wholesale/juniorjoy-kids-combo',
      },
      {
        productId: 'prod-jeans-16',
        title: 'DenimCraft Stretch Slim-Fit Mid-Rise Blue Jeans',
        category: 'Jeans',
        image_url: 'svg:jeans',
        quantity: 1,
        listing_price: 782,
        app_discount_percent: 6,
        final_unit_price: 735,
        supplier_base_price: 680,
        product_link: 'https://supplier.meesho.com/wholesale/denimcraft-slim-jeans',
      },
    ],
    listing_total: 1173,
    app_discount_amount: 67,
    app_discount_percent_avg: 6,
    final_paid_amount: 1106,
    supplier_base_cost_total: 1020,
    net_profit: 86,
    payment_method: 'ONLINE_UPI_RAZORPAY',
    payment_reference: 'RZP-UPI-992401',
    status: 'Order Placed',
    is_new_for_admin: true,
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
  loadProducts: (): Product[] => {
    const existing = safeRead<Product[]>(KEYS.PRODUCTS, INITIAL_PRODUCTS);
    const alreadyMerged = safeRead<boolean>(KEYS.CATALOG_V2_MERGED, false);
    if (!alreadyMerged) {
      const existingIds = new Set(existing.map((p) => p.id));
      const newSeeds = INITIAL_PRODUCTS.filter((p) => !existingIds.has(p.id));
      const merged = newSeeds.length > 0 ? [...existing, ...newSeeds] : existing;
      safeWrite(KEYS.PRODUCTS, merged);
      safeWrite(KEYS.CATALOG_V2_MERGED, true);
      return merged;
    }
    return existing;
  },
  saveProducts: (products: Product[]) => safeWrite(KEYS.PRODUCTS, products),

  loadCart: (): CartItem[] => safeRead<CartItem[]>(KEYS.CART, []),
  saveCart: (cart: CartItem[]) => safeWrite(KEYS.CART, cart),

  loadWishlist: (): string[] => safeRead<string[]>(KEYS.WISHLIST, ['prod-kettle-01', 'prod-tote-03', 'prod-kurti-20']),
  saveWishlist: (ids: string[]) => safeWrite(KEYS.WISHLIST, ids),

  loadOrders: (): Order[] => {
    const existing = safeRead<Order[]>(KEYS.ORDERS, INITIAL_ORDERS);
    const alreadyMerged = safeRead<boolean>(KEYS.ORDERS_V2_MERGED, false);
    if (!alreadyMerged) {
      const existingIds = new Set(existing.map((o) => o.id));
      const newSeeds = INITIAL_ORDERS.filter((o) => !existingIds.has(o.id));
      const merged = newSeeds.length > 0 ? [...newSeeds, ...existing] : existing;
      safeWrite(KEYS.ORDERS, merged);
      safeWrite(KEYS.ORDERS_V2_MERGED, true);
      return merged;
    }
    return existing;
  },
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
