import {
  CartItem,
  Order,
  Product,
  ProductCategory,
  ReturnPolicyType,
  UserProfile,
} from '../types';

const CLIENT_STORE_PATTERNS = [
  /\b(?:on|at|from|via|buy\s+on|shop\s+at|available\s+on)\s+(?:amazon(?:\.in|\.com)?|flipkart(?:\.com)?|meesho(?:\.com)?|myntra(?:\.com)?|ajio(?:\.com)?|nykaa(?:\.com|fashion)?|snapdeal(?:\.com)?|shopsy(?:\.in)?|jiomart(?:\.com)?|tatacliq(?:\.com)?|firstcry(?:\.com)?|bigbasket(?:\.com)?|blinkit(?:\.com)?|zepto(?:now)?(?:\.com)?|swiggy\s*instamart|instamart|indiamart(?:\.com)?|tradeindia(?:\.com)?|glowroad(?:\.com)?|udaan(?:\.com)?|purplle(?:\.com)?|croma(?:\.com)?|reliance\s*digital|vijay\s*sales|pepperfry(?:\.com)?|urban\s*ladder|hopscotch(?:\.in)?|bewakoof(?:\.com)?|lenskart(?:\.com)?|zivame(?:\.com)?|clovia(?:\.com)?|limeroad(?:\.com)?|shopclues(?:\.com)?|paytm\s*mall|decathlon(?:\.in)?|pharmeasy(?:\.in)?|1mg(?:\.com)?|alibaba(?:\.com)?|aliexpress(?:\.com)?|ebay(?:\.com)?|etsy(?:\.com)?)\b/gi,
  /\b(?:amazon\.in|amazon\.com|amazon|flipkart\.com|flipkart|meesho\.com|meesho|myntra\.com|myntra|ajio\.com|ajio|nykaa(?:fashion)?\.com|nykaa|snapdeal\.com|snapdeal|shopsy\.in|shopsy|jiomart\.com|jiomart|tatacliq\.com|tatacliq|firstcry\.com|firstcry|bigbasket\.com|bigbasket|blinkit\.com|blinkit|zeptonow\.com|zepto|instamart|indiamart\.com|indiamart|tradeindia\.com|tradeindia|glowroad\.com|glowroad|udaan\.com|udaan|purplle\.com|purplle|shopclues\.com|shopclues|paytmmall\.com|paytmmall|alibaba\.com|alibaba|aliexpress\.com|aliexpress|ebay\.com|ebay|etsy\.com|etsy|limeroad|hopscotch|bewakoof)\b/gi,
  /\b(?:online\s+shopping\s+india|best\s+prices\s+in\s+india)\b/gi,
];

export function stripExternalStoreNames(text: string): string {
  let clean = String(text || '');
  for (const rx of CLIENT_STORE_PATTERNS) {
    clean = clean.replace(rx, ' ');
  }
  return clean
    .replace(/\b4%\s*[–-]\s*8%\b/g, '25%–40%')
    .replace(/\b4\s*to\s*8%\b/gi, '25% to 40%')
    .replace(/^[\s\-:|–—•,/]+|[\s\-:|–—•,/]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\(\s*\)/g, '')
    .trim();
}

export interface ProductVariantRequirements {
  needsSize: boolean;
  sizeLabel: string;
  sizes: string[];
  needsColor: boolean;
  colorLabel: string;
  colors: string[];
}

const GENERIC_PLACEHOLDER_SIZES = new Set([
  'standard',
  'small (compact)',
  'standard (medium)',
  'large (family size)',
  'standard edition',
  'pro edition',
  'free size',
  'adjustable fit',
  '30 ml',
  '50 ml',
  '100 ml',
  '200 ml',
  '250g',
  '500g',
  '1 kg',
  '2 kg',
  '5 kg pack',
]);

