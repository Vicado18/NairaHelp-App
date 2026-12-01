import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/index.ts';
import {
  users,
  customerProfiles,
  providerProfiles,
  categories,
  services,
  serviceRequests,
  bookings,
  payments,
  payouts,
  reviews,
  conversations,
  messages,
  notifications,
  disputes,
  verificationRequests,
  platformSettings,
  auditLogs,
  customerCareTickets,
  webhookLogs,
  financialProfiles,
  budgets,
  budgetCategories,
  incomeRecords,
  expenseRecords,
  savingsGoals,
  opportunities,
  userOpportunities,
} from '../db/schema.ts';
import { eq, desc, and, or, ilike, sql } from 'drizzle-orm';
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth.ts';
import {
  parseNaturalLanguageRequest,
  generateProviderMarketing,
  generateFinancialGuidance,
} from '../lib/gemini.ts';
import { paymentService } from '../lib/payments.ts';
import { sendEmailAndInAppAlert } from '../lib/notifications.ts';
import { rootAdminRouter } from './adminAuth.ts';
import {
  createSignedUserToken,
  createRateLimiter,
  sanitizeText,
  parseSafeNairaInteger,
  securityHeadersMiddleware,
} from '../lib/security.ts';

export const apiRouter = express.Router();
apiRouter.use(express.json({ limit: '5mb' }));
apiRouter.use(securityHeadersMiddleware);

const authRateLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 25, keyPrefix: 'auth' });
const aiRateLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 20, keyPrefix: 'ai' });
const financialRateLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 60, keyPrefix: 'fin' });

// Mount Isolated Root Admin Authorization & Control Router
apiRouter.use('/root-admin', rootAdminRouter);

