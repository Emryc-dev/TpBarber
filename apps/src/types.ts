export type AppRoute =
  | '/'
  | '/store'
  | `/store/${string}`
  | '/profile'
  | `/${string}`;

export type ClientDashboardSection =
  | 'overview'
  | 'orders'
  | 'loyalty'
  | 'appointments';

export type ParsedRoute =
  | { page: 'landing' }
  | { page: 'store' }
  | { page: 'product'; slug: string }
  | { page: 'profile' }
  | { page: 'admin' };

export type ServiceCategory = 'All' | 'Haircuts' | 'Beard Care' | 'Packages';

export interface ServiceItem {
  id: string;
  name: string;
  category: Exclude<ServiceCategory, 'All'>;
  durationMin: number;
  priceFCFA: number;
  points: number;
  description: string;
  detailNote: string;
  protocol: [string, string, string];
  image: string;
  imagePosition?: string;
}

export type ProductCategory =
  | 'All'
  | 'Beard Care'
  | 'Hair Styling'
  | 'Shampoos & Wash'
  | 'Tools & Kits';

export type ProductSortOption = 'featured' | 'price-asc' | 'price-desc';

export type StudioArtworkVariant = 'balm' | 'detox' | 'brush';

export interface StoreProduct {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'All'>;
  volume: string;
  priceFCFA: number;
  originalPriceFCFA?: number;
  points: number;
  tag?: 'PROMO' | 'BESTSELLER';
  stock: number;
  shortDesc: string;
  ingredients: string[];
  barberTip: string;
  image?: string;
  artworkVariant?: StudioArtworkVariant;
  isFastDeal?: boolean;
}

export type PromotionTargetType = 'product' | 'global';

export type PromotionDurationHours = 24 | 48 | 168;

export interface StorePromotion {
  id: string;
  title: string;
  targetType: PromotionTargetType;
  productId?: string;
  discountPercent: number;
  promoStockLimit: number;
  promoStockRemaining: number;
  durationHours: PromotionDurationHours;
  expiresAtISO: string;
  active: boolean;
  createdAtISO: string;
}

export interface EffectiveStoreProduct extends StoreProduct {
  basePriceFCFA: number;
  promoDiscountPct?: number;
  activePromoId?: string;
  promoTitle?: string;
  promoStockLimit?: number;
  promoStockRemaining?: number;
  promoExpiresAtISO?: string;
}

export interface ActiveFastDeal {
  promotion: StorePromotion;
  product: EffectiveStoreProduct;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export type DeliveryMethod = 'pickup' | 'delivery';

export type AppointmentStatus = 'upcoming' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  serviceIds: string[];
  serviceNames: string[];
  customNote?: string;
  dateISO: string;
  timeSlot: string;
  durationMin: number;
  totalFCFA: number;
  pointsEarned: number;
  status: AppointmentStatus;
  reviewed: boolean;
  createdAtISO: string;
}

export interface LoyaltyTransaction {
  id: string;
  type: 'earned' | 'redeemed';
  points: number;
  label: string;
  dateISO: string;
}

export interface Review {
  id: string;
  appointmentId?: string;
  authorName: string;
  authorLocation: string;
  serviceName: string;
  rating: number;
  comment: string;
  dateISO: string;
  verified: boolean;
}

export type OrderStatus =
  | 'Pending Payment'
  | 'Ready at Salon'
  | 'Out for Delivery'
  | 'Completed'
  | 'Returned'
  | 'Payment Failed';

export interface StoreOrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPriceFCFA: number;
}

export interface StoreOrder {
  id: string;
  items: StoreOrderItem[];
  deliveryMethod: DeliveryMethod;
  subtotalFCFA: number;
  deliveryFeeFCFA: number;
  discountFCFA: number;
  redeemedPoints: number;
  earnedPoints: number;
  finalFCFA: number;
  status: OrderStatus;
  paymentStatus?: 'PENDING' | 'SUCCESS' | 'FAILED';
  createdAtISO: string;
}

export interface UserProfile {
  id?: string;
  name: string;
  email: string;
  provider: 'google' | 'email' | 'apple';
  initials: string;
  avatarUrl?: string | null;
  phone: string;
  points: number;
  memberSince: string;
}

export interface PendingBooking {
  serviceIds: string[];
  customNote?: string;
  dateISO: string;
  timeSlot: string;
}
