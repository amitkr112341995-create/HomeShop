export type ProductCategory =
  | 'All'
  | 'Kids'
  | 'Men'
  | 'Women'
  | 'Winter'
  | 'Grocery'
  | 'Electronics'
  | 'Mobile & Laptops'
  | 'Fashion'
  | 'Artificial'
  | 'Jeans'
  | 'Shirt'
  | 'Night Wear'
  | 'Kurti'
  | 'Home & Kitchen'
  | 'Daily Essentials'
  | 'Beauty';

export const PRODUCT_CATEGORIES: Exclude<ProductCategory, 'All'>[] = [
  'Kids',
  'Men',
  'Women',
  'Winter',
  'Grocery',
  'Electronics',
  'Mobile & Laptops',
  'Fashion',
  'Artificial',
  'Jeans',
  'Shirt',
  'Night Wear',
  'Kurti',
  'Home & Kitchen',
  'Daily Essentials',
  'Beauty',
];

export const ALL_CATEGORY_TABS: ProductCategory[] = [
  'All',
  ...PRODUCT_CATEGORIES,
];

export interface CategoryGroupDef {
  id: string;
  label: string;
  categories: Exclude<ProductCategory, 'All'>[];
}

export const CATEGORY_GROUPS: CategoryGroupDef[] = [
  {
    id: 'apparel-family',
    label: 'Kids, Men, Women & Winter',
    categories: ['Kids', 'Men', 'Women', 'Winter', 'Fashion'],
  },
  {
    id: 'grocery-essentials',
    label: 'Grocery, Home, Kitchen & Daily Essentials',
    categories: ['Grocery', 'Home & Kitchen', 'Daily Essentials'],
  },
  {
    id: 'tech-mobiles',
    label: 'Electric, Mobile & Laptops',
    categories: ['Electronics', 'Mobile & Laptops'],
  },
  {
    id: 'tops-denim',
    label: 'Jeans, Shirts, Kurtis & Night Wear',
    categories: ['Jeans', 'Shirt', 'Kurti', 'Night Wear'],
  },
  {
    id: 'jewellery-beauty',
    label: 'Artificial Jewellery & Beauty',
    categories: ['Artificial', 'Beauty'],
  },
];

export interface Product {
  id: string;
  title: string;
  category: Exclude<ProductCategory, 'All'>;
  image_url: string;
  images?: string[];
  sizes?: string[];
  colors?: string[];
  prose?: string;
  supplier_base_price: number;
  product_link: string;
  stock_quantity: number;
  rating: number;
  reviews_count: number;
  description: string;
  created_at: string;
  seller_id?: string;
  seller_role?: 'admin' | 'reseller' | 'manufacturer';
  seller_name?: string;
  ai_generated_images?: boolean;
}

export type ReturnPolicyType = 'ALL_ISSUE_EASY' | 'WRONG_DEFECTED_ONLY';

export interface CartItem {
  productId: string;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
  returnPolicy?: ReturnPolicyType;
}

export type OrderStatus =
  | 'Order Placed'
  | 'Forwarded to Supplier'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered';

export const ORDER_STATUS_STAGES: OrderStatus[] = [
  'Order Placed',
  'Forwarded to Supplier',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export interface OrderItemSnapshot {
  productId: string;
  title: string;
  category: Exclude<ProductCategory, 'All'>;
  image_url: string;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
  returnPolicy?: ReturnPolicyType;
  listing_price: number;
  app_discount_percent: number;
  final_unit_price: number;
  supplier_base_price: number;
  product_link: string;
}

export interface DeliveryAddress {
  id: string;
  label: string;
  fullName: string;
  mobile: string;
  street: string;
  landmark?: string;
  block?: string;
  district?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export type PaymentMethod = 'COD' | 'ONLINE_UPI_RAZORPAY';

export interface Order {
  id: string;
  created_at: string;
  customer_name: string;
  customer_mobile: string;
  customer_email: string;
  delivery_address: DeliveryAddress;
  items: OrderItemSnapshot[];
  listing_total: number;
  app_discount_amount: number;
  app_discount_percent_avg: number;
  extra_policy_discount_amount?: number;
  return_policy?: ReturnPolicyType;
  final_paid_amount: number;
  supplier_base_cost_total: number;
  net_profit: number;
  payment_method: PaymentMethod;
  payment_reference?: string;
  status: OrderStatus;
  is_new_for_admin?: boolean;
  reseller_id?: string;
}

export interface BankAccountInfo {
  accountHolderName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  linkedAt: string;
}

export interface UpiInfo {
  upiId: string;
  verified: boolean;
  linkedAt: string;
}

export interface ThanksCardCashout {
  id: string;
  cards: number;
  amountInr: number;
  payoutTarget: string;
  createdAt: string;
  status: 'Credited';
}

export interface UserProfile {
  fullName: string;
  mobile: string;
  email: string;
  location?: string;
  avatarUrl: string;
  addresses: DeliveryAddress[];
  bankAccount: BankAccountInfo | null;
  upi: UpiInfo | null;
  redeemedThanksCards?: number;
  thanksCardCashouts?: ThanksCardCashout[];
}

export interface AdminSettings {
  resellerId: string;
  resellerStoreName: string;
  markupPercent: number;
  settlementUpi: UpiInfo | null;
  settlementBank: BankAccountInfo | null;
  lastSyncedAt: string | null;
  knownOrderIds: string[];
}

export type PartnerRole = 'reseller' | 'manufacturer';

export interface PartnerAccount {
  id: string;
  role: PartnerRole;
  fullName: string;
  businessName: string;
  mobile: string;
  city: string;
  upiId: string;
  gstOrBrand?: string;
  status: 'Active' | 'Pending';
  createdAt: string;
}

export type AppView =
  | 'store'
  | 'orders'
  | 'profile'
  | 'wishlist'
  | 'partners'
  | 'admin';
