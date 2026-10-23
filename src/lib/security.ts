import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

// ------------------------------------------------------------------
// 1. CRYPTOGRAPHIC SESSION SIGNING (HMAC-SHA256)
// Prevents IDOR / horizontal privilege escalation via forged user-<id> tokens
// ------------------------------------------------------------------
const SESSION_SECRET =
  process.env.JWT_SESSION_SECRET ||
  process.env.ADMIN_JWT_SECRET ||
  'nairahelp_prod_hmac_secret_2026_ng_fintech_v2';

export function createSignedUserToken(userId: number, email: string, role: string): string {
  const issuedAt = Date.now();
  const payload = `${userId}.${email}.${role}.${issuedAt}`;
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `nh_sess_${Buffer.from(payload).toString('base64url')}.${signature}`;
}

export function verifySignedUserToken(token: string): {
  valid: boolean;
  userId?: number;
  email?: string;
  role?: string;
} {
  try {
    if (!token.startsWith('nh_sess_')) return { valid: false };
    const raw = token.slice('nh_sess_'.length);
    const [encodedPayload, providedSig] = raw.split('.');
    if (!encodedPayload || !providedSig) return { valid: false };

    const payload = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payload)
      .digest('base64url');

    if (providedSig !== expectedSig) {
      return { valid: false };
    }

    const parts = payload.split('.');
    const userId = parseInt(parts[0], 10);
    const email = parts[1];
    const role = parts[2];
    const issuedAt = parseInt(parts[3], 10);

    // 7-day session expiration
    if (isNaN(userId) || Date.now() - issuedAt > 7 * 24 * 60 * 60 * 1000) {
      return { valid: false };
    }

    return { valid: true, userId, email, role };
  } catch {
    return { valid: false };
  }
}

// ------------------------------------------------------------------
// 2. RATE LIMITER MIDDLEWARE (Sliding Window In-Memory Store)
// Protects Auth, AI, Financial, and Payment endpoints against brute-force/abuse
// ------------------------------------------------------------------
interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
}) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      '127.0.0.1';
    const key = `${options.keyPrefix}:${ip}`;
    const now = Date.now();

    const current = rateBuckets.get(key);
    if (!current || now > current.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (current.count >= options.maxRequests) {
      const retryAfterSec = Math.ceil((current.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: `Too many requests. Please wait ${retryAfterSec} seconds before retrying.`,
      });
    }

    current.count += 1;
    return next();
  };
}

// ------------------------------------------------------------------
// 3. INPUT SANITIZATION &INTEGER NAIRA MONEY VALIDATION
// ------------------------------------------------------------------
export function sanitizeText(input: unknown, maxLength = 500): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function parseSafeNairaInteger(input: unknown, min = 0, max = 500_000_000): number {
  const parsed = typeof input === 'number' ? Math.round(input) : parseInt(String(input).replace(/[^0-9-]/g, ''), 10);
  if (isNaN(parsed) || parsed < min) return min;
  if (parsed > max) return max;
  return parsed;
}

export function isValidNigerianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return (
    (digits.startsWith('234') && digits.length === 13) ||
    (digits.startsWith('0') && digits.length === 11) ||
    digits.length >= 10
  );
}

// ------------------------------------------------------------------
// 4. SECURITY HEADERS MIDDLEWARE
// ------------------------------------------------------------------
export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
}