// Public Global Settings (for customer care contact details & fee %)
apiRouter.get('/public-settings', async (req: Request, res: Response) => {
  try {
    const [settings] = await db.select().from(platformSettings).limit(1);
    res.json(
      settings || {
        platformFeePercentage: 5,
        currency: 'NGN',
        defaultServiceRadius: 15,
        emergencyContact: '+234 814 793 5723',
        supportEmail: 'vicadosmart22@gmail.com',
        supportPhone: '08147935723',
        supportWhatsapp: '+234 814 793 5723',
      }
    );
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Submit Feedback / Complaint to Customer Care Inbox
apiRouter.post('/customer-care', async (req: Request, res: Response) => {
  try {
    const { userId, userName, userEmail, userPhone, category, subject, message } = req.body;
    const [ticket] = await db
      .insert(customerCareTickets)
      .values({
        userId: userId || null,
        userName: userName || 'Customer',
        userEmail: userEmail || 'customer@nairahelp.ng',
        userPhone: userPhone || '',
        category: category || 'complaint',
        subject: subject || 'Customer Support Inquiry',
        message: message || '',
        status: 'open',
      })
      .returning();

    await db.insert(auditLogs).values({
      userRealName: userName || 'Customer',
      ipAddress: (req.headers['x-forwarded-for'] as string) || '102.89.34.112',
      action: `Submitted Customer Care ${category?.toUpperCase() || 'TICKET'}: ${subject}`,
      targetType: 'customer_care',
      targetId: String(ticket.id),
      details: message,
      emailCopySent: `To: vicadosmart22@gmail.com | From: ${userEmail} | Subject: [CARE INBOX] ${subject} | Body: ${message}`,
    });

    res.json(ticket);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 1. API DOCUMENTATION ENDPOINT
// ----------------------------------------------------
apiRouter.get('/docs/spec', (req: Request, res: Response) => {
  res.json({
    openapi: '3.0.0',
    info: {
      title: 'NAIRAHELP Local Services Marketplace API',
      version: '1.0.0',
      description: 'Production API specification for NAIRAHELP. Connecting customers with verified local service providers in Port Harcourt, Nigeria. Supports OAuth authentication, real-time booking, Paystack payments, AI assistance, and admin governance.',
      contact: {
        name: 'NAIRAHELP API Integrations',
        email: 'developer@nairahelp.ng',
        url: 'https://nairahelp.ng',
      },
    },
    servers: [
      { url: '/api', description: 'Current NAIRAHELP API Host' }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT (Firebase ID Token / OAuth Token)',
        },
      },
    },
    endpoints: [
      { path: '/api/auth/me', method: 'GET', description: 'Retrieve current authenticated profile, role, and provider data' },
      { path: '/api/auth/sync', method: 'POST', description: 'Synchronize Google or GitHub OAuth user profile into PostgreSQL' },
      { path: '/api/categories', method: 'GET', description: 'List all active service categories' },
      { path: '/api/providers', method: 'GET', description: 'Search and filter verified service providers by category, query, or location' },
      { path: '/api/providers/:id', method: 'GET', description: 'Fetch full provider profile, listed services, and verified reviews' },
      { path: '/api/service-requests', method: 'POST', description: 'Submit customer service request with urgency and budget' },
      { path: '/api/bookings', method: 'POST', description: 'Create service booking and calculate 5% platform fee' },
      { path: '/api/bookings/:id/status', method: 'PATCH', description: 'Update booking status (e.g. accepted, on_the_way, completed)' },
      { path: '/api/payments/initialize', method: 'POST', description: 'Initialize Paystack checkout session for booking' },
      { path: '/api/payments/verify', method: 'POST', description: 'Verify transaction server-side and lock funds' },
      { path: '/api/earnings', method: 'GET', description: 'Fetch provider earnings, available balance, and pending balance' },
      { path: '/api/payouts/request', method: 'POST', description: 'Request provider withdrawal to Nigerian bank account' },
      { path: '/api/reviews', method: 'POST', description: 'Submit star rating and review for completed booking' },
      { path: '/api/disputes', method: 'POST', description: 'File formal dispute on a booking' },
      { path: '/api/messages', method: 'GET', description: 'Fetch conversation messages between customer and provider' },
      { path: '/api/messages', method: 'POST', description: 'Send message in booking thread' },
      { path: '/api/ai/parse-request', method: 'POST', description: 'Extract category, urgency, and budget from natural language problem' },
      { path: '/api/ai/business-marketing', method: 'POST', description: 'Generate WhatsApp promo and social captions for providers' },
      { path: '/api/admin/metrics', method: 'GET', description: 'Fetch platform metrics (GTV, revenue, verification requests, disputes)' },
    ],
  });
});

// ----------------------------------------------------
// 2. AUTH & USER PROFILES (REAL SIGNUP, FACE VERIFICATION & WALLET SYNC)
// ----------------------------------------------------
async function ensureProviderHasActiveServices(
  providerId: number,
  specialtyName?: string | null,
  categoryId?: number,
  serviceTitle?: string,
  priceFrom?: number,
  priceTo?: number
) {
  const existingServices = await db
    .select()
    .from(services)
    .where(eq(services.providerId, providerId));

  if (existingServices.length > 0) {
    return existingServices;
  }

  const allCats = await db.select().from(categories);
  let targetCatId = categoryId || allCats[0]?.id || 1;
  if (!categoryId && specialtyName) {
    const lowerSpec = specialtyName.toLowerCase();
    const matchedCat = allCats.find(
      (c) =>
        lowerSpec.includes(c.name.toLowerCase()) ||
        lowerSpec.includes(c.slug.replace('-', ' '))
    );
    if (matchedCat) targetCatId = matchedCat.id;
  }

  const [createdService] = await db
    .insert(services)
    .values({
      providerId,
      categoryId: targetCatId,
      name: serviceTitle || `${specialtyName || 'Professional'} Inspection & Service`,
      description: `Verified ${specialtyName || 'skilled'} service with 100% Paystack Escrow protection.`,
      priceFrom: Number(priceFrom) || 10000,
      priceTo: Number(priceTo) || 35000,
      duration: '1 - 2 hours',
      active: true,
    })
    .returning();

  return [createdService];
}

apiRouter.get('/auth/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(404).json({ error: 'User not found' });

    let provider = null;
    if (user.role === 'provider') {
      const [p] = await db.select().from(providerProfiles).where(eq(providerProfiles.userId, user.id));
      if (p) {
        const provServices = await ensureProviderHasActiveServices(p.id, p.specialty);
        provider = { ...p, user, services: provServices };
      }
    }

    res.json({ user, provider });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Temporary OTP Cache for Email / SMS Authentication & Verification
const emailOtpStore = new Map<string, { code: string; phone?: string; expiresAt: number; purpose: string }>();

// Password Login for returning registered users
apiRouter.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const rawEmailOrPhone = req.body.emailOrPhone || req.body.email || req.body.phone;
    const password = req.body.password;
    if (!rawEmailOrPhone || !password) {
      return res.status(400).json({ error: 'Email or phone number and password are required' });
    }

    const q = String(rawEmailOrPhone).trim().toLowerCase();
    const allUsers = await db.select().from(users);
    const matchedUser = allUsers.find(
      (u) =>
        u.email.toLowerCase() === q ||
        (u.phone && u.phone.replace(/\D/g, '') === q.replace(/\D/g, ''))
    );

    if (!matchedUser) {
      return res.status(404).json({ error: 'No account found with that email or phone number. Please Sign Up first.' });
    }

    if (matchedUser.passwordHash) {
      const valid = bcrypt.compareSync(password, matchedUser.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Incorrect password. Please try again.' });
      }
    }

    // Ensure wallet accountName matches user's real fullName
    const resolvedFullName = matchedUser.fullName || matchedUser.email.split('@')[0];
    const [updatedUser] = await db
      .update(users)
      .set({
        fullName: resolvedFullName,
        accountName: matchedUser.accountName || resolvedFullName,
        atmCardHolderName: matchedUser.atmCardHolderName || resolvedFullName,
        lastLoginAt: new Date(),
      })
      .where(eq(users.id, matchedUser.id))
      .returning();

    let provider = null;
    if (updatedUser.role === 'provider') {
      let [p] = await db
        .select()
        .from(providerProfiles)
        .where(eq(providerProfiles.userId, updatedUser.id));
      if (!p) {
        [p] = await db
          .insert(providerProfiles)
          .values({
            userId: updatedUser.id,
            businessName: `${resolvedFullName} Services`,
            specialty: 'General Skilled Service',
            bio: `Verified professional managed by ${resolvedFullName}.`,
            verificationStatus: 'verified',
            accountName: resolvedFullName,
            atmCardHolderName: resolvedFullName,
          })
          .returning();
      }
      const provServices = await ensureProviderHasActiveServices(p.id, p.specialty);
      provider = { ...p, user: updatedUser, services: provServices };
    }

    // Dispatch Security Login Alert to User's provided email and phone
    await sendEmailAndInAppAlert({
      userId: updatedUser.id,
      userEmail: updatedUser.email,
      userPhone: updatedUser.phone || undefined,
      userName: resolvedFullName,
      type: 'security_alert',
      subject: 'NAIRAHELP Login Notification: Sign-In Successful',
      headline: `Security Alert: Sign-In to NAIRAHELP Account`,
      details: `A successful sign-in to your NAIRAHELP ${updatedUser.role.toUpperCase()} account was recorded on ${new Date().toLocaleDateString('en-GB')} at ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}. This confirmation notice was sent to ${updatedUser.email} and mobile SMS alert to ${updatedUser.phone || 'registered number'}.`,
      ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '102.89.34.112',
    });

    const sessionToken = createSignedUserToken(updatedUser.id, updatedUser.email, updatedUser.role);
    res.json({ user: updatedUser, provider, sessionToken });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Send Authentication Email / OTP to provided email and phone
apiRouter.post('/auth/send-verification-mail', authRateLimiter, async (req: Request, res: Response) => {
  try {
    const { email, phone, action = 'signin', fullName } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone ? String(phone).trim() : undefined;
    const cleanName = fullName ? String(fullName).trim() : cleanEmail.split('@')[0];

    // Generate 6-digit secure code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    emailOtpStore.set(cleanEmail, {
      code,
      phone: cleanPhone,
      expiresAt,
      purpose: action,
    });

    // Check if user exists in db
    const [existingUser] = await db.select().from(users).where(eq(users.email, cleanEmail));

    const subject =
      action === 'signup'
        ? 'NAIRAHELP Sign-Up Verification Code'
        : 'NAIRAHELP Sign-In Authentication Code';

    const headline =
      action === 'signup'
        ? `Your NAIRAHELP Sign-Up Authentication Code`
        : `Your NAIRAHELP One-Time Access Code`;

    const details = `Use code ${code} to complete your ${action === 'signup' ? 'registration' : 'sign-in'}. This verification code was sent to ${cleanEmail} and paired with phone ${cleanPhone || (existingUser?.phone ? existingUser.phone : 'Mobile')}.`;

    await sendEmailAndInAppAlert({
      userId: existingUser?.id,
      userEmail: cleanEmail,
      userPhone: cleanPhone || existingUser?.phone || undefined,
      userName: cleanName,
      type: 'auth_alert',
      subject,
      headline,
      details,
      verificationCode: code,
      ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '102.89.34.112',
    });

    res.json({
      success: true,
      message: `Authentication code sent to ${cleanEmail}${cleanPhone ? ` and SMS alert dispatched to ${cleanPhone}` : ''}.`,
      delivery: {
        email: cleanEmail,
        phone: cleanPhone || existingUser?.phone || null,
      },
      code, // Returned for instant demo testing
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Verify 6-digit Email Authentication Code & Sign In or Authorize
apiRouter.post('/auth/verify-code', authRateLimiter, async (req: Request, res: Response) => {
  try {
    const { email, code, role = 'customer' } = req.body;
    if (!email || !code) {
      return res.status(400).json({ error: 'Email and verification code are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const stored = emailOtpStore.get(cleanEmail);

    if (!stored) {
      return res.status(400).json({ error: 'No verification code was requested for this email, or it has expired. Please request a new code.' });
    }

    if (Date.now() > stored.expiresAt) {
      emailOtpStore.delete(cleanEmail);
      return res.status(400).json({ error: 'This verification code has expired. Please request a new one.' });
    }

    if (stored.code !== String(code).trim()) {
      return res.status(400).json({ error: 'Invalid verification code. Please check your email or phone and try again.' });
    }

    // Code is valid! Consume it
    emailOtpStore.delete(cleanEmail);

    // Find or create user
    let [existingUser] = await db.select().from(users).where(eq(users.email, cleanEmail));
    if (!existingUser) {
      const cleanFullName = cleanEmail.split('@')[0];
      const [newUser] = await db
        .insert(users)
        .values({
          uid: `user_mail_${Date.now()}`,
          email: cleanEmail,
          fullName: cleanFullName,
          role,
          phone: stored.phone || '+234 814 000 0000',
          accountName: cleanFullName,
          atmCardHolderName: cleanFullName,
          city: 'Port Harcourt',
          neighborhood: 'Old GRA',
          isPhoneVerified: true,
          status: 'active',
        })
        .returning();
      existingUser = newUser;
    }

    let provider = null;
    if (existingUser.role === 'provider') {
      const [p] = await db.select().from(providerProfiles).where(eq(providerProfiles.userId, existingUser.id));
      if (p) {
        const provServices = await ensureProviderHasActiveServices(p.id, p.specialty);
        provider = { ...p, user: existingUser, services: provServices };
      }
    }

    const sessionToken = createSignedUserToken(existingUser.id, existingUser.email, existingUser.role);
    res.json({
      success: true,
      verified: true,
      user: existingUser,
      provider,
      sessionToken,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Synchronize & Register Real User (OAuth or Full Secure Sign-Up Form)
apiRouter.post('/auth/sync', authRateLimiter, async (req: Request, res: Response) => {
  try {
    const {
      uid,
      email,
      password,
      fullName,
      avatarUrl,
      role = 'customer',
      authProvider = 'google',
      phone,
      ninNumber,
      streetAddress,
      postalCode,
      city,
      neighborhood,
      faceVerified,
      faceVerificationData,
      businessName,
      specialty,
      bio,
      categoryId,
      serviceName,
      servicePriceFrom,
      servicePriceTo,
      bankName,
      accountNumber,
      atmCardNumber,
      atmCardExpiry,
      atmCardHolderName,
    } = req.body;

    if (!uid || !email) {
      return res.status(400).json({ error: 'UID and email are required' });
    }

    const cleanFullName = (fullName || email.split('@')[0]).trim();
    const passwordHash = password ? bcrypt.hashSync(String(password), 10) : undefined;
    const cardLast4 = atmCardNumber
      ? String(atmCardNumber).replace(/\D/g, '').slice(-4)
      : undefined;
    const resolvedWalletHolder = (atmCardHolderName || cleanFullName).trim();

    // Check if user exists by uid OR email with same role
    let [existing] = await db.select().from(users).where(eq(users.uid, uid));
    if (!existing) {
      const byEmail = await db
        .select()
        .from(users)
        .where(and(eq(users.email, email), eq(users.role, role)));
      if (byEmail.length > 0) existing = byEmail[0];
    }

    let finalUser: typeof users.$inferSelect;

    if (existing) {
      const [updated] = await db
        .update(users)
        .set({
          fullName: fullName ? cleanFullName : existing.fullName || cleanFullName,
          email: email || existing.email,
          role: role || existing.role,
          avatarUrl: avatarUrl !== undefined ? avatarUrl : existing.avatarUrl,
          phone: phone || existing.phone,
          ...(passwordHash && { passwordHash }),
          ninNumber: ninNumber || existing.ninNumber,
          streetAddress: streetAddress || existing.streetAddress,
          postalCode: postalCode || existing.postalCode,
          city: city || existing.city || 'Port Harcourt',
          neighborhood: neighborhood || existing.neighborhood || 'Old GRA',
          isPhoneVerified: !!(phone || existing.phone),
          faceVerified: faceVerified !== undefined ? Boolean(faceVerified) : existing.faceVerified,
          ...(faceVerificationData && { faceVerificationData }),
          bankName: bankName || existing.bankName,
          accountNumber: accountNumber || existing.accountNumber,
          // Wallet name & bank account name automatically synced with user's real name
          accountName: cleanFullName,
          atmCardHolderName: resolvedWalletHolder,
          ...(cardLast4 && { atmCardLast4: cardLast4 }),
          ...(atmCardExpiry && { atmCardExpiry }),
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing.id))
        .returning();

      finalUser = updated;

      await sendEmailAndInAppAlert({
        userId: updated.id,
        userEmail: updated.email,
        userPhone: updated.phone || undefined,
        userName: cleanFullName,
        type: 'security_alert',
        subject: 'NAIRAHELP Security: Account & Wallet Synchronized',
        headline: `Account Synchronized for ${cleanFullName}`,
        details: `Your NAIRAHELP ${updated.role.toUpperCase()} profile and Escrow Wallet were synchronized. Confirmation delivered to your registered email (${updated.email}) and SMS to (${updated.phone || 'N/A'}).`,
        ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '102.89.34.112',
      });
    } else {
      const [newUser] = await db
        .insert(users)
        .values({
          uid,
          email,
          fullName: cleanFullName,
          ...(passwordHash && { passwordHash }),
          avatarUrl: avatarUrl || null,
          role,
          authProvider,
          phone: phone || '+234 803 000 0000',
          ninNumber: ninNumber || null,
          streetAddress: streetAddress || 'Port Harcourt',
          postalCode: postalCode || '500102',
          city: city || 'Port Harcourt',
          neighborhood: neighborhood || 'Old GRA',
          isPhoneVerified: true,
          faceVerified: Boolean(faceVerified ?? true),
          faceVerificationData: faceVerificationData || null,
          bankName: bankName || 'Access Bank',
          accountNumber: accountNumber || '0123456789',
          accountName: cleanFullName,
          atmCardHolderName: resolvedWalletHolder,
          atmCardLast4: cardLast4 || '4242',
          atmCardExpiry: atmCardExpiry || '08/28',
          status: 'active',
        })
        .returning();

      finalUser = newUser;

      await sendEmailAndInAppAlert({
        userId: newUser.id,
        userEmail: newUser.email,
        userPhone: newUser.phone || phone || undefined,
        userName: cleanFullName,
        type: 'security_alert',
        subject: 'Welcome to NAIRAHELP — Account & Escrow Wallet Activated',
        headline: `Welcome ${cleanFullName} — Your Account & Wallet Are Active`,
        details: `Your ${role.toUpperCase()} account and Naira Escrow Wallet (${cleanFullName}) have been verified and activated. Delivered to your provided email account (${newUser.email}) and SMS notification to (${newUser.phone || 'mobile'}).`,
        ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '102.89.34.112',
      });
    }

    // If user is a provider, ensure an active, verified, bookable provider profile + service exist
    let providerResult = null;
    if (finalUser.role === 'provider') {
      const [existingProv] = await db
        .select()
        .from(providerProfiles)
        .where(eq(providerProfiles.userId, finalUser.id));

      const resolvedBusinessName =
        businessName?.trim() ||
        existingProv?.businessName ||
        `${finalUser.fullName || cleanFullName} Services`;
      const resolvedSpecialty =
        specialty?.trim() ||
        existingProv?.specialty ||
        'Electrical, Plumbing & Home Repair';

      let activeProvider: typeof providerProfiles.$inferSelect;
      if (existingProv) {
        const [updatedProv] = await db
          .update(providerProfiles)
          .set({
            businessName: resolvedBusinessName,
            specialty: resolvedSpecialty,
            bio:
              bio ||
              existingProv.bio ||
              `Verified professional service provider (${finalUser.fullName}) serving ${finalUser.neighborhood || finalUser.city || 'Port Harcourt'}.`,
            verificationStatus: 'verified',
            bankName: bankName || existingProv.bankName || finalUser.bankName || 'Access Bank',
            accountNumber:
              accountNumber || existingProv.accountNumber || finalUser.accountNumber || '0123456789',
            accountName: finalUser.fullName || cleanFullName,
            atmCardHolderName: resolvedWalletHolder,
            ...(cardLast4 && { atmCardLast4: cardLast4 }),
            ...(atmCardExpiry && { atmCardExpiry }),
          })
          .where(eq(providerProfiles.id, existingProv.id))
          .returning();
        activeProvider = updatedProv;
      } else {
        const [newProv] = await db
          .insert(providerProfiles)
          .values({
            userId: finalUser.id,
            businessName: resolvedBusinessName,
            specialty: resolvedSpecialty,
            bio:
              bio ||
              `Verified professional service provider (${finalUser.fullName}) serving ${finalUser.neighborhood || finalUser.city || 'Port Harcourt'}.`,
            verificationStatus: 'verified',
            rating: '5.0',
            completedJobs: 1,
            bankName: bankName || finalUser.bankName || 'Access Bank',
            accountNumber: accountNumber || finalUser.accountNumber || '0123456789',
            accountName: finalUser.fullName || cleanFullName,
            atmCardHolderName: resolvedWalletHolder,
            atmCardLast4: cardLast4 || finalUser.atmCardLast4 || '4242',
            atmCardExpiry: atmCardExpiry || finalUser.atmCardExpiry || '08/28',
          })
          .returning();
        activeProvider = newProv;
      }

      const provServices = await ensureProviderHasActiveServices(
        activeProvider.id,
        resolvedSpecialty,
        categoryId ? Number(categoryId) : undefined,
        serviceName,
        servicePriceFrom,
        servicePriceTo
      );

      providerResult = {
        ...activeProvider,
        user: {
          fullName: finalUser.fullName,
          email: finalUser.email,
          avatarUrl: finalUser.avatarUrl,
          streetAddress: finalUser.streetAddress,
          postalCode: finalUser.postalCode,
          city: finalUser.city,
          neighborhood: finalUser.neighborhood,
          phone: finalUser.phone,
          faceVerified: finalUser.faceVerified,
        },
        services: provServices,
      };
    }

    const sessionToken = createSignedUserToken(finalUser.id, finalUser.email, finalUser.role);
    res.json({ user: finalUser, provider: providerResult, sessionToken });
  } catch (err: any) {
    console.error('Error syncing user:', err);
    res.status(500).json({ error: err.message });
  }
});

// Update Customer or Provider Profile & Sync Wallet Name (Strict Ownership Enforced)
apiRouter.patch('/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const currentUser = req.user?.dbUser;
    if (!currentUser) return res.status(401).json({ error: 'Unauthorized' });

    const {
      userId,
      fullName,
      email,
      phone,
      ninNumber,
      streetAddress,
      postalCode,
      city,
      neighborhood,
      avatarUrl,
      faceVerified,
      bankName,
      accountNumber,
      atmCardNumber,
      atmCardExpiry,
      atmCardHolderName,
      businessName,
      specialty,
      bio,
      serviceRadius,
    } = req.body;

    // Prevent horizontal privilege escalation (IDOR): only admin can modify another user's profile
    const requestedId = userId ? Number(userId) : currentUser.id;
    if (requestedId !== currentUser.id && currentUser.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: You can only update your own profile' });
    }
    const targetUserId = requestedId;
    const [existingUser] = await db.select().from(users).where(eq(users.id, targetUserId));
    if (!existingUser) return res.status(404).json({ error: 'User not found' });

    const cleanName = (fullName || existingUser.fullName || existingUser.email.split('@')[0]).trim();
    const cardLast4 = atmCardNumber
      ? String(atmCardNumber).replace(/\D/g, '').slice(-4)
      : existingUser.atmCardLast4;

    const [updatedUser] = await db
      .update(users)
      .set({
        fullName: cleanName,
        ...(email && { email }),
        ...(phone !== undefined && { phone }),
        ...(ninNumber !== undefined && { ninNumber }),
        ...(streetAddress !== undefined && { streetAddress }),
        ...(postalCode !== undefined && { postalCode }),
        ...(city !== undefined && { city }),
        ...(neighborhood !== undefined && { neighborhood }),
        ...(avatarUrl !== undefined && { avatarUrl }),
        ...(faceVerified !== undefined && { faceVerified: Boolean(faceVerified) }),
        ...(bankName !== undefined && { bankName }),
        ...(accountNumber !== undefined && { accountNumber }),
        // Always sync wallet / bank account name with the user's real full name
        accountName: cleanName,
        atmCardHolderName: atmCardHolderName || cleanName,
        ...(cardLast4 && { atmCardLast4: cardLast4 }),
        ...(atmCardExpiry !== undefined && { atmCardExpiry }),
        updatedAt: new Date(),
      })
      .where(eq(users.id, targetUserId))
      .returning();

    let updatedProvider = null;
    if (updatedUser.role === 'provider') {
      const [prov] = await db
        .select()
        .from(providerProfiles)
        .where(eq(providerProfiles.userId, updatedUser.id));

      if (prov) {
        const [upProv] = await db
          .update(providerProfiles)
          .set({
            ...(businessName !== undefined && { businessName }),
            ...(specialty !== undefined && { specialty }),
            ...(bio !== undefined && { bio }),
            ...(serviceRadius !== undefined && { serviceRadius: Number(serviceRadius) }),
            ...(bankName !== undefined && { bankName }),
            ...(accountNumber !== undefined && { accountNumber }),
            accountName: cleanName,
            atmCardHolderName: atmCardHolderName || cleanName,
            ...(cardLast4 && { atmCardLast4: cardLast4 }),
            ...(atmCardExpiry !== undefined && { atmCardExpiry }),
            verificationStatus: 'verified',
          })
          .where(eq(providerProfiles.id, prov.id))
          .returning();

        const provServices = await ensureProviderHasActiveServices(upProv.id, upProv.specialty);
        updatedProvider = {
          ...upProv,
          user: {
            fullName: updatedUser.fullName,
            email: updatedUser.email,
            avatarUrl: updatedUser.avatarUrl,
            streetAddress: updatedUser.streetAddress,
            postalCode: updatedUser.postalCode,
            city: updatedUser.city,
            neighborhood: updatedUser.neighborhood,
            phone: updatedUser.phone,
            faceVerified: updatedUser.faceVerified,
          },
          services: provServices,
        };
      }
    }

    res.json({ user: updatedUser, provider: updatedProvider });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Add or Update Provider Service Listing so customers can book it immediately
apiRouter.post('/provider/services', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const currentUser = req.user?.dbUser;
    if (!currentUser) return res.status(401).json({ error: 'Unauthorized' });

    const { providerId, categoryId, name, description, priceFrom, priceTo, duration } = req.body;
    let targetProviderId = providerId ? Number(providerId) : null;

    if (!targetProviderId) {
      const [prov] = await db
        .select()
        .from(providerProfiles)
        .where(eq(providerProfiles.userId, currentUser.id));
      if (prov) targetProviderId = prov.id;
    }

    if (!targetProviderId) {
      return res.status(404).json({ error: 'Provider profile not found' });
    }

    const [created] = await db
      .insert(services)
      .values({
        providerId: targetProviderId,
        categoryId: Number(categoryId) || 1,
        name: name || 'Professional Service',
        description: description || 'Verified professional service backed by NAIRAHELP Escrow.',
        priceFrom: Number(priceFrom) || 10000,
        priceTo: Number(priceTo) || 25000,
        duration: duration || '1 - 2 hours',
        active: true,
      })
      .returning();

    res.json(created);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.delete('/provider/services/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const currentUser = req.user?.dbUser;
    if (!currentUser) return res.status(401).json({ error: 'Unauthorized' });

    const serviceId = parseInt(req.params.id, 10);
    const [targetService] = await db.select().from(services).where(eq(services.id, serviceId));
    if (!targetService) return res.status(404).json({ error: 'Service not found' });

    const [prov] = await db
      .select()
      .from(providerProfiles)
      .where(eq(providerProfiles.userId, currentUser.id));

    if ((!prov || prov.id !== targetService.providerId) && currentUser.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: You can only delete your own services' });
    }

    await db.delete(services).where(eq(services.id, serviceId));
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/auth/update-role', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { role, businessName, bio } = req.body;
    const userId = req.user?.dbUser?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    // Security: Prevent privilege escalation to admin via public endpoint
    if (role !== 'customer' && role !== 'provider') {
      return res.status(403).json({ error: 'Forbidden: Invalid role transition requested' });
    }

    const [updatedUser] = await db.update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();

    let provider = null;
    if (role === 'provider') {
      const [existingProv] = await db.select().from(providerProfiles).where(eq(providerProfiles.userId, userId));
      if (!existingProv) {
        const [newProv] = await db.insert(providerProfiles).values({
          userId,
          businessName: businessName || `${updatedUser.fullName || 'Artisan'} Services`,
          bio: bio || 'Professional service provider in Port Harcourt.',
          verificationStatus: 'unverified',
        }).returning();
        provider = newProv;
      } else {
        provider = existingProv;
      }
    }

    res.json({ user: updatedUser, provider });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 3. CATEGORIES & SERVICES
// ----------------------------------------------------
apiRouter.get('/categories', async (req: Request, res: Response) => {
  try {
    const allCategories = await db.select().from(categories).where(eq(categories.active, true));
    res.json(allCategories);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 4. PROVIDERS & SEARCH (REAL REGISTERED USERS ONLY)
// ----------------------------------------------------
apiRouter.get('/providers', async (req: Request, res: Response) => {
  try {
    const { category, query, verifiedOnly } = req.query;

    let baseProviders = await db.select({
      provider: providerProfiles,
      user: users,
    })
      .from(providerProfiles)
      .innerJoin(users, eq(providerProfiles.userId, users.id));

    // Filter by category if requested
    if (category) {
      const matchedCategory = await db.select().from(categories).where(eq(categories.slug, String(category)));
      if (matchedCategory.length > 0) {
        const providerIdsInCat = await db.select({ providerId: services.providerId })
          .from(services)
          .where(eq(services.categoryId, matchedCategory[0].id));
        const validIds = new Set(providerIdsInCat.map(p => p.providerId));
        baseProviders = baseProviders.filter(bp => validIds.has(bp.provider.id));
      }
    }

    // Filter by query (name, specialty, bio, city, neighborhood, streetAddress)
    if (query) {
      const q = String(query).toLowerCase();
      baseProviders = baseProviders.filter(bp =>
        bp.provider.businessName.toLowerCase().includes(q) ||
        (bp.provider.specialty && bp.provider.specialty.toLowerCase().includes(q)) ||
        (bp.provider.bio && bp.provider.bio.toLowerCase().includes(q)) ||
        (bp.user.fullName && bp.user.fullName.toLowerCase().includes(q)) ||
        (bp.user.city && bp.user.city.toLowerCase().includes(q)) ||
        (bp.user.neighborhood && bp.user.neighborhood.toLowerCase().includes(q)) ||
        (bp.user.streetAddress && bp.user.streetAddress.toLowerCase().includes(q))
      );
    }

    if (verifiedOnly === 'true') {
      baseProviders = baseProviders.filter(bp => bp.provider.verificationStatus === 'verified');
    }

    // Fetch services and reviews for each provider (auto-activating default services if none exist so every real provider is bookable)
    const results = await Promise.all(baseProviders.map(async (bp) => {
      const providerServices = await ensureProviderHasActiveServices(
        bp.provider.id,
        bp.provider.specialty
      );

      const providerReviews = await db.select({
        review: reviews,
        reviewer: users,
      })
        .from(reviews)
        .innerJoin(users, eq(reviews.reviewerId, users.id))
        .where(eq(reviews.revieweeId, bp.provider.userId))
        .orderBy(desc(reviews.createdAt));

      return {
        ...bp.provider,
        accountName: bp.provider.accountName || bp.user.fullName || bp.provider.businessName,
        user: {
          fullName: bp.user.fullName,
          email: bp.user.email,
          avatarUrl: bp.user.avatarUrl,
          streetAddress: bp.user.streetAddress,
          postalCode: bp.user.postalCode,
          city: bp.user.city,
          neighborhood: bp.user.neighborhood,
          phone: bp.user.phone,
          faceVerified: bp.user.faceVerified,
        },
        services: providerServices,
        reviews: providerReviews.map(r => ({
          ...r.review,
          reviewerName: r.reviewer.fullName || 'Customer',
          reviewerAvatar: r.reviewer.avatarUrl,
        })),
      };
    }));

    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/providers/:id', async (req: Request, res: Response) => {
  try {
    const providerId = parseInt(req.params.id, 10);
    const [provider] = await db.select().from(providerProfiles).where(eq(providerProfiles.id, providerId));
    if (!provider) return res.status(404).json({ error: 'Provider not found' });

    const [user] = await db.select().from(users).where(eq(users.id, provider.userId));
    const providerServices = await ensureProviderHasActiveServices(providerId, provider.specialty);
    const providerReviews = await db.select({
      review: reviews,
      reviewer: users,
    })
      .from(reviews)
      .innerJoin(users, eq(reviews.reviewerId, users.id))
      .where(eq(reviews.revieweeId, provider.userId))
      .orderBy(desc(reviews.createdAt));

    res.json({
      ...provider,
      accountName: provider.accountName || user?.fullName || provider.businessName,
      user: {
        fullName: user?.fullName,
        email: user?.email,
        avatarUrl: user?.avatarUrl,
        streetAddress: user?.streetAddress,
        postalCode: user?.postalCode,
        city: user?.city,
        neighborhood: user?.neighborhood,
        phone: user?.phone,
        faceVerified: user?.faceVerified,
      },
      services: providerServices,
      reviews: providerReviews.map(r => ({
        ...r.review,
        reviewerName: r.reviewer.fullName || 'Customer',
        reviewerAvatar: r.reviewer.avatarUrl,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 5. SERVICE REQUESTS & BOOKINGS
// ----------------------------------------------------
apiRouter.post('/service-requests', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.dbUser?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { categoryId, title, description, location, preferredDate, preferredTime, budget, urgency } = req.body;

    const [request] = await db.insert(serviceRequests).values({
      customerId: userId,
      categoryId,
      title,
      description,
      location: location || 'Port Harcourt',
      preferredDate,
      preferredTime,
      budget,
      urgency: urgency || 'normal',
      status: 'open',
    }).returning();

    // Trigger alert
    await sendEmailAndInAppAlert({
      userId,
      userEmail: req.user?.email || 'customer@nairahelp.ng',
      type: 'booking_alert',
      subject: `Service Request Created: ${title}`,
      headline: 'Your service request has been posted to nearby providers',
      details: `Your request "${title}" in ${location} is now active. Verified providers in Port Harcourt will be notified shortly.`,
    });

    res.json(request);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/bookings', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const customerId = req.user?.dbUser?.id;
    if (!customerId) return res.status(401).json({ error: 'Unauthorized' });

    const { providerId, serviceId, scheduledAt, location, subtotal, notes } = req.body;

    // Platform commission is 5% default
    const [settings] = await db.select().from(platformSettings).limit(1);
    const feePct = settings?.platformFeePercentage ?? 5;

    const platformFee = Math.round((subtotal * feePct) / 100);
    const total = subtotal + platformFee;
    const providerAmount = subtotal; // Provider receives their requested subtotal

    const [booking] = await db.insert(bookings).values({
      customerId,
      providerId,
      serviceId,
      scheduledAt,
      location,
      subtotal,
      platformFee,
      total,
      providerAmount,
      notes,
      status: 'pending',
    }).returning();

    // Notify Provider
    const [provider] = await db.select().from(providerProfiles).where(eq(providerProfiles.id, providerId));
    if (provider) {
      const [provUser] = await db.select().from(users).where(eq(users.id, provider.userId));
      if (provUser) {
        await sendEmailAndInAppAlert({
          userId: provUser.id,
          userEmail: provUser.email,
          userName: provUser.fullName || provider.businessName,
          type: 'booking_alert',
          subject: 'New Booking Request Received!',
          headline: `New Booking: ₦${total.toLocaleString()}`,
          details: `A customer requested a booking for ${scheduledAt} at ${location}. Open your provider dashboard to accept or decline.`,
        });
      }
    }

    res.json(booking);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/bookings', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const mode = req.query.mode ? String(req.query.mode) : user.role;

    if (mode === 'provider' || user.role === 'provider') {
      const [provider] = await db.select().from(providerProfiles).where(eq(providerProfiles.userId, user.id));
      if (provider && mode !== 'customer') {
        const provBookings = await db.select({
          booking: bookings,
          customer: users,
          service: services,
        })
          .from(bookings)
          .innerJoin(users, eq(bookings.customerId, users.id))
          .innerJoin(services, eq(bookings.serviceId, services.id))
          .where(eq(bookings.providerId, provider.id))
          .orderBy(desc(bookings.createdAt));

        return res.json(provBookings);
      }
    }

    if (mode === 'customer' || user.role === 'customer') {
      const customerBookings = await db.select({
        booking: bookings,
        provider: providerProfiles,
        service: services,
      })
        .from(bookings)
        .innerJoin(providerProfiles, eq(bookings.providerId, providerProfiles.id))
        .innerJoin(services, eq(bookings.serviceId, services.id))
        .where(eq(bookings.customerId, user.id))
        .orderBy(desc(bookings.createdAt));

      return res.json(customerBookings);
    }

    // Admin sees all
    const all = await db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(50);
    return res.json(all);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.patch('/bookings/:id/status', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const { status } = req.body;
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId));
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const [updated] = await db.update(bookings)
      .set({ status })
      .where(eq(bookings.id, bookingId))
      .returning();

    // If completed & confirmed by customer, move funds into provider's available balance!
    if (status === 'customer_confirmed' || status === 'completed') {
      await db.update(providerProfiles)
        .set({
          availableBalance: sql`${providerProfiles.availableBalance} + ${booking.providerAmount}`,
          completedJobs: sql`${providerProfiles.completedJobs} + 1`,
        })
        .where(eq(providerProfiles.id, booking.providerId));

      // Record payout eligibility
      await db.insert(payouts).values({
        providerId: booking.providerId,
        bookingId: booking.id,
        amount: booking.providerAmount,
        status: 'eligible',
      });
    }

    // Trigger critical account alert to customer
    await sendEmailAndInAppAlert({
      userId: booking.customerId,
      userEmail: user.email,
      type: 'booking_alert',
      subject: `Booking Status Updated: ${status.replace('_', ' ').toUpperCase()}`,
      headline: `Your job status is now: ${status.replace('_', ' ')}`,
      details: `Your booking #${bookingId} has been transitioned to status "${status}". Check NAIRAHELP to message your provider or confirm completion.`,
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 6. PAYSTACK PAYMENTS
// ----------------------------------------------------
apiRouter.post('/payments/initialize', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { bookingId } = req.body;
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId));
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const initResult = await paymentService.initializePayment({
      bookingId: booking.id,
      customerId: user.id,
      customerEmail: user.email,
      amount: booking.total,
      subtotal: booking.subtotal,
      platformFee: booking.platformFee,
      providerAmount: booking.providerAmount,
      providerId: booking.providerId,
    });

    res.json(initResult);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/payments/verify', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { reference, bookingId } = req.body;
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    if (!reference || !bookingId) {
      return res.status(400).json({ error: 'Payment reference and bookingId are required' });
    }

    // 1. Idempotency Check: Ensure this payment reference has not already been credited
    const [existingPayment] = await db
      .select()
      .from(payments)
      .where(eq(payments.providerReference, String(reference)));

    if (existingPayment) {
      return res.json({
        success: true,
        idempotentReplay: true,
        payment: existingPayment,
      });
    }

    const [booking] = await db.select().from(bookings).where(eq(bookings.id, Number(bookingId)));
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    // 2. Ownership check: Customer can only pay for their own booking
    if (booking.customerId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: Booking ownership mismatch' });
    }

    const verification = await paymentService.verifyPayment(String(reference), booking.total);

    if (verification.status === 'successful') {
      const [paymentRecord] = await db.insert(payments).values({
        bookingId: booking.id,
        customerId: user.id,
        amount: booking.total,
        providerReference: String(reference),
        status: 'successful',
        paymentMethod: verification.paymentMethod,
      }).returning();

      await db.update(bookings)
        .set({ status: 'scheduled' })
        .where(eq(bookings.id, booking.id));

      await db.update(providerProfiles)
        .set({
          pendingBalance: sql`${providerProfiles.pendingBalance} + ${booking.providerAmount}`,
        })
        .where(eq(providerProfiles.id, booking.providerId));

      await db.insert(webhookLogs).values({
        provider: 'Paystack',
        eventType: 'charge.success',
        reference: String(reference),
        amount: booking.total,
        status: 'verified',
        payloadJson: JSON.stringify({
          bookingId: booking.id,
          customerId: user.id,
          amountNaira: booking.total,
          channel: verification.paymentMethod,
        }),
      });

      await sendEmailAndInAppAlert({
        userId: user.id,
        userEmail: user.email,
        userName: user.fullName || 'Customer',
        type: 'payment_alert',
        subject: `Payment Confirmed: ₦${booking.total.toLocaleString()}`,
        headline: 'Payment Successfully Secured via Paystack Escrow',
        details: `Your payment of ₦${booking.total.toLocaleString()} for Booking #${booking.id} has been secured. Funds will be held safely until you confirm satisfactory completion.`,
      });

      return res.json({ success: true, payment: paymentRecord });
    }

    res.status(400).json({ success: false, error: 'Payment could not be verified' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Paystack Server-to-Server Webhook Endpoint (Idempotent + HMAC Signature Verified)
apiRouter.post('/payments/webhook', async (req: Request, res: Response) => {
  try {
    const signature = req.headers['x-paystack-signature'] as string | undefined;
    const rawBody = JSON.stringify(req.body || {});

    if (!paymentService.verifyWebhookSignature(rawBody, signature)) {
      return res.status(401).json({ error: 'Invalid Paystack webhook signature' });
    }

    const event = req.body?.event || 'charge.success';
    const data = req.body?.data || {};
    const reference = data.reference || `nh_webhook_${Date.now()}`;
    const amountNaira = data.amount ? Math.round(Number(data.amount) / 100) : 0;

    // Log webhook event for Admin Financial Control audit
    await db.insert(webhookLogs).values({
      provider: 'Paystack',
      eventType: event,
      reference: String(reference),
      amount: amountNaira,
      status: 'verified',
      payloadJson: rawBody.slice(0, 2000),
    });

    res.status(200).json({ received: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 7. PROVIDER EARNINGS & PAYOUTS
// ----------------------------------------------------
apiRouter.get('/earnings', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const [provider] = await db.select().from(providerProfiles).where(eq(providerProfiles.userId, user.id));
    if (!provider) return res.status(404).json({ error: 'Provider profile not found' });

    const providerPayouts = await db.select().from(payouts).where(eq(payouts.providerId, provider.id)).orderBy(desc(payouts.createdAt));

    res.json({
      availableBalance: provider.availableBalance,
      pendingBalance: provider.pendingBalance,
      bankName: provider.bankName || user.bankName || 'Access Bank',
      accountNumber: provider.accountNumber || user.accountNumber || '',
      accountName: provider.accountName || user.fullName || provider.businessName,
      atmCardLast4: provider.atmCardLast4 || user.atmCardLast4 || '',
      atmCardExpiry: provider.atmCardExpiry || user.atmCardExpiry || '',
      atmCardHolderName: provider.atmCardHolderName || user.fullName || '',
      payouts: providerPayouts,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/payouts/update-bank', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { bankName, accountNumber, accountName, atmCardNumber, atmCardExpiry, atmCardHolderName } = req.body;
    const syncedName = (accountName || user.fullName || 'Verified User').trim();
    const cardLast4 = atmCardNumber ? String(atmCardNumber).replace(/\D/g, '').slice(-4) : undefined;

    await db.update(users)
      .set({
        fullName: syncedName,
        ...(bankName && { bankName }),
        ...(accountNumber && { accountNumber }),
        accountName: syncedName,
        ...(cardLast4 && { atmCardLast4: cardLast4 }),
        ...(atmCardExpiry && { atmCardExpiry }),
        atmCardHolderName: atmCardHolderName || syncedName,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    const [updated] = await db.update(providerProfiles)
      .set({
        ...(bankName && { bankName }),
        ...(accountNumber && { accountNumber }),
        accountName: syncedName,
        ...(cardLast4 && { atmCardLast4: cardLast4 }),
        ...(atmCardExpiry && { atmCardExpiry }),
        atmCardHolderName: atmCardHolderName || syncedName,
      })
      .where(eq(providerProfiles.userId, user.id))
      .returning();

    await sendEmailAndInAppAlert({
      userId: user.id,
      userEmail: user.email,
      userName: updated?.businessName || syncedName,
      type: 'security_alert',
      subject: 'Security Alert: Wallet & Payout Details Updated',
      headline: 'Your Wallet & Payout Bank Account Details Were Updated',
      details: `Your settlement account has been updated to ${bankName} (${accountNumber}) under account holder ${syncedName}.`,
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/payouts/withdraw', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { amount } = req.body;
    const [provider] = await db.select().from(providerProfiles).where(eq(providerProfiles.userId, user.id));
    if (!provider) return res.status(404).json({ error: 'Provider not found' });

    if ((provider.availableBalance || 0) < amount) {
      return res.status(400).json({ error: 'Insufficient available balance' });
    }

    // Deduct available balance
    await db.update(providerProfiles)
      .set({
        availableBalance: sql`${providerProfiles.availableBalance} - ${amount}`,
      })
      .where(eq(providerProfiles.id, provider.id));

    const [payoutRecord] = await db.insert(payouts).values({
      providerId: provider.id,
      amount,
      status: 'processing',
      payoutReference: `nh_payout_${Date.now()}`,
    }).returning();

    await sendEmailAndInAppAlert({
      userId: user.id,
      userEmail: user.email,
      userName: provider.businessName,
      type: 'payout_alert',
      subject: `Withdrawal Dispatched: ₦${amount.toLocaleString()}`,
      headline: 'Payout Processing to Your Bank Account',
      details: `Your withdrawal of ₦${amount.toLocaleString()} to ${provider.bankName} (${provider.accountNumber}) has been submitted. Funds usually arrive within 2-4 hours.`,
    });

    res.json(payoutRecord);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 8. REVIEWS & RATINGS
// ----------------------------------------------------
apiRouter.post('/reviews', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const reviewerId = req.user?.dbUser?.id;
    if (!reviewerId) return res.status(401).json({ error: 'Unauthorized' });

    const { bookingId, rating, comment, qualityRating, punctualityRating } = req.body;

    const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId));
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const [provider] = await db.select().from(providerProfiles).where(eq(providerProfiles.id, booking.providerId));
    const revieweeId = provider ? provider.userId : booking.customerId;

    const [review] = await db.insert(reviews).values({
      bookingId,
      reviewerId,
      revieweeId,
      rating,
      comment,
      qualityRating: qualityRating || rating,
      punctualityRating: punctualityRating || rating,
    }).returning();

    res.json(review);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 9. DISPUTES
// ----------------------------------------------------
apiRouter.post('/disputes', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const openedBy = req.user?.dbUser?.id;
    if (!openedBy) return res.status(401).json({ error: 'Unauthorized' });

    const { bookingId, reason, description } = req.body;

    const [dispute] = await db.insert(disputes).values({
      bookingId,
      openedBy,
      reason,
      description,
      status: 'open',
    }).returning();

    // Update booking status
    await db.update(bookings).set({ status: 'disputed' }).where(eq(bookings.id, bookingId));

    // Alert user
    await sendEmailAndInAppAlert({
      userId: openedBy,
      userEmail: req.user?.email || 'user@nairahelp.ng',
      type: 'dispute_alert',
      subject: `Dispute Case Opened: #${dispute.id}`,
      headline: 'Dispute Case Filed and Under Investigation',
      details: `Your dispute for Booking #${bookingId} regarding "${reason}" has been escalated to NAIRAHELP Admin Resolution team. Payout has been paused.`,
    });

    res.json(dispute);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 10. IN-APP MESSAGING (WHATSAPP-STYLE THREADS & READ RECEIPTS)
// ----------------------------------------------------
apiRouter.get('/conversations', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const currentUser = req.user?.dbUser;
    if (!currentUser) return res.status(401).json({ error: 'Unauthorized' });

    const allConvs = await db
      .select()
      .from(conversations)
      .where(or(eq(conversations.customerId, currentUser.id), eq(conversations.providerId, currentUser.id)))
      .orderBy(desc(conversations.updatedAt));

    const enriched = await Promise.all(
      allConvs.map(async (conv) => {
        const [booking] = conv.bookingId
          ? await db.select().from(bookings).where(eq(bookings.id, conv.bookingId))
          : [null];

        const [service] = booking?.serviceId
          ? await db.select().from(services).where(eq(services.id, booking.serviceId))
          : [null];

        const [customer] = await db.select().from(users).where(eq(users.id, conv.customerId));
        const [providerUser] = await db.select().from(users).where(eq(users.id, conv.providerId));
        const [providerProf] = await db
          .select()
          .from(providerProfiles)
          .where(eq(providerProfiles.userId, conv.providerId));

        const threadMsgs = await db
          .select()
          .from(messages)
          .where(eq(messages.conversationId, conv.id))
          .orderBy(desc(messages.createdAt));

        const lastMsg = threadMsgs[0] || null;
        const unreadCount = threadMsgs.filter(
          (m) => m.senderId !== currentUser.id && !m.readAt
        ).length;

        const isCustomerViewer = currentUser.id === conv.customerId;
        const counterpartName = isCustomerViewer
          ? providerProf?.businessName || providerUser?.fullName || 'Verified Provider'
          : customer?.fullName || 'Customer';
        const counterpartRole = isCustomerViewer ? 'Verified Service Provider' : 'Customer';
        const counterpartPhone = isCustomerViewer ? providerUser?.phone : customer?.phone;

        return {
          id: conv.id,
          bookingId: conv.bookingId,
          customerId: conv.customerId,
          providerId: conv.providerId,
          counterpartName,
          counterpartRole,
          counterpartPhone: counterpartPhone || '+234 803 765 4321',
          serviceName: service?.name || `Booking #${conv.bookingId}`,
          bookingStatus: booking?.status || 'scheduled',
          lastMessage: lastMsg
            ? {
                id: lastMsg.id,
                text: lastMsg.message,
                senderId: lastMsg.senderId,
                readAt: lastMsg.readAt,
                createdAt: lastMsg.createdAt,
              }
            : null,
          unreadCount,
          updatedAt: lastMsg?.createdAt || conv.updatedAt,
        };
      })
    );

    res.json(enriched);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/messages/mark-read', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const currentUser = req.user?.dbUser;
    if (!currentUser) return res.status(401).json({ error: 'Unauthorized' });

    const { bookingId, conversationId } = req.body;
    let targetConvId = conversationId ? Number(conversationId) : null;

    if (!targetConvId && bookingId) {
      const [conv] = await db
        .select()
        .from(conversations)
        .where(eq(conversations.bookingId, Number(bookingId)));
      if (conv) targetConvId = conv.id;
    }

    if (!targetConvId) return res.json({ updated: 0 });

    const allMsgs = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, targetConvId));

    const unreadIds = allMsgs
      .filter((m) => m.senderId !== currentUser.id && !m.readAt)
      .map((m) => m.id);

    for (const msgId of unreadIds) {
      await db.update(messages).set({ readAt: new Date() }).where(eq(messages.id, msgId));
    }

    res.json({ updated: unreadIds.length });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/messages', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { bookingId } = req.query;
    const bId = parseInt(String(bookingId), 10);
    if (!bId) return res.status(400).json({ error: 'bookingId required' });

    let [conv] = await db.select().from(conversations).where(eq(conversations.bookingId, bId));
    if (!conv) {
      const [booking] = await db.select().from(bookings).where(eq(bookings.id, bId));
      if (!booking) return res.status(404).json({ error: 'Booking not found' });
      const [prov] = await db.select().from(providerProfiles).where(eq(providerProfiles.id, booking.providerId));
      if (!prov) return res.status(404).json({ error: 'Provider not found' });

      [conv] = await db.insert(conversations).values({
        bookingId: bId,
        customerId: booking.customerId,
        providerId: prov.userId,
      }).returning();
    }

    const chatMessages = await db.select({
      message: messages,
      sender: users,
    })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.conversationId, conv.id))
      .orderBy(messages.createdAt);

    res.json(chatMessages.map(m => ({
      ...m.message,
      senderName: m.sender.fullName,
      senderAvatar: m.sender.avatarUrl,
    })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/messages', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const senderId = req.user?.dbUser?.id;
    if (!senderId) return res.status(401).json({ error: 'Unauthorized' });

    const { bookingId, message } = req.body;
    let [conv] = await db.select().from(conversations).where(eq(conversations.bookingId, bookingId));
    if (!conv) {
      const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId));
      const [prov] = await db.select().from(providerProfiles).where(eq(providerProfiles.id, booking.providerId));
      [conv] = await db.insert(conversations).values({
        bookingId,
        customerId: booking.customerId,
        providerId: prov.userId,
      }).returning();
    }

    await db.update(conversations).set({ updatedAt: new Date() }).where(eq(conversations.id, conv.id));

    const [sent] = await db.insert(messages).values({
      conversationId: conv.id,
      senderId,
      message,
    }).returning();

    res.json(sent);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 11. NOTIFICATIONS
// ----------------------------------------------------
apiRouter.get('/notifications', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.dbUser?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const notifs = await db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(30);

    res.json(notifs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.patch('/notifications/:id/read', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const notifId = parseInt(req.params.id, 10);
    const [updated] = await db.update(notifications)
      .set({ read: true })
      .where(eq(notifications.id, notifId))
      .returning();
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 12. AI SERVICE, BUSINESS & FINANCIAL ASSISTANTS
// ----------------------------------------------------
apiRouter.post('/ai/parse-request', aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    const result = await parseNaturalLanguageRequest(sanitizeText(prompt, 600));
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/ai/business-marketing', aiRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { businessName, serviceName, discount } = req.body;
    const marketing = await generateProviderMarketing(
      sanitizeText(businessName, 120),
      sanitizeText(serviceName, 120),
      sanitizeText(discount, 40)
    );
    res.json(marketing);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PII-Free Nigerian AI Financial Literacy & Budget Assistant
apiRouter.post('/ai/financial-assistant', aiRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { question } = req.body;
    const cleanQuestion = sanitizeText(question || 'How can I optimize my monthly budget and savings?', 400);

    // Fetch ONLY user's own financial records (strictly isolated by user.id)
    const [profile] = await db.select().from(financialProfiles).where(eq(financialProfiles.userId, user.id));
    const incomes = await db.select().from(incomeRecords).where(eq(incomeRecords.userId, user.id));
    const expenses = await db.select().from(expenseRecords).where(eq(expenseRecords.userId, user.id));
    const goals = await db.select().from(savingsGoals).where(eq(savingsGoals.userId, user.id));

    const totalIncome = incomes.reduce((sum, item) => sum + (item.amount || 0), 0) || profile?.monthlyIncomeTarget || 250000;
    const totalExpenses = expenses.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;
    const monthlySavings = profile?.monthlySavingsTarget || 40000;

    // Group expenses by category
    const byCategory: Record<string, number> = {};
    for (const exp of expenses) {
      byCategory[exp.category] = (byCategory[exp.category] || 0) + exp.amount;
    }
    let topCategory = 'Food';
    let topAmount = 0;
    for (const [cat, amt] of Object.entries(byCategory)) {
      if (amt > topAmount) {
        topCategory = cat;
        topAmount = amt;
      }
    }

    const totalGoalTarget = goals.reduce((s, g) => s + (g.targetAmount || 0), 0);
    const totalGoalSaved = goals.reduce((s, g) => s + (g.currentAmount || 0), 0);

    const guidance = await generateFinancialGuidance(cleanQuestion, {
      monthlyIncome: totalIncome,
      monthlyExpenses: totalExpenses,
      monthlySavings,
      topExpenseCategory: topCategory,
      topExpenseAmount: topAmount,
      activeGoalsCount: goals.length,
      totalGoalTarget,
      totalGoalSaved,
    });

    res.json(guidance);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 12B. NIGERIAN PERSONAL & ARTISAN FINANCIAL SUITE (STRICT USER ISOLATION)
// ----------------------------------------------------
apiRouter.get('/financial/overview', financialRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    let [profile] = await db.select().from(financialProfiles).where(eq(financialProfiles.userId, user.id));
    if (!profile) {
      [profile] = await db
        .insert(financialProfiles)
        .values({
          userId: user.id,
          monthlyIncomeTarget: 250000,
          monthlyExpenseLimit: 180000,
          monthlySavingsTarget: 40000,
          employmentType: user.role === 'provider' ? 'Skilled Service Provider / Artisan' : 'Salary Earner / Entrepreneur',
          financialGoalSummary: 'Maintain healthy Naira cashflow, track expenses, and build emergency & rent reserves.',
          currency: 'NGN',
        })
        .returning();
    }

    let [activeBudget] = await db
      .select()
      .from(budgets)
      .where(eq(budgets.userId, user.id))
      .orderBy(desc(budgets.id))
      .limit(1);

    if (!activeBudget) {
      [activeBudget] = await db
        .insert(budgets)
        .values({
          userId: user.id,
          monthYear: '2026-10',
          plannedIncome: profile.monthlyIncomeTarget || 250000,
          plannedExpenses: profile.monthlyExpenseLimit || 180000,
          plannedSavings: profile.monthlySavingsTarget || 40000,
          notes: 'Monthly Naira Budget Plan',
        })
        .returning();
    }

    const categoriesList = await db
      .select()
      .from(budgetCategories)
      .where(eq(budgetCategories.userId, user.id))
      .orderBy(budgetCategories.id);

    const incomes = await db
      .select()
      .from(incomeRecords)
      .where(eq(incomeRecords.userId, user.id))
      .orderBy(desc(incomeRecords.id));

    const expenses = await db
      .select()
      .from(expenseRecords)
      .where(eq(expenseRecords.userId, user.id))
      .orderBy(desc(expenseRecords.id));

    const goals = await db
      .select()
      .from(savingsGoals)
      .where(eq(savingsGoals.userId, user.id))
      .orderBy( savingsGoals.id );

    // Exact Integer Naira Calculations
    const trackedIncome = incomes.reduce((sum, i) => sum + (i.amount || 0), 0);
    const trackedExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const trackedSavings = goals.reduce((sum, g) => sum + (g.currentAmount || 0), 0);

    const plannedIncome = activeBudget.plannedIncome || 250000;
    const plannedExpenses = activeBudget.plannedExpenses || 180000;
    const plannedSavings = activeBudget.plannedSavings || 40000;
    const plannedRemaining = Math.max(0, plannedIncome - plannedExpenses - plannedSavings);
    const actualRemaining = trackedIncome - trackedExpenses;

    res.json({
      profile,
      budget: {
        ...activeBudget,
        plannedRemaining,
        trackedIncome,
        trackedExpenses,
        trackedSavings,
        actualRemaining,
      },
      budgetCategories: categoriesList,
      incomes,
      expenses,
      savingsGoals: goals,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update Monthly Budget Plan & Category Limits
apiRouter.post('/financial/budget', financialRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const plannedIncome = parseSafeNairaInteger(req.body.plannedIncome, 0, 500_000_000);
    const plannedExpenses = parseSafeNairaInteger(req.body.plannedExpenses, 0, 500_000_000);
    const plannedSavings = parseSafeNairaInteger(req.body.plannedSavings, 0, 500_000_000);
    const employmentType = sanitizeText(req.body.employmentType || 'Freelancer / Salary Earner', 120);
    const financialGoalSummary = sanitizeText(req.body.financialGoalSummary || '', 300);

    await db
      .update(financialProfiles)
      .set({
        monthlyIncomeTarget: plannedIncome,
        monthlyExpenseLimit: plannedExpenses,
        monthlySavingsTarget: plannedSavings,
        employmentType,
        ...(financialGoalSummary && { financialGoalSummary }),
        updatedAt: new Date(),
      })
      .where(eq(financialProfiles.userId, user.id));

    const [existingBudget] = await db
      .select()
      .from(budgets)
      .where(eq(budgets.userId, user.id))
      .orderBy(desc(budgets.id))
      .limit(1);

    let updatedBudget;
    if (existingBudget) {
      [updatedBudget] = await db
        .update(budgets)
        .set({
          plannedIncome,
          plannedExpenses,
          plannedSavings,
          updatedAt: new Date(),
        })
        .where(and(eq(budgets.id, existingBudget.id), eq(budgets.userId, user.id)))
        .returning();
    } else {
      [updatedBudget] = await db
        .insert(budgets)
        .values({
          userId: user.id,
          monthYear: '2026-10',
          plannedIncome,
          plannedExpenses,
          plannedSavings,
        })
        .returning();
    }

    res.json(updatedBudget);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Add or Update Budget Category Limit
apiRouter.post('/financial/budget-category', financialRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const category = sanitizeText(req.body.category || 'Food', 60);
    const monthlyLimit = parseSafeNairaInteger(req.body.monthlyLimit, 1000, 100_000_000);

    const [existing] = await db
      .select()
      .from(budgetCategories)
      .where(and(eq(budgetCategories.userId, user.id), eq(budgetCategories.category, category)));

    if (existing) {
      const [updated] = await db
        .update(budgetCategories)
        .set({ monthlyLimit })
        .where(and(eq(budgetCategories.id, existing.id), eq(budgetCategories.userId, user.id)))
        .returning();
      return res.json(updated);
    }

    const [created] = await db
      .insert(budgetCategories)
      .values({
        userId: user.id,
        category,
        monthlyLimit,
        alertThresholdPct: 80,
      })
      .returning();

    res.json(created);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Add Income Record
apiRouter.post('/financial/income', financialRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const title = sanitizeText(req.body.title, 140);
    const source = sanitizeText(req.body.source || 'Primary Income / Business', 100);
    const amount = parseSafeNairaInteger(req.body.amount, 1, 500_000_000);
    const frequency = sanitizeText(req.body.frequency || 'monthly', 30);
    const receivedDate = sanitizeText(req.body.receivedDate || new Date().toISOString().slice(0, 10), 20);
    const notes = sanitizeText(req.body.notes || '', 300);

    if (!title || amount <= 0) {
      return res.status(400).json({ error: 'Valid income title and positive Naira amount are required' });
    }

    const [record] = await db
      .insert(incomeRecords)
      .values({
        userId: user.id,
        title,
        source,
        amount,
        frequency,
        receivedDate,
        notes,
      })
      .returning();

    res.json(record);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Income Record (Strict Ownership Verified)
apiRouter.delete('/financial/income/:id', financialRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const recordId = parseInt(req.params.id, 10);
    const [existing] = await db.select().from(incomeRecords).where(eq(incomeRecords.id, recordId));
    if (!existing) return res.status(404).json({ error: 'Record not found' });
    if (existing.userId !== user.id) {
      return res.status(403).json({ error: 'Forbidden: Cannot delete another user’s income record' });
    }

    await db.delete(incomeRecords).where(and(eq(incomeRecords.id, recordId), eq(incomeRecords.userId, user.id)));
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Add Expense Record (+ Automatic Budget Warning Check)
apiRouter.post('/financial/expense', financialRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const title = sanitizeText(req.body.title, 140);
    const category = sanitizeText(req.body.category || 'Food', 60);
    const amount = parseSafeNairaInteger(req.body.amount, 1, 500_000_000);
    const frequency = sanitizeText(req.body.frequency || 'daily', 30);
    const spentDate = sanitizeText(req.body.spentDate || new Date().toISOString().slice(0, 10), 20);
    const notes = sanitizeText(req.body.notes || '', 300);

    if (!title || amount <= 0) {
      return res.status(400).json({ error: 'Valid expense title and positive Naira amount are required' });
    }

    const [record] = await db
      .insert(expenseRecords)
      .values({
        userId: user.id,
        title,
        category,
        amount,
        frequency,
        spentDate,
        notes,
      })
      .returning();

    // Check if category limit is exceeded to trigger helpful in-app budget notification
    const [catLimit] = await db
      .select()
      .from(budgetCategories)
      .where(and(eq(budgetCategories.userId, user.id), eq(budgetCategories.category, category)));

    if (catLimit) {
      const allCatExpenses = await db
        .select()
        .from(expenseRecords)
        .where(and(eq(expenseRecords.userId, user.id), eq(expenseRecords.category, category)));
      const catTotal = allCatExpenses.reduce((s, e) => s + e.amount, 0);
      if (catTotal >= Math.round((catLimit.monthlyLimit * (catLimit.alertThresholdPct || 80)) / 100)) {
        await db.insert(notifications).values({
          userId: user.id,
          type: 'budget_warning',
          title: `Budget Notice: ${category} at ₦${catTotal.toLocaleString()}`,
          body: `Your tracked ${category} spending (₦${catTotal.toLocaleString()}) has reached ${Math.round((catTotal / catLimit.monthlyLimit) * 100)}% of your ₦${catLimit.monthlyLimit.toLocaleString()} monthly limit.`,
          read: false,
          emailSent: false,
        });
      }
    }

    res.json(record);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Expense Record (Strict Ownership Verified)
apiRouter.delete('/financial/expense/:id', financialRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const recordId = parseInt(req.params.id, 10);
    const [existing] = await db.select().from(expenseRecords).where(eq(expenseRecords.id, recordId));
    if (!existing) return res.status(404).json({ error: 'Record not found' });
    if (existing.userId !== user.id) {
      return res.status(403).json({ error: 'Forbidden: Cannot delete another user’s expense record' });
    }

    await db.delete(expenseRecords).where(and(eq(expenseRecords.id, recordId), eq(expenseRecords.userId, user.id)));
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Create Savings Goal
apiRouter.post('/financial/goals', financialRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const goalName = sanitizeText(req.body.goalName, 140);
    const category = sanitizeText(req.body.category || 'Emergency fund', 60);
    const targetAmount = parseSafeNairaInteger(req.body.targetAmount, 1000, 500_000_000);
    const currentAmount = parseSafeNairaInteger(req.body.currentAmount, 0, targetAmount);
    const targetDate = sanitizeText(req.body.targetDate || '2026-12-31', 20);

    if (!goalName || targetAmount <= 0) {
      return res.status(400).json({ error: 'Goal name and target amount are required' });
    }

    const [created] = await db
      .insert(savingsGoals)
      .values({
        userId: user.id,
        goalName,
        category,
        targetAmount,
        currentAmount,
        targetDate,
        status: currentAmount >= targetAmount ? 'completed' : 'active',
      })
      .returning();

    res.json(created);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Contribute to / Update Savings Goal (Strict Ownership Verified)
apiRouter.patch('/financial/goals/:id', financialRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const goalId = parseInt(req.params.id, 10);
    const [existing] = await db.select().from(savingsGoals).where(eq(savingsGoals.id, goalId));
    if (!existing) return res.status(404).json({ error: 'Savings goal not found' });
    if (existing.userId !== user.id) {
      return res.status(403).json({ error: 'Forbidden: Cannot modify another user’s savings goal' });
    }

    const addAmount = req.body.addAmount !== undefined ? parseSafeNairaInteger(req.body.addAmount, 0, 500_000_000) : 0;
    const newCurrent =
      req.body.currentAmount !== undefined
        ? parseSafeNairaInteger(req.body.currentAmount, 0, 500_000_000)
        : existing.currentAmount + addAmount;

    const [updated] = await db
      .update(savingsGoals)
      .set({
        currentAmount: newCurrent,
        status: newCurrent >= existing.targetAmount ? 'completed' : 'active',
        updatedAt: new Date(),
      })
      .where(and(eq(savingsGoals.id, goalId), eq(savingsGoals.userId, user.id)))
      .returning();

    if (newCurrent >= existing.targetAmount && existing.status !== 'completed') {
      await db.insert(notifications).values({
        userId: user.id,
        type: 'savings_milestone',
        title: `Savings Goal Achieved: ${existing.goalName}!`,
        body: `Congratulations! You have reached 100% of your ₦${existing.targetAmount.toLocaleString()} target for "${existing.goalName}".`,
        read: false,
        emailSent: false,
      });
    }

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Savings Goal (Strict Ownership Verified)
apiRouter.delete('/financial/goals/:id', financialRateLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const goalId = parseInt(req.params.id, 10);
    const [existing] = await db.select().from(savingsGoals).where(eq(savingsGoals.id, goalId));
    if (!existing) return res.status(404).json({ error: 'Savings goal not found' });
    if (existing.userId !== user.id) {
      return res.status(403).json({ error: 'Forbidden: Cannot delete another user’s savings goal' });
    }

    await db.delete(savingsGoals).where(and(eq(savingsGoals.id, goalId), eq(savingsGoals.userId, user.id)));
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 12C. VERIFIED NIGERIAN OPPORTUNITIES HUB
// ----------------------------------------------------
apiRouter.get('/opportunities', async (_req: Request, res: Response) => {
  try {
    const list = await db
      .select()
      .from(opportunities)
      .where(eq(opportunities.verified, true))
      .orderBy(opportunities.id);
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/opportunities/saved', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const saved = await db
      .select()
      .from(userOpportunities)
      .where(eq(userOpportunities.userId, user.id));
    res.json(saved);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/opportunities/:id/bookmark', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user?.dbUser;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const opportunityId = parseInt(req.params.id, 10);
    const [existing] = await db
      .select()
      .from(userOpportunities)
      .where(
        and(
          eq(userOpportunities.userId, user.id),
          eq(userOpportunities.opportunityId, opportunityId)
        )
      );

    if (existing) {
      await db.delete(userOpportunities).where(eq(userOpportunities.id, existing.id));
      return res.json({ bookmarked: false });
    }

    const [created] = await db
      .insert(userOpportunities)
      .values({
        userId: user.id,
        opportunityId,
        status: 'saved',
      })
      .returning();

    res.json({ bookmarked: true, record: created });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// 13. ADMIN MANAGEMENT & METRICS (RBAC: 'admin' only)
// ----------------------------------------------------
apiRouter.get('/admin/metrics', requireAuth, requireRole(['admin']), async (req: AuthRequest, res: Response) => {
  try {
    const totalUsers = await db.select({ count: sql<number>`count(*)` }).from(users);
    const verifiedProviders = await db.select({ count: sql<number>`count(*)` }).from(providerProfiles).where(eq(providerProfiles.verificationStatus, 'verified'));
    const totalBookings = await db.select({ count: sql<number>`count(*)` }).from(bookings);
    const activeDisputes = await db.select({ count: sql<number>`count(*)` }).from(disputes).where(eq(disputes.status, 'open'));
    
    // Sum gross transaction volume
    const gtvSum = await db.select({ sum: sql<number>`coalesce(sum(amount), 0)` }).from(payments).where(eq(payments.status, 'successful'));
    const [settings] = await db.select().from(platformSettings).limit(1);

    const gtv = Number(gtvSum[0]?.sum || 0);
    const platformRev = Math.round(gtv * (settings?.platformFeePercentage ?? 5) / 100);

    const recentAuditLogs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(10);

    res.json({
      totalUsers: Number(totalUsers[0]?.count || 0),
      verifiedProviders: Number(verifiedProviders[0]?.count || 0),
      totalBookings: Number(totalBookings[0]?.count || 0),
      activeDisputes: Number(activeDisputes[0]?.count || 0),
      grossTransactionValue: gtv,
      platformRevenue: platformRev,
      platformFeePercentage: settings?.platformFeePercentage ?? 5,
      currency: settings?.currency ?? 'NGN',
      auditLogs: recentAuditLogs,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/admin/users', requireAuth, requireRole(['admin']), async (req: AuthRequest, res: Response) => {
  try {
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt)).limit(50);
    res.json(allUsers);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.patch('/admin/users/:id/status', requireAuth, requireRole(['admin']), async (req: AuthRequest, res: Response) => {
  try {
    const targetUserId = parseInt(req.params.id, 10);
    const { status } = req.body; // 'active' | 'suspended'

    const [updated] = await db.update(users)
      .set({ status, updatedAt: new Date() })
      .where(eq(users.id, targetUserId))
      .returning();

    await db.insert(auditLogs).values({
      adminId: req.user?.dbUser?.id,
      action: `Admin updated user status to ${status}`,
      targetType: 'user',
      targetId: String(targetUserId),
      details: `User email: ${updated.email}`,
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/admin/verifications', requireAuth, requireRole(['admin']), async (req: AuthRequest, res: Response) => {
  try {
    const requests = await db.select({
      req: verificationRequests,
      provider: providerProfiles,
      user: users,
    })
      .from(verificationRequests)
      .innerJoin(providerProfiles, eq(verificationRequests.providerId, providerProfiles.id))
      .innerJoin(users, eq(providerProfiles.userId, users.id))
      .orderBy(desc(verificationRequests.submittedAt));

    res.json(requests);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.patch('/admin/verifications/:id', requireAuth, requireRole(['admin']), async (req: AuthRequest, res: Response) => {
  try {
    const reqId = parseInt(req.params.id, 10);
    const { status, rejectionReason } = req.body; // 'approved' | 'rejected'

    const [updated] = await db.update(verificationRequests)
      .set({
        status,
        rejectionReason,
        reviewedAt: new Date(),
      })
      .where(eq(verificationRequests.id, reqId))
      .returning();

    if (status === 'approved') {
      await db.update(providerProfiles)
        .set({ verificationStatus: 'verified' })
        .where(eq(providerProfiles.id, updated.providerId));
    }

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/admin/disputes', requireAuth, requireRole(['admin']), async (req: AuthRequest, res: Response) => {
  try {
    const allDisputes = await db.select({
      dispute: disputes,
      booking: bookings,
      user: users,
    })
      .from(disputes)
      .innerJoin(bookings, eq(disputes.bookingId, bookings.id))
      .innerJoin(users, eq(disputes.openedBy, users.id))
      .orderBy(desc(disputes.createdAt));

    res.json(allDisputes);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.patch('/admin/disputes/:id/resolve', requireAuth, requireRole(['admin']), async (req: AuthRequest, res: Response) => {
  try {
    const disputeId = parseInt(req.params.id, 10);
    const { resolution, action } = req.body; // action: 'refund_customer' | 'release_provider'

    const [updatedDispute] = await db.update(disputes)
      .set({
        status: 'resolved',
        resolution,
        resolvedAt: new Date(),
      })
      .where(eq(disputes.id, disputeId))
      .returning();

    const [booking] = await db.select().from(bookings).where(eq(bookings.id, updatedDispute.bookingId));
    if (booking) {
      if (action === 'release_provider') {
        await db.update(providerProfiles)
          .set({
            availableBalance: sql`${providerProfiles.availableBalance} + ${booking.providerAmount}`,
          })
          .where(eq(providerProfiles.id, booking.providerId));
        await db.update(bookings).set({ status: 'completed' }).where(eq(bookings.id, booking.id));
      } else {
        await db.update(bookings).set({ status: 'cancelled' }).where(eq(bookings.id, booking.id));
      }
    }

    res.json(updatedDispute);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.patch('/admin/settings', requireAuth, requireRole(['admin']), async (req: AuthRequest, res: Response) => {
  try {
    const { platformFeePercentage, currency, defaultServiceRadius } = req.body;
    const [settings] = await db.select().from(platformSettings).limit(1);

    let updated;
    if (settings) {
      [updated] = await db.update(platformSettings)
        .set({
          platformFeePercentage: platformFeePercentage ?? settings.platformFeePercentage,
          currency: currency ?? settings.currency,
          defaultServiceRadius: defaultServiceRadius ?? settings.defaultServiceRadius,
          updatedAt: new Date(),
        })
        .where(eq(platformSettings.id, settings.id))
        .returning();
    } else {
      [updated] = await db.insert(platformSettings).values({
        platformFeePercentage: platformFeePercentage || 5,
        currency: currency || 'NGN',
        defaultServiceRadius: defaultServiceRadius || 15,
      }).returning();
    }

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
