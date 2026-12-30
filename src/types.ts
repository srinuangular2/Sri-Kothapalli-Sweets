export type CategorySlug =
  | 'desserts-sweets'
  | 'assorted-sweets-box'
  | 'snacks'
  | 'drinks-juice-bar'
  | 'namkeens'
  | 'biscuits'
  | 'special-cakes'
  | 'combos';

export interface Category {
  id: string;
  slug: CategorySlug;
  name: string;
  shortName: string;
  description: string;
  group: 'Sweets' | 'Juice Bar' | 'Bakery' | 'Snacks & Namkeens' | 'Combos';
  image: string;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  weight?: string;
}

export type CustomizationKind = 'weight' | 'juice' | 'cake' | 'standard';

export type ProductTag =
  | 'Bestseller'
  | 'Fresh Juice'
  | 'Gift Box'
  | 'Sugar-Free'
  | 'Fresh Today'
  | 'Eggless'
  | 'Festive';

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  categorySlug: CategorySlug;
  description: string;
  price: number;
  originalPrice?: number;
  image: string;
  isVeg: boolean;
  rating: number;
  reviewsCount: number;
  inStock: boolean;
  featured?: boolean;
  freshToday?: boolean;
  tags: ProductTag[];
  customizationKind: CustomizationKind;
  variants: ProductVariant[];
  shelfLife?: string;
}

export interface JuiceOptions {
  ice: 'No Ice' | 'Less Ice' | 'Regular Ice';
  sugar: 'No Sugar' | 'Less Sugar' | 'Regular Sugar';
}

export interface CakeOptions {
  eggless: boolean;
  message: string;
  flavourNote?: string;
}

export interface CartItem {
  cartKey: string;
  productId: string;
  name: string;
  categorySlug: CategorySlug;
  image: string;
  variantId: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  juiceOptions?: JuiceOptions;
  cakeOptions?: CakeOptions;
}

export type OrderStatus =
  | 'Order Placed'
  | 'Preparing Fresh'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Rejected';

export type PaymentMethod = 'UPI' | 'Card' | 'Net Banking' | 'COD';
export type UpiApp = 'GPay' | 'PhonePe' | 'Paytm';
export type DeliverySlotType = 'Express' | 'Scheduled';

export interface Address {
  id: string;
  label: 'Home' | 'Work' | 'Family' | 'Other';
  recipientName: string;
  phone: string;
  line1: string;
  landmark?: string;
  area: string;
  city: string;
  pincode: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  image: string;
  categorySlug: CategorySlug;
  customizationSummary?: string;
}

export interface StatusEvent {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  deliverySlot: DeliverySlotType;
  scheduledTime?: string;
  paymentMethod: PaymentMethod;
  upiApp?: UpiApp;
  paymentStatus: 'Paid' | 'Pending COD';
  address: Address;
  instructions?: string;
  status: OrderStatus;
  statusHistory: StatusEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'flat';
  value: number;
  maxDiscount?: number;
  minOrderValue: number;
  active: boolean;
  expiresAt?: string;
}

export interface DeliveryZone {
  id: string;
  areaName: string;
  pincode: string;
  deliveryFee: number;
  minOrderValue: number;
  etaMinutes: string;
  active: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  email?: string;
  addresses: Address[];
  createdAt: string;
}

export interface AnalyticsSummary {
  dailyRevenue: number;
  totalRevenue: number;
  todayOrdersCount: number;
  activeOrdersCount: number;
  averageOrderValue: number;
  categoryBreakdown: {
    group: string;
    revenue: number;
    orders: number;
    percentage: number;
  }[];
  peakHours: {
    hourLabel: string;
    orders: number;
    revenue: number;
  }[];
  topProducts: {
    name: string;
    quantity: number;
    revenue: number;
  }[];
}

export interface StoreBootstrap {
  store: {
    name: string;
    shortName: string;
    address: string;
    phone: string;
    whatsappNumber: string;
    hours: string;
    tagline: string;
    googleRating: number;
    deliveryRating: number;
    freeDeliveryThreshold: number;
    gstRate: number;
  };
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  deliveryZones: DeliveryZone[];
}
