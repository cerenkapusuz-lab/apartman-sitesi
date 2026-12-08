import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';

export type UserRole = 'admin' | 'resident' | 'security';

export interface AuthUser {
  id: number;
  apartmentNo: string | null;
  fullName: string;
  email: string;
  role: UserRole;
  mustChangePassword: boolean;
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
}

// Session secret from env or secure random fallback in memory (never hardcoded)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

interface TokenPayload {
  uid: number;
  role: UserRole;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input + '='.repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

export function createSessionToken(userId: number, role: UserRole): string {
  const payload: TokenPayload = {
    uid: userId,
    role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const headerPart = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadPart = base64UrlEncode(JSON.stringify(payload));
  const data = `${headerPart}.${payloadPart}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest();
  return `${data}.${base64UrlEncode(sig)}`;
}

export function verifySessionToken(token: string): AuthUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerPart, payloadPart, sigPart] = parts;
    const data = `${headerPart}.${payloadPart}`;
    const expectedSig = base64UrlEncode(crypto.createHmac('sha256', SESSION_SECRET).update(data).digest());

    const sigBuf = Buffer.from(sigPart);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(payloadPart)) as TokenPayload;
    if (!payload.uid || !payload.exp || payload.exp < Date.now()) {
      return null;
    }

    const row = db
      .prepare(
        `SELECT id, apartment_no, full_name, email, role, is_active, must_change_password
         FROM users WHERE id = ? AND is_active = 1`
      )
      .get(payload.uid) as
      | {
          id: number;
          apartment_no: string | null;
          full_name: string;
          email: string;
          role: UserRole;
          is_active: number;
          must_change_password: number;
        }
      | undefined;

    if (!row) return null;

    return {
      id: row.id,
      apartmentNo: row.apartment_no,
      fullName: row.full_name,
      email: row.email,
      role: row.role,
      mustChangePassword: row.must_change_password === 1,
    };
  } catch {
    return null;
  }
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Oturum açmanız gerekmektedir.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Oturum süresi dolmuş veya geçersiz. Lütfen tekrar giriş yapın.' });
    return;
  }

  req.user = user;
  next();
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Kimlik doğrulaması gerekli.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'Bu işlem veya veri alanı için yetkiniz bulunmamaktadır.' });
      return;
    }
    next();
  };
}

export function generateTemporaryPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#';
  const bytes = crypto.randomBytes(10);
  let result = '';
  for (let i = 0; i < 10; i++) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
}
