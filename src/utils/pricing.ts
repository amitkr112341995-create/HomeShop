import { CartItem, Order, Product, ReturnPolicyType, UserProfile } from '../types';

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
  return Math.round(listingPrice * 1.28);
}

/**
 * Automated App Exclusive Discount strictly between 4% and 8% OFF on the listing price.
 */
export function getAppDiscountPercent(listingPrice: number): number {
  if (listingPrice >= 3000) return 8;
  if (listingPrice >= 1800) return 7;
  if (listingPrice >= 1000) return 6;
  if (listingPrice >= 500) return 5;
  return 4;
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
    mrpSavingsPercent: Math.round(((mrp - listingPrice) / mrp) * 100),
  };
}

export function calculateCartSummary(
  cart: CartItem[],
  products: Product[],
  markupPercent = 15,
  overrideReturnPolicy?: ReturnPolicyType
) {
  let listingTotal = 0;
  let appDiscountTotal = 0;
  let afterAppDiscountTotal = 0;
  let supplierCostTotal = 0;
  let totalItems = 0;

  const lineItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const pricing = getCustomerProductPricing(product, markupPercent);
      const qty = Math.max(1, item.quantity);

      const lineListing = pricing.listingPrice * qty;
      const lineDiscount = pricing.appDiscountAmount * qty;
      const lineFinal = pricing.finalPrice * qty;
      const lineSupplierCost = product.supplier_base_price * qty;

      listingTotal += lineListing;
      appDiscountTotal += lineDiscount;
      afterAppDiscountTotal += lineFinal;
      supplierCostTotal += lineSupplierCost;
      totalItems += qty;

      return {
        product,
        quantity: qty,
        pricing,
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

  const avgDiscountPercent =
    listingTotal > 0
      ? Math.min(8, Math.max(4, Math.round((appDiscountTotal / listingTotal) * 100)))
      : 0;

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