export function getProductVariantRequirements(
  category: Exclude<ProductCategory, 'All'>,
  title = '',
  existingSizes: string[] = [],
  existingColors: string[] = []
): ProductVariantRequirements {
  const cleanTitle = stripExternalStoreNames(title);
  const signal = `${category} ${cleanTitle}`.toLowerCase();

  const cleanSizes = existingSizes
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.toLowerCase() !== 'standard');
  const nonGenericSizes = cleanSizes.filter(
    (s) => !GENERIC_PLACEHOLDER_SIZES.has(s.toLowerCase())
  );
  const cleanColors = existingColors
    .map((c) => c.trim())
    .filter((c) => c.length > 0);

  // 1. Electronics & Electrical Appliances — NEVER ask clothing/generic Size; Colour only if 2+ explicit colours
  if (
    category === 'Electronics' ||
    /\b(electric|electrical|electronic|kettle|blender|mixer|grinder|juicer|trimmer|shaver|iron|fan|heater|geyser|bulb|led|tube\s*light|switch|socket|wire|cable|charger|adapter|power\s*bank|extension|earbud|earphone|headphone|speaker|soundbar|tv|television|fridge|refrigerator|washing\s*machine|microwave|induction|cooktop|toaster|vacuum|hair\s*dryer|straightener|torch|inverter|stabilizer|battery|motor|pump|drill|smartwatch|watch|camera)\b/.test(
      signal
    )
  ) {
    return {
      needsSize: false,
      sizeLabel: '',
      sizes: [],
      needsColor: cleanColors.length >= 2,
      colorLabel: 'Select Colour',
      colors: cleanColors.length >= 2 ? cleanColors : [],
    };
  }

  // 2. Medicine, Health Supplements, Personal Care & Beauty — NEVER ask Size or Colour
  if (
    category === 'Beauty' ||
    /\b(medicine|medicines|tablet|tablets|capsule|capsules|syrup|drops|ointment|ayurvedic|ayurveda|vitamin|protein|supplement|pharma|pharmacy|pain\s*relief|balm|inhaler|glucometer|oximeter|thermometer|bandage|first\s*aid|serum|cream|lotion|face\s*wash|cleanser|toner|shampoo|conditioner|soap|sunscreen|moisturizer|hair\s*oil|perfume|deo|deodorant|sanitizer|skincare|beauty|makeup|lipstick|kajal|eyeliner|mascara|compact|foundation)\b/.test(
      signal
    )
  ) {
    return {
      needsSize: false,
      sizeLabel: '',
      sizes: [],
      needsColor: false,
      colorLabel: '',
      colors: [],
    };
  }

  // 3. Grocery & Food Pantry — NEVER ask Colour; Size/Pack only if seller gave 2+ distinct packs
  if (
    category === 'Grocery' ||
    /\b(grocery|atta|rice|dal|ghee|sugar|tea|coffee|spice|masala|biscuit|noodle|almond|dry\s*fruit|pantry|flour|salt|honey|oats)\b/.test(
      signal
    )
  ) {
    return {
      needsSize: nonGenericSizes.length >= 2,
      sizeLabel: 'Select Pack / Weight',
      sizes: nonGenericSizes.length >= 2 ? nonGenericSizes : [],
      needsColor: false,
      colorLabel: '',
      colors: [],
    };
  }

  // 4. Mobile & Laptops — Storage/RAM only for actual phones/laptops/tablets (not covers/cables/accessories)
  if (
    category === 'Mobile & Laptops' ||
    /\b(mobile|smartphone|iphone|laptop|macbook|notebook|ipad|tablet)\b/.test(signal)
  ) {
    const isAccessory =
      /\b(cover|case|tempered|glass|mouse|keyboard|stand|cooling\s*pad|sleeve|hub|pen\s*drive|pendrive|memory\s*card)\b/.test(
        signal
      );
    if (isAccessory) {
      return {
        needsSize: false,
        sizeLabel: '',
        sizes: [],
        needsColor: cleanColors.length >= 2,
        colorLabel: 'Select Colour',
        colors: cleanColors.length >= 2 ? cleanColors : [],
      };
    }
    const storageSizes = nonGenericSizes.filter((s) => /\b(gb|tb|ram|ssd)\b/i.test(s));
    return {
      needsSize: true,
      sizeLabel: 'Select Storage / RAM',
      sizes: storageSizes.length > 0 ? storageSizes : ['64 GB', '128 GB', '256 GB'],
      needsColor: cleanColors.length >= 2,
      colorLabel: 'Select Colour',
      colors: cleanColors.length >= 2 ? cleanColors : [],
    };
  }

  // 5. Footwear — Numeric UK/EU sizes + Colour
  if (
    /\b(shoe|shoes|sneaker|sneakers|slipper|slippers|sandal|sandals|chappal|loafer|boot|boots|heel|heels|footwear|trainer|crocs|jutti|flip\s*flop)\b/.test(
      signal
    )
  ) {
    const hasFootwearPattern = nonGenericSizes.some((s) => /\b(uk|eu|\d{1,2})\b/i.test(s));
    return {
      needsSize: true,
      sizeLabel: 'Select Footwear Size',
      sizes: hasFootwearPattern
        ? nonGenericSizes
        : ['UK 5 (39)', 'UK 6 (40)', 'UK 7 (41)', 'UK 8 (42)', 'UK 9 (43)', 'UK 10 (44)'],
      needsColor: cleanColors.length > 0,
      colorLabel: 'Select Colour',
      colors: cleanColors,
    };
  }

  // 6. Kids Wear vs Kids Accessories/Toys
  if (
    category === 'Kids' ||
    /\b(kid|kids|baby|child|children|toddler|boy|girl|frock|romper)\b/.test(signal)
  ) {
    const isKidsNonWear =
      /\b(toy|toys|diaper|bottle|feeding|stroller|walker|school\s*bag|lunch\s*box)\b/.test(signal);
    if (isKidsNonWear) {
      return {
        needsSize: false,
        sizeLabel: '',
        sizes: [],
        needsColor: cleanColors.length >= 2,
        colorLabel: 'Select Colour',
        colors: cleanColors.length >= 2 ? cleanColors : [],
      };
    }
    const hasYearsPattern = nonGenericSizes.some((s) => /\b(year|years|y|month|m)\b/i.test(s));
    return {
      needsSize: true,
      sizeLabel: 'Select Age / Size',
      sizes: hasYearsPattern
        ? nonGenericSizes
        : ['1-2 Years', '2-3 Years', '4-5 Years', '6-7 Years', '8-9 Years', '10-12 Years'],
      needsColor: cleanColors.length > 0,
      colorLabel: 'Select Colour',
      colors: cleanColors,
    };
  }

  // 7. Jeans / Trousers / Chinos — Waist Numeric Size + Colour
  if (category === 'Jeans' || /\b(jeans|denim|trouser|chinos|pant)\b/.test(signal)) {
    const hasWaistPattern = nonGenericSizes.some((s) => /^\d{2}$/.test(s));
    return {
      needsSize: true,
      sizeLabel: 'Select Waist Size',
      sizes: hasWaistPattern
        ? nonGenericSizes
        : ['28', '30', '32', '34', '36', '38', '40'],
      needsColor: cleanColors.length > 0,
      colorLabel: 'Select Colour',
      colors: cleanColors,
    };
  }

  // 8. Saree, Dupatta, Bag, Wallet, Belt, Cap, Sunglasses — Free-size items (Colour only, NO S/M/L Size)
  if (
    /\b(saree|sari|dupatta|stole|shawl|scarf|bag|backpack|tote|purse|wallet|belt|sunglass|goggle|cap|hat|umbrella|tie)\b/.test(
      signal
    )
  ) {
    return {
      needsSize: false,
      sizeLabel: '',
      sizes: [],
      needsColor: cleanColors.length > 0,
      colorLabel: 'Select Colour',
      colors: cleanColors,
    };
  }

  // 9. Standard Apparel & Clothing (Men, Women, Shirt, Kurti, Night Wear, Winter, Fashion)
  if (
    ['Men', 'Women', 'Shirt', 'Kurti', 'Night Wear', 'Winter', 'Fashion'].includes(
      category
    )
  ) {
    return {
      needsSize: true,
      sizeLabel: 'Select Size',
      sizes:
        nonGenericSizes.length > 0
          ? nonGenericSizes
          : ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
      needsColor: cleanColors.length > 0,
      colorLabel: 'Select Colour',
      colors: cleanColors,
    };
  }

  // 10. Artificial Jewellery — Size only for bangles/rings with explicit sizes; finish colour only if 2+
  if (category === 'Artificial') {
    const hasRingBangleSize =
      /\b(bangle|chudi|kada|ring)\b/.test(signal) && nonGenericSizes.length >= 2;
    return {
      needsSize: hasRingBangleSize,
      sizeLabel: hasRingBangleSize ? 'Select Bangle / Ring Size' : '',
      sizes: hasRingBangleSize ? nonGenericSizes : [],
      needsColor: cleanColors.length >= 2,
      colorLabel: 'Select Finish',
      colors: cleanColors.length >= 2 ? cleanColors : [],
    };
  }

  // 11. Home & Kitchen / Daily Essentials — Size only for bedding/curtains/towels OR 2+ explicit sizes
  const isBeddingOrCurtain =
    /\b(bedsheet|bed\s*sheet|curtain|blanket|quilt|comforter|mattress|carpet|mat|towel)\b/.test(
      signal
    );
  if (isBeddingOrCurtain) {
    return {
      needsSize: true,
      sizeLabel: 'Select Size',
      sizes: nonGenericSizes.length > 0 ? nonGenericSizes : ['Single', 'Double', 'King Size'],
      needsColor: cleanColors.length >= 2,
      colorLabel: 'Select Colour',
      colors: cleanColors.length >= 2 ? cleanColors : [],
    };
  }

  return {
    needsSize: nonGenericSizes.length >= 2,
    sizeLabel: 'Select Variant / Size',
    sizes: nonGenericSizes.length >= 2 ? nonGenericSizes : [],
    needsColor: cleanColors.length >= 2,
    colorLabel: 'Select Colour',
    colors: cleanColors.length >= 2 ? cleanColors : [],
  };
}

