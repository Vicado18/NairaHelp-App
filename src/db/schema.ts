import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, real, serial, text, timestamp } from 'drizzle-orm/pg-core';

// 1. Users table (synced with Firebase Auth & OAuth providers)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name'),
  phone: text('phone'),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('customer'), // 'customer' | 'provider' | 'rider' | 'admin'
  avatarUrl: text('avatar_url'),
  authProvider: text('auth_provider').default('google'),
  streetAddress: text('street_address'),
  postalCode: text('postal_code'),
  city: text('city').default('Port Harcourt'),
  neighborhood: text('neighborhood').default('Old GRA'),
  isPhoneVerified: boolean('is_phone_verified').default(false),
  faceVerified: boolean('face_verified').default(false),
  faceVerificationData: text('face_verification_data'),
  status: text('status').default('active'), // 'active' | 'suspended' | 'banned'
  emailAlertsEnabled: boolean('email_alerts_enabled').default(true),
  ninNumber: text('nin_number'),
  bankName: text('bank_name'),
  accountNumber: text('account_number'),
  accountName: text('account_name'),
  atmCardHolderName: text('atm_card_holder_name'),
  atmCardLast4: text('atm_card_last4'),
  atmCardExpiry: text('atm_card_expiry'),
  atmCardBrand: text('atm_card_brand').default('VerV / Mastercard'),
  walletBalance: integer('wallet_balance').default(0),
  lastLoginIp: text('last_login_ip').default('102.89.34.112'),
  deviceInfo: text('device_info').default('Chrome 130 / macOS Sonoma'),
  lastLoginAt: timestamp('last_login_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 2. Customer Profiles
export const customerProfiles = pgTable('customer_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  preferences: text('preferences'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 3. Provider Profiles
export const providerProfiles = pgTable('provider_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  businessName: text('business_name').notNull(),
  specialty: text('specialty').default('General Skilled Service'),
  bio: text('bio'),
  verificationStatus: text('verification_status').notNull().default('verified'), // 'unverified' | 'pending' | 'verified' | 'rejected' | 'suspended' | 'banned'
  rating: text('rating').default('5.0'),
  completedJobs: integer('completed_jobs').default(0),
  responseRate: text('response_rate').default('98%'),
  responseTime: text('response_time').default('15 mins'),
  serviceRadius: integer('service_radius').default(15),
  latitude: real('latitude').default(4.8156),
  longitude: real('longitude').default(7.0498),
  bankName: text('bank_name'),
  accountNumber: text('account_number'),
  accountName: text('account_name'),
  atmCardHolderName: text('atm_card_holder_name'),
  atmCardLast4: text('atm_card_last4'),
  atmCardExpiry: text('atm_card_expiry'),
  availableBalance: integer('available_balance').default(0),
  pendingBalance: integer('pending_balance').default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

// 4. Categories
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  icon: text('icon').notNull(),
  description: text('description'),
  active: boolean('active').default(true),
});

// 5. Services
export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  providerId: integer('provider_id').references(() => providerProfiles.id).notNull(),
  categoryId: integer('category_id').references(() => categories.id).notNull(),
  name: text('name').notNull(),
  description: text('description'),
  priceFrom: integer('price_from').notNull(),
  priceTo: integer('price_to').notNull(),
  duration: text('duration').default('1 - 2 hours'),
  active: boolean('active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// 6. Service Requests
export const serviceRequests = pgTable('service_requests', {
  id: serial('id').primaryKey(),
  customerId: integer('customer_id').references(() => users.id).notNull(),
  categoryId: integer('category_id').references(() => categories.id),
  title: text('title').notNull(),
  description: text('description').notNull(),
  location: text('location').notNull(),
  latitude: real('latitude'),
  longitude: real('longitude'),
  preferredDate: text('preferred_date').notNull(),
  preferredTime: text('preferred_time').notNull(),
  budget: integer('budget'),
  urgency: text('urgency').default('normal'),
  status: text('status').default('open'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 7. Bookings / Live Orders
export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id'),
  customerId: integer('customer_id').references(() => users.id).notNull(),
  providerId: integer('provider_id').references(() => providerProfiles.id).notNull(),
  serviceId: integer('service_id').references(() => services.id).notNull(),
  scheduledAt: text('scheduled_at').notNull(),
  status: text('status').notNull().default('pending'),
  location: text('location').notNull(),
  subtotal: integer('subtotal').notNull(),
  platformFee: integer('platform_fee').notNull(),
  total: integer('total').notNull(),
  providerAmount: integer('provider_amount').notNull(),
  notes: text('notes'),
  assignedRiderName: text('assigned_rider_name').default('Chidi Eze (Dispatch #PH-04)'),
  assignedRiderPhone: text('assigned_rider_phone').default('+234 806 231 9980'),
  gpsLat: real('gps_lat').default(4.8156),
  gpsLng: real('gps_lng').default(7.0498),
  gpsRouteHistory: text('gps_route_history'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 8. Payments
export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id').references(() => bookings.id).notNull(),
  customerId: integer('customer_id').references(() => users.id).notNull(),
  amount: integer('amount').notNull(),
  providerReference: text('provider_reference').notNull(),
  status: text('status').notNull().default('successful'),
  paymentMethod: text('payment_method').default('paystack_card'),
  paidAt: timestamp('paid_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 9. Payouts / Withdrawals
export const payouts = pgTable('payouts', {
  id: serial('id').primaryKey(),
  providerId: integer('provider_id').references(() => providerProfiles.id).notNull(),
  bookingId: integer('booking_id').references(() => bookings.id),
  amount: integer('amount').notNull(),
  status: text('status').notNull().default('eligible'), // 'pending' | 'eligible' | 'processing' | 'paid' | 'rejected'
  payoutReference: text('payout_reference'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 10. Reviews
export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id').references(() => bookings.id).notNull(),
  reviewerId: integer('reviewer_id').references(() => users.id).notNull(),
  revieweeId: integer('reviewee_id').references(() => users.id).notNull(),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull(),
  qualityRating: integer('quality_rating').default(5),
  punctualityRating: integer('punctuality_rating').default(5),
  createdAt: timestamp('created_at').defaultNow(),
});

// 11. Conversations
export const conversations = pgTable('conversations', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id').references(() => bookings.id),
  customerId: integer('customer_id').references(() => users.id).notNull(),
  providerId: integer('provider_id').references(() => users.id).notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 12. Messages
export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  conversationId: integer('conversation_id').references(() => conversations.id).notNull(),
  senderId: integer('sender_id').references(() => users.id).notNull(),
  message: text('message').notNull(),
  attachmentUrl: text('attachment_url'),
  readAt: timestamp('read_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 13. Notifications
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  type: text('type').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  read: boolean('read').default(false),
  emailSent: boolean('email_sent').default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

// 14. Disputes
export const disputes = pgTable('disputes', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id').references(() => bookings.id).notNull(),
  openedBy: integer('opened_by').references(() => users.id).notNull(),
  reason: text('reason').notNull(),
  description: text('description').notNull(),
  status: text('status').default('open'),
  resolution: text('resolution'),
  createdAt: timestamp('created_at').defaultNow(),
  resolvedAt: timestamp('resolved_at'),
});

// 15. Verification Requests
export const verificationRequests = pgTable('verification_requests', {
  id: serial('id').primaryKey(),
  providerId: integer('provider_id').references(() => providerProfiles.id).notNull(),
  ninOrBvn: text('nin_or_bvn'),
  idType: text('id_type').default('National ID (NIN)'),
  documentUrl: text('document_url'),
  status: text('status').default('pending'),
  rejectionReason: text('rejection_reason'),
  submittedAt: timestamp('submitted_at').defaultNow(),
  reviewedAt: timestamp('reviewed_at'),
});

// 16. Platform Settings
export const platformSettings = pgTable('platform_settings', {
  id: serial('id').primaryKey(),
  platformFeePercentage: integer('platform_fee_percentage').default(5),
  currency: text('currency').default('NGN'),
  defaultServiceRadius: integer('default_service_radius').default(15),
  emergencyContact: text('emergency_contact').default('+234 814 793 5723'),
  supportEmail: text('support_email').default('vicadosmart22@gmail.com'),
  supportPhone: text('support_phone').default('08147935723'),
  supportWhatsapp: text('support_whatsapp').default('+234 814 793 5723'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 17. Audit & Activity Logs (Every action logged with user real name, IP, and 2nd copy of email sent)
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  adminId: integer('admin_id').references(() => users.id),
  userRealName: text('user_real_name').default('System / Root Admin'),
  ipAddress: text('ip_address').default('102.89.34.112'),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  details: text('details'),
  emailCopySent: text('email_copy_sent'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 18. Isolated Root Admin Credentials & Multi-Layer Security State
export const adminCredentials = pgTable('admin_credentials', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull(),
  passwordHash: text('password_hash').notNull(),
  pinHash: text('pin_hash').notNull(),
  secretKeyHash: text('secret_key_hash').notNull(),
  currentOtp: text('current_otp'),
  otpExpiresAt: timestamp('otp_expires_at'),
  failedAttempts: integer('failed_attempts').default(0),
  lockedUntil: timestamp('locked_until'),
  lastLoginAt: timestamp('last_login_at'),
  lastLoginIp: text('last_login_ip'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 19. Webhook Logs (Paystack / Monnify Financial Control)
export const webhookLogs = pgTable('webhook_logs', {
  id: serial('id').primaryKey(),
  provider: text('provider').notNull().default('Paystack'),
  eventType: text('event_type').notNull(),
  reference: text('reference').notNull(),
  amount: integer('amount').notNull(),
  status: text('status').notNull().default('verified'),
  payloadJson: text('payload_json').notNull(),
  receivedAt: timestamp('received_at').defaultNow(),
});

// 20. Broadcast Center Logs
export const broadcastMessages = pgTable('broadcast_messages', {
  id: serial('id').primaryKey(),
  targetAudience: text('target_audience').notNull(), // 'all_customers' | 'all_vendors' | 'all_riders' | 'specific_user'
  targetUserId: integer('target_user_id'),
  channels: text('channels').notNull().default('push,in_app,email'),
  title: text('title').notNull(),
  message: text('message').notNull(),
  sentByAdmin: text('sent_by_admin').default('vicadosmart22@gmail.com'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 21. Customer Care Inbox Tickets
export const customerCareTickets = pgTable('customer_care_tickets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id'),
  userName: text('user_name').notNull(),
  userEmail: text('user_email').notNull(),
  userPhone: text('user_phone'),
  category: text('category').notNull().default('complaint'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('open'), // 'open' | 'replied' | 'resolved'
  adminReply: text('admin_reply'),
  createdAt: timestamp('created_at').defaultNow(),
  repliedAt: timestamp('replied_at'),
});

// ------------------------------------------------------------------
// NIGERIAN PERSONAL & ARTISAN FINANCIAL SUITE TABLES
// (Monetary values stored as integer Naira or exact Kobo to prevent floating-point drift)
// ------------------------------------------------------------------

// 22. Financial Profiles
export const financialProfiles = pgTable('financial_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull().unique(),
  monthlyIncomeTarget: integer('monthly_income_target').default(250000),
  monthlyExpenseLimit: integer('monthly_expense_limit').default(180000),
  monthlySavingsTarget: integer('monthly_savings_target').default(40000),
  employmentType: text('employment_type').default('Freelancer / Artisan / SME'),
  financialGoalSummary: text('financial_goal_summary').default('Build 6-month emergency fund & grow business capital'),
  currency: text('currency').default('NGN'),
  updatedAt: timestamp('updated_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 23. Monthly Budgets
export const budgets = pgTable('budgets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  monthYear: text('month_year').notNull(), // e.g., '2026-10'
  plannedIncome: integer('planned_income').notNull().default(250000),
  plannedExpenses: integer('planned_expenses').notNull().default(180000),
  plannedSavings: integer('planned_savings').notNull().default(40000),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 24. Budget Categories (Limits per spending category)
export const budgetCategories = pgTable('budget_categories', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  budgetId: integer('budget_id').references(() => budgets.id),
  category: text('category').notNull(), // 'Food' | 'Transport' | 'Rent' | 'Utilities' | 'Education' | 'Health' | 'Business' | 'Family' | 'Entertainment' | 'Other'
  monthlyLimit: integer('monthly_limit').notNull(),
  alertThresholdPct: integer('alert_threshold_pct').default(80),
  createdAt: timestamp('created_at').defaultNow(),
});

// 25. Income Records
export const incomeRecords = pgTable('income_records', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  title: text('title').notNull(),
  source: text('source').notNull().default('Service Job / Salary / Side Hustle'),
  amount: integer('amount').notNull(), // Integer NGN
  frequency: text('frequency').notNull().default('monthly'), // 'daily' | 'weekly' | 'monthly' | 'one_time'
  receivedDate: text('received_date').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 26. Expense Records
export const expenseRecords = pgTable('expense_records', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  title: text('title').notNull(),
  category: text('category').notNull().default('Food'), // 'Food' | 'Transport' | 'Rent' | 'Utilities' | 'Education' | 'Health' | 'Business' | 'Family' | 'Entertainment' | 'Other'
  amount: integer('amount').notNull(), // Integer NGN
  frequency: text('frequency').notNull().default('daily'), // 'daily' | 'weekly' | 'monthly' | 'one_time'
  spentDate: text('spent_date').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 27. Savings Goals
export const savingsGoals = pgTable('savings_goals', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  goalName: text('goal_name').notNull(),
  category: text('category').notNull().default('Emergency fund'), // 'Emergency fund' | 'Rent' | 'School fees' | 'Business capital' | 'Phone' | 'Laptop' | 'Travel' | 'Personal goal'
  targetAmount: integer('target_amount').notNull(),
  currentAmount: integer('current_amount').notNull().default(0),
  targetDate: text('target_date').notNull(),
  status: text('status').notNull().default('active'), // 'active' | 'completed'
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 28. Verified Nigerian Opportunities (Grants, Skills, Federal/State Programs, Jobs)
export const opportunities = pgTable('opportunities', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(), // 'Government/NGO programs' | 'Skills programs' | 'Small-business resources' | 'Scholarships' | 'Jobs' | 'Freelance opportunities' | 'Training'
  eligibility: text('eligibility').notNull(),
  location: text('location').notNull().default('Nigeria (Nationwide)'),
  deadline: text('deadline').default('Ongoing Application'),
  officialSource: text('official_source').notNull(),
  applicationLink: text('application_link').notNull(),
  verified: boolean('verified').default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// 29. User Saved / Applied Opportunities
export const userOpportunities = pgTable('user_opportunities', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  opportunityId: integer('opportunity_id').references(() => opportunities.id).notNull(),
  status: text('status').notNull().default('saved'), // 'saved' | 'applied'
  createdAt: timestamp('created_at').defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  customerProfile: one(customerProfiles, {
    fields: [users.id],
    references: [customerProfiles.userId],
  }),
  providerProfile: one(providerProfiles, {
    fields: [users.id],
    references: [providerProfiles.userId],
  }),
  bookingsAsCustomer: many(bookings),
  notifications: many(notifications),
}));

export const providerProfilesRelations = relations(providerProfiles, ({ one, many }) => ({
  user: one(users, {
    fields: [providerProfiles.userId],
    references: [users.id],
  }),
  services: many(services),
  bookings: many(bookings),
  payouts: many(payouts),
  verificationRequests: many(verificationRequests),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  services: many(services),
}));

export const servicesRelations = relations(services, ({ one }) => ({
  provider: one(providerProfiles, {
    fields: [services.providerId],
    references: [providerProfiles.id],
  }),
  category: one(categories, {
    fields: [services.categoryId],
    references: [categories.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  customer: one(users, {
    fields: [bookings.customerId],
    references: [users.id],
  }),
  provider: one(providerProfiles, {
    fields: [bookings.providerId],
    references: [providerProfiles.id],
  }),
  service: one(services, {
    fields: [bookings.serviceId],
    references: [services.id],
  }),
  payment: one(payments),
  reviews: many(reviews),
  disputes: many(disputes),
}));
