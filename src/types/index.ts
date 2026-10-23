export type UserRole = 'customer' | 'provider' | 'admin';

export interface User {
  id: number;
  uid: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  role: UserRole;
  avatarUrl: string | null;
  authProvider: string | null;
  streetAddress?: string | null;
  postalCode?: string | null;
  city: string | null;
  neighborhood: string | null;
  ninNumber?: string | null;
  faceVerified?: boolean;
  bankName?: string | null;
  accountNumber?: string | null;
  accountName?: string | null;
  atmCardHolderName?: string | null;
  atmCardLast4?: string | null;
  atmCardExpiry?: string | null;
  atmCardBrand?: string | null;
  walletBalance?: number;
  isPhoneVerified: boolean;
  status: string;
  emailAlertsEnabled: boolean;
  createdAt: string;
}

export interface ProviderProfile {
  id: number;
  userId: number;
  businessName: string;
  specialty?: string | null;
  bio: string | null;
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected' | 'suspended';
  rating: string;
  completedJobs: number;
  responseRate: string;
  responseTime: string;
  serviceRadius: number;
  latitude: number | null;
  longitude: number | null;
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  atmCardHolderName?: string | null;
  atmCardLast4?: string | null;
  atmCardExpiry?: string | null;
  availableBalance: number;
  pendingBalance: number;
  createdAt: string;
  user?: {
    fullName: string | null;
    email?: string | null;
    avatarUrl: string | null;
    streetAddress?: string | null;
    postalCode?: string | null;
    city: string | null;
    neighborhood: string | null;
    phone: string | null;
    faceVerified?: boolean;
  };
  services?: Service[];
  reviews?: Review[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string;
  description: string | null;
  active: boolean;
}

export interface Service {
  id: number;
  providerId: number;
  categoryId: number;
  name: string;
  description: string | null;
  priceFrom: number;
  priceTo: number;
  duration: string;
  active: boolean;
}

export interface Booking {
  id: number;
  requestId: number | null;
  customerId: number;
  providerId: number;
  serviceId: number;
  scheduledAt: string;
  status: 'pending' | 'accepted' | 'rejected' | 'scheduled' | 'on_the_way' | 'arrived' | 'in_progress' | 'completed' | 'customer_confirmed' | 'cancelled' | 'disputed';
  location: string;
  subtotal: number;
  platformFee: number;
  total: number;
  providerAmount: number;
  notes: string | null;
  createdAt: string;
  provider?: ProviderProfile;
  customer?: User;
  service?: Service;
}

export interface NotificationItem {
  id: number;
  userId: number;
  type: string;
  title: string;
  body: string;
  read: boolean;
  emailSent: boolean;
  createdAt: string;
}

export interface Review {
  id: number;
  bookingId: number;
  reviewerId: number;
  revieweeId: number;
  rating: number;
  comment: string;
  qualityRating?: number;
  punctualityRating?: number;
  reviewerName?: string;
  reviewerAvatar?: string | null;
  createdAt: string;
}

export interface DisputeItem {
  id: number;
  bookingId: number;
  openedBy: number;
  reason: string;
  description: string;
  status: 'open' | 'under_review' | 'resolved' | 'escalated';
  resolution: string | null;
  createdAt: string;
  resolvedAt: string | null;
  booking?: Booking;
  user?: User;
}

export interface VerificationRequest {
  id: number;
  providerId: number;
  ninOrBvn: string | null;
  idType: string;
  documentUrl: string | null;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason: string | null;
  submittedAt: string;
  provider?: ProviderProfile;
  user?: User;
}