export function getSmartSizeOptionsForProduct(
  category: Exclude<ProductCategory, 'All'>,
  title = ''
): string[] {
  return getProductVariantRequirements(category, title).sizes;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function calculateListingPrice(
  supplierBasePrice: number,
  markupPercent = 15
): number {
  const base = Number.isFinite(supplierBasePrice) ? Math.max(0, supplierBasePrice) : 0;
  return Math.round(base * (1 + markupPercent / 100));
}

export function calculateMRP(listingPrice: number): number {
  return Math.round(listingPrice * 1.38);
}

/**
 * Storefront App Exclusive Discount strictly between 25% and 40% OFF by This App.
 */
export function getAppDiscountPercent(listingPrice: number): number {
  if (listingPrice >= 3500) return 40;
  if (listingPrice >= 2000) return 35;
  if (listingPrice >= 1200) return 32;
  if (listingPrice >= 600) return 28;
  return 25;
}

/**
 * Random checkout discount strictly between 25% and 40% OFF applied when ordering.
 */
export function generateRandomOrderDiscountPercent(): number {
  return 25 + Math.floor(Math.random() * 16);
}

export function getCustomerProductPricing(
  product: Product,
  markupPercent = 15
) {
  const listingPrice = calculateListingPrice(
    product.supplier_base_price,
    markupPercent
  );
  const mrp = calculateMRP(listingPrice);
  const appDiscountPercent = getAppDiscountPercent(listingPrice);
  const appDiscountAmount = Math.round((listingPrice * appDiscountPercent) / 100);
  const finalPrice = Math.max(1, listingPrice - appDiscountAmount);

  return {
    listingPrice,
    mrp,
    appDiscountPercent,
    appDiscountAmount,
    finalPrice,
    mrpSavingsPercent: Math.round(((mrp - finalPrice) / mrp) * 100),
  };
}

export function calculateCartSummary(
  cart: CartItem[],
  products: Product[],
  markupPercent = 15,
  overrideReturnPolicy?: ReturnPolicyType,
  orderRandomDiscountPercent?: number
) {
  let listingTotal = 0;
  let appDiscountTotal = 0;
  let afterAppDiscountTotal = 0;
  let supplierCostTotal = 0;
  let totalItems = 0;

  const hasOrderDiscountOverride =
    typeof orderRandomDiscountPercent === 'number' &&
    orderRandomDiscountPercent >= 25 &&
    orderRandomDiscountPercent <= 40;

  const lineItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const pricing = getCustomerProductPricing(product, markupPercent);
      const qty = Math.max(1, item.quantity);

      const effectivePct = hasOrderDiscountOverride
        ? orderRandomDiscountPercent!
        : pricing.appDiscountPercent;
      const effectiveDiscountPerUnit = hasOrderDiscountOverride
        ? Math.round((pricing.listingPrice * effectivePct) / 100)
        : pricing.appDiscountAmount;
      const effectiveFinalPerUnit = Math.max(
        1,
        pricing.listingPrice - effectiveDiscountPerUnit
      );

      const lineListing = pricing.listingPrice * qty;
      const lineDiscount = effectiveDiscountPerUnit * qty;
      const lineFinal = effectiveFinalPerUnit * qty;
      const lineSupplierCost = product.supplier_base_price * qty;

      listingTotal += lineListing;
      appDiscountTotal += lineDiscount;
      afterAppDiscountTotal += lineFinal;
      supplierCostTotal += lineSupplierCost;
      totalItems += qty;

      return {
        product,
        quantity: qty,
        pricing: {
          ...pricing,
          appDiscountPercent: effectivePct,
          appDiscountAmount: effectiveDiscountPerUnit,
          finalPrice: effectiveFinalPerUnit,
        },
        lineListing,
        lineDiscount,
        lineFinal,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const effectivePolicy: ReturnPolicyType =
    overrideReturnPolicy ||
    cart.find((c) => c.returnPolicy)?.returnPolicy ||
    'ALL_ISSUE_EASY';

  const extraWrongDefectedDiscount =
    effectivePolicy === 'WRONG_DEFECTED_ONLY' && afterAppDiscountTotal > 0
      ? Math.max(1, Math.round(afterAppDiscountTotal * 0.03))
      : 0;

  const finalPayable = Math.max(
    0,
    afterAppDiscountTotal - extraWrongDefectedDiscount
  );

  const avgDiscountPercent = hasOrderDiscountOverride
    ? orderRandomDiscountPercent!
    : listingTotal > 0
    ? Math.min(40, Math.max(25, Math.round((appDiscountTotal / listingTotal) * 100)))
    : 25;

  return {
    lineItems,
    totalItems,
    listingTotal,
    appDiscountTotal,
    extraWrongDefectedDiscount,
    returnPolicy: effectivePolicy,
    avgDiscountPercent,
    deliveryFee: 0,
    finalPayable,
    supplierCostTotal,
    estimatedNetProfit: finalPayable - supplierCostTotal,
  };
}

export function maskUpiId(upiId: string): string {
  const trimmed = upiId.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 1) return trimmed;
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex);
  const visiblePrefix = local.slice(0, Math.min(2, local.length));
  return `${visiblePrefix}****${domain}`;
}

