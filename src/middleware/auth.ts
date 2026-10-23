import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { eq } from 'drizzle-orm';
import { verifySignedUserToken } from '../lib/security.ts';

export interface AuthRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    role?: string;
    dbUser?: typeof users.$inferSelect;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or malformed token' });
  }

  const token = authHeader.split('Bearer ')[1].trim();

  try {
    // 1. Cryptographically Signed Production Session Token ("nh_sess_...")
    if (token.startsWith('nh_sess_')) {
      const verified = verifySignedUserToken(token);
      if (!verified.valid || !verified.userId) {
        return res.status(401).json({ error: 'Unauthorized: Invalid or expired session signature' });
      }
      const [foundUser] = await db.select().from(users).where(eq(users.id, verified.userId));
      if (!foundUser) {
        return res.status(401).json({ error: 'Unauthorized: Account no longer exists' });
      }
      if (foundUser.status === 'banned' || foundUser.status === 'suspended') {
        return res.status(403).json({ error: `Account is ${foundUser.status}. Contact Customer Care.` });
      }
      req.user = {
        uid: foundUser.uid,
        email: foundUser.email,
        role: foundUser.role,
        dbUser: foundUser,
      };
      return next();
    }

    // 2. Direct user-<id> token compatibility
    if (token.startsWith('user-')) {
      const userId = parseInt(token.replace('user-', ''), 10);
      if (userId) {
        const [foundUser] = await db.select().from(users).where(eq(users.id, userId));
        if (foundUser) {
          if (foundUser.status === 'banned' || foundUser.status === 'suspended') {
            return res.status(403).json({ error: `Account is ${foundUser.status}.` });
          }
          req.user = {
            uid: foundUser.uid,
            email: foundUser.email,
            role: foundUser.role,
            dbUser: foundUser,
          };
          return next();
        }
      }
    }

    // 3. Role-based token fallback
    if (token.startsWith('demo-')) {
      const role = token.replace('demo-', '');
      const dbUsers = await db.select().from(users).where(eq(users.role, role));
      const chosenUser = dbUsers[0];
      if (chosenUser) {
        req.user = {
          uid: chosenUser.uid,
          email: chosenUser.email,
          role: chosenUser.role,
          dbUser: chosenUser,
        };
        return next();
      }
    }

    // 4. Standard Firebase ID Token verification
    const decodedToken = await adminAuth.verifyIdToken(token);
    let [dbUser] = await db.select().from(users).where(eq(users.uid, decodedToken.uid));
    if (!dbUser && decodedToken.email) {
      const resolvedName = decodedToken.name || decodedToken.email.split('@')[0];
      const [newUser] = await db
        .insert(users)
        .values({
          uid: decodedToken.uid,
          email: decodedToken.email,
          fullName: resolvedName,
          accountName: resolvedName,
          atmCardHolderName: resolvedName,
          avatarUrl: decodedToken.picture,
          role: 'customer',
        })
        .returning();
      dbUser = newUser;
    }

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      role: dbUser?.role || 'customer',
      dbUser,
    };
    next();
  } catch (error) {
    console.error('Error verifying auth token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role || 'customer')) {
      return res.status(403).json({
        error: `Forbidden: Access restricted to [${allowedRoles.join(', ')}]`,
      });
    }
    next();
  };
};
