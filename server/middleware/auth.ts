import type { NextFunction, Request, Response } from 'express';
import type { Admin, User } from '@prisma/client';
import { prisma } from '../db/prisma';
import { env } from '../config/env';
import { getSupabaseServerClient } from '../services/supabase';
import { verifyAdminToken, type AdminTokenPayload } from '../utils/crypto';
import { computeInitials, formatMemberSince } from '../utils/business';

export const ADMIN_COOKIE_NAME = 'tp_admin_session';

export interface ClientAuthedRequest extends Request {
  clientUser?: User;
}

export interface AdminAuthedRequest extends Request {
  adminSession?: AdminTokenPayload;
  adminRecord?: Admin | null;
}

/**
 * Verifies a Supabase Google OAuth JWT from `Authorization: Bearer <token>`,
 * blocks Apple sign-in, and upserts/loads the User record in PostgreSQL.
 */
export async function requireClientAuth(
  req: ClientAuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization ?? '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'Missing access token.' });
      return;
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      res.status(503).json({
        error: 'Supabase authentication is not configured on the server.',
      });
      return;
    }

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      return;
    }

    const supaUser = data.user;
    const provider =
      String(supaUser.app_metadata?.provider ?? 'email').toLowerCase();

    // Explicitly block Apple Sign-In on the backend
    if (provider === 'apple') {
      res.status(403).json({
        error: 'Apple Sign-In is currently disabled. Please sign in with Google or Email.',
      });
      return;
    }

    const normalizedProvider = provider === 'google' ? 'google' : 'email';

    const email = (supaUser.email ?? '').trim().toLowerCase();
    if (!email) {
      res.status(400).json({ error: 'Google account did not provide an email address.' });
      return;
    }

    const fullName =
      (typeof supaUser.user_metadata?.full_name === 'string' &&
        supaUser.user_metadata.full_name.trim()) ||
      (typeof supaUser.user_metadata?.name === 'string' &&
        supaUser.user_metadata.name.trim()) ||
      email.split('@')[0];

    const avatarUrl =
      typeof supaUser.user_metadata?.avatar_url === 'string'
        ? supaUser.user_metadata.avatar_url
        : null;

    // Upsert user in PostgreSQL
    let user = await prisma.user.findUnique({
      where: { supabaseId: supaUser.id },
    });

    if (!user) {
      // Check if an existing record shares the email
      const byEmail = await prisma.user.findUnique({ where: { email } });
      if (byEmail) {
        user = await prisma.user.update({
          where: { id: byEmail.id },
          data: {
            supabaseId: supaUser.id,
            name: byEmail.name || fullName,
            avatarUrl: avatarUrl ?? byEmail.avatarUrl,
            provider: normalizedProvider,
          },
        });
      } else {
        user = await prisma.user.create({
          data: {
            supabaseId: supaUser.id,
            email,
            name: fullName,
            initials: computeInitials(fullName),
            avatarUrl,
            provider: normalizedProvider,
            points: 0,
            memberSince: formatMemberSince(new Date()),
          },
        });
      }
    }

    req.clientUser = user;
    next();
  } catch (err) {
    console.error('[Auth] Client auth middleware error:', err);
    res.status(500).json({ error: 'Authentication verification failed.' });
  }
}

/**
 * Verifies Origin / Referer on state-changing admin requests for CSRF defense-in-depth.
 */
export function verifyAdminOrigin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (!origin) {
    // Non-browser API clients or same-origin requests without Origin header
    next();
    return;
  }

  try {
    const allowedOrigins = new Set([
      new URL(env.appUrl).origin,
      new URL(env.frontendUrl).origin,
    ]);
    const reqOrigin = new URL(origin).origin;
    const isLocalDev =
      !env.isProd &&
      (reqOrigin.startsWith('http://localhost:') ||
        reqOrigin.startsWith('http://127.0.0.1:'));

    if (!allowedOrigins.has(reqOrigin) && !isLocalDev) {
      res.status(403).json({ error: 'Cross-origin admin request blocked.' });
      return;
    }
    next();
  } catch {
    res.status(403).json({ error: 'Invalid Origin header.' });
  }
}

/**
 * Verifies admin session from HttpOnly cookie (`tp_admin_session`) or Bearer token,
 * and validates revocation & expiry against PostgreSQL `AdminSession`.
 */
export async function requireAdminAuth(
  req: AdminAuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let token: string | undefined;

    // 1. Prefer HttpOnly cookie
    if (req.cookies && typeof req.cookies[ADMIN_COOKIE_NAME] === 'string') {
      token = req.cookies[ADMIN_COOKIE_NAME];
    }

    // 2. Fallback to Authorization Bearer header
    if (!token) {
      const header = req.headers.authorization ?? '';
      if (header.startsWith('Bearer ')) {
        token = header.slice('Bearer '.length).trim();
      }
    }

    if (!token) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }

    const payload = verifyAdminToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Admin session expired or invalid.' });
      return;
    }

    // Verify revocable session in PostgreSQL
    const dbSession = await prisma.adminSession.findUnique({
      where: { jti: payload.jti },
      include: { admin: true },
    });

    if (
      !dbSession ||
      dbSession.revokedAt !== null ||
      dbSession.expiresAt.getTime() <= Date.now() ||
      !dbSession.admin.isActive
    ) {
      res.status(401).json({ error: 'Admin session has been revoked or expired.' });
      return;
    }

    req.adminSession = payload;
    req.adminRecord = dbSession.admin;
    next();
  } catch (err) {
    console.error('[AdminAuth] Middleware error:', err);
    res.status(500).json({ error: 'Admin session verification failed.' });
  }
}
