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
    .replace(/\b4%\s*[–-]\s*8%\b/g, '15%–25%')
    .replace(/\b4\s*to\s*8%\b/gi, '15% to 25%')
    .replace(/^[\s\-:|–—•,/]+|[\s\-:|–—•,/]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\(\s*\)/g, '')
    .trim();
}

export function getSmartSizeOptionsForProduct(
  category: Exclude<ProductCategory, 'All'>,
  title = ''
): string[] {
  const signal = `${category} ${title}`.toLowerCase();
  if (
    /\b(shoe|sneaker|slipper|sandal|chappal|loafer|boot|heel|footwear|trainer|crocs|jutti|flip\s*flop)\b/.test(
      signal
    )
  ) {
    return ['UK 5 (39)', 'UK 6 (40)', 'UK 7 (41)', 'UK 8 (42)', 'UK 9 (43)', 'UK 10 (44)'];
  }
  if (
    category === 'Kids' ||
    /\b(kid|kids|baby|child|children|toddler|boy|girl|frock|romper)\b/.test(signal)
  ) {
    return ['1-2 Years', '2-3 Years', '4-5 Years', '6-7 Years', '8-9 Years', '10-12 Years'];
  }
  if (category === 'Jeans' || /\b(jeans|denim|trouser|chinos)\b/.test(signal)) {
    return ['28', '30', '32', '34', '36', '38', '40'];
  }
  if (
    ['Men', 'Women', 'Shirt', 'Kurti', 'Night Wear', 'Winter', 'Fashion'].includes(category)
  ) {
    return ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
  }
  if (category === 'Artificial') {
    return ['Free Size', 'Adjustable Fit'];
  }
  if (category === 'Grocery') {
    return ['250g', '500g', '1 Kg', '2 Kg', '5 Kg Pack'];
  }
  if (category === 'Beauty') {
    return ['30 ml', '50 ml', '100 ml', '200 ml'];
  }
  if (category === 'Mobile & Laptops') {
    return ['64 GB', '128 GB', '256 GB', '512 GB SSD'];
  }
  if (category === 'Electronics') {
    return ['Standard Edition', 'Pro Edition'];
  }
  return ['Small (Compact)', 'Standard (Medium)', 'Large (Family Size)'];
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
 * Storefront App Exclusive Discount strictly between 15% and 25% OFF by This App.
 */
export function getAppDiscountPercent(listingPrice: number): number {
  if (listingPrice >= 3500) return 25;
  if (listingPrice >= 2000) return 22;
  if (listingPrice >= 1200) return 20;
  if (listingPrice >= 600) return 18;
  return 15;
}

/**
 * Random checkout discount strictly between 15% and 20% OFF applied when ordering.
 */
export function generateRandomOrderDiscountPercent(): number {
  return 15 + Math.floor(Math.random() * 6);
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
    orderRandomDiscountPercent >= 15 &&
    orderRandomDiscountPercent <= 25;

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
    ? Math.min(25, Math.max(15, Math.round((appDiscountTotal / listingTotal) * 100)))
    : 15;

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