export function maskAccountNumber(accountNumber: string): string {
  const digits = accountNumber.replace(/\s+/g, '');
  if (digits.length <= 4) return digits;
  return `${'X'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export function maskMobileNumber(mobile: string): string {
  const clean = mobile.replace(/\D/g, '');
  if (clean.length < 6) return clean;
  return `${clean.slice(0, 2)}${'X'.repeat(clean.length - 4)}${clean.slice(-2)}`;
}

export const THANKS_CARDS_PER_100_INR = 10;
export const THANKS_CARDS_PER_RUPEE = 10;
export const MIN_THANKS_CARDS_CASHOUT = 2000;

/**
 * Every ₹100 spent earns 10 Thanks Cards. 10 Cards = ₹1 cash value.
 */
export function calculateThanksCardsEarned(amountInr: number): number {
  const safe = Number.isFinite(amountInr) ? Math.max(0, amountInr) : 0;
  return Math.floor(safe / 100) * THANKS_CARDS_PER_100_INR;
}

export function calculateThanksCardWallet(
  orders: Order[],
  profile: UserProfile
) {
  const totalEarned = orders.reduce(
    (sum, order) => sum + calculateThanksCardsEarned(order.final_paid_amount),
    0
  );
  const redeemed = Math.max(0, profile.redeemedThanksCards || 0);
  const available = Math.max(0, totalEarned - redeemed);
  const cashValueInr = Number((available / THANKS_CARDS_PER_RUPEE).toFixed(2));
  const convertibleCards = Math.floor(available / 10) * 10;
  const convertibleCashInr = Math.floor(available / THANKS_CARDS_PER_RUPEE);
  const remainingToUnlock = Math.max(0, MIN_THANKS_CARDS_CASHOUT - available);
  const progressPercent = Math.min(
    100,
    Math.round((available / MIN_THANKS_CARDS_CASHOUT) * 100)
  );
  const canConvertCash = available >= MIN_THANKS_CARDS_CASHOUT;

  return {
    totalEarned,
    redeemed,
    available,
    cashValueInr,
    convertibleCards,
    convertibleCashInr,
    remainingToUnlock,
    progressPercent,
    canConvertCash,
  };
}
