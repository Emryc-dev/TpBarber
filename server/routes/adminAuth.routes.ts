import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { env } from '../config/env';
import {
  ADMIN_COOKIE_NAME,
  requireAdminAuth,
  verifyAdminOrigin,
  type AdminAuthedRequest,
} from '../middleware/auth';
import {
  generateSalt,
  hashPassword,
  safeEqualStrings,
  signAdminToken,
  type AdminTokenPayload,
} from '../utils/crypto';
import { getSupabaseServerClient } from '../services/supabase';
import { recordAdminAuditLog } from '../services/audit';

const router = Router();

// Brute-force protection: max 8 attempts per 15 minutes per IP
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Trop de tentatives de connexion. Patientez 15 minutes avant de réessayer.',
  },
});

const loginSchema = z.object({
  email: z.string().trim().email().transform((e) => e.toLowerCase()),
  password: z.string().min(1).max(128),
});

function setAdminSessionCookie(res: Response, token: string): void {
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'strict',
    path: '/api/admin',
    maxAge: env.adminSessionTtlMs,
  });
}

function clearAdminSessionCookie(res: Response): void {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'strict',
    path: '/api/admin',
  });
}

router.use(verifyAdminOrigin);

router.get('/status', async (_req, res) => {
  try {
    const settings = await prisma.studioSettings.findUnique({
      where: { id: 'default' },
    });
    res.json({
      mode: 'login',
      allowSetup: false,
      envConfigured: env.adminPasscode.length > 0,
      studioName: settings?.studioName ?? 'TP Barber · Douala',
    });
  } catch (err) {
    console.error('[AdminAuth] GET /status error:', err);
    res.status(500).json({ error: 'Unable to check admin status.' });
  }
});

// Web-based admin registration is permanently disabled; admins are provisioned in Supabase
router.all('/setup', (_req, res) => {
  res.status(403).json({
    error: 'La création de compte administrateur depuis le web est désactivée.',
  });
});

router.post('/login', adminLoginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Veuillez renseigner votre email et votre mot de passe.' });
    return;
  }

  const { email, password } = parsed.data;

  try {
    let matchedAdmin = await prisma.admin.findUnique({ where: { email } });
    const isEnvAdminEmail =
      env.adminEmail.length > 0 && safeEqualStrings(email, env.adminEmail);

    // Must be registered as an active Admin in Supabase DB (or match ADMIN_EMAIL env)
    if (!matchedAdmin && !isEnvAdminEmail) {
      await recordAdminAuditLog({
        adminEmail: email,
        action: 'admin.login_rejected_not_admin',
        targetType: 'Admin',
        ipAddress: req.ip ?? null,
      });
      res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
      return;
    }

    if (matchedAdmin && !matchedAdmin.isActive) {
      res.status(403).json({ error: 'Ce compte administrateur est désactivé.' });
      return;
    }

    let verified = false;

    // 1. Primary: Verify email + password against Supabase Auth (admin created in Supabase Dashboard)
    const supabase = getSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (!error && data?.user) {
        verified = true;
        if (!matchedAdmin && isEnvAdminEmail) {
          const salt = generateSalt();
          matchedAdmin = await prisma.admin.create({
            data: {
              email,
              name:
                (typeof data.user.user_metadata?.full_name === 'string' &&
                  data.user.user_metadata.full_name.trim()) ||
                'TP Barber Director',
              role: 'Studio Director',
              passwordSalt: salt,
              passwordHash: hashPassword(crypto.randomBytes(24).toString('hex'), salt),
              isActive: true,
            },
          });
        }
      }
    }

    // 2. Fallback: env ADMIN_PASSCODE (if configured)
    if (!verified && env.adminPasscode.length > 0 && isEnvAdminEmail) {
      if (safeEqualStrings(password, env.adminPasscode)) {
        verified = true;
        if (!matchedAdmin) {
          const salt = generateSalt();
          matchedAdmin = await prisma.admin.create({
            data: {
              email,
              name: 'TP Barber Director',
              role: 'Studio Director',
              passwordSalt: salt,
              passwordHash: hashPassword(env.adminPasscode, salt),
              isActive: true,
            },
          });
        }
      }
    }

    // 3. Fallback: local scrypt hash in Admin table (if seeded via Prisma)
    if (
      !verified &&
      matchedAdmin &&
      matchedAdmin.passwordSalt &&
      matchedAdmin.passwordHash
    ) {
      const candidateHash = hashPassword(password, matchedAdmin.passwordSalt);
      if (safeEqualStrings(candidateHash, matchedAdmin.passwordHash)) {
        verified = true;
      }
    }

    if (!verified || !matchedAdmin) {
      await recordAdminAuditLog({
        adminEmail: email,
        action: 'admin.login_failed',
        targetType: 'Admin',
        ipAddress: req.ip ?? null,
      });
      res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
      return;
    }

    const now = Date.now();
    const jti = crypto.randomUUID();
    const exp = now + env.adminSessionTtlMs;

    await prisma.adminSession.create({
      data: {
        jti,
        adminId: matchedAdmin.id,
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
        expiresAt: new Date(exp),
      },
    });

    const payload: AdminTokenPayload = {
      type: 'admin',
      adminId: matchedAdmin.id,
      sub: matchedAdmin.email,
      name: matchedAdmin.name,
      role: matchedAdmin.role,
      jti,
      iat: now,
      exp,
    };
    const token = signAdminToken(payload);
    setAdminSessionCookie(res, token);

    await recordAdminAuditLog({
      adminId: matchedAdmin.id,
      adminEmail: matchedAdmin.email,
      action: 'admin.login',
      targetType: 'Admin',
      targetId: matchedAdmin.id,
      ipAddress: req.ip ?? null,
    });

    res.json({
      token,
      expiresAt: exp,
      admin: {
        name: matchedAdmin.name,
        email: matchedAdmin.email,
        role: matchedAdmin.role,
      },
    });
  } catch (err) {
    console.error('[AdminAuth] POST /login error:', err);
    res.status(500).json({ error: 'Échec de la connexion administrateur.' });
  }
});

router.get('/me', requireAdminAuth, (req: AdminAuthedRequest, res) => {
  const s = req.adminSession!;
  res.json({
    admin: {
      name: s.name,
      email: s.sub,
      role: s.role,
    },
    expiresAt: s.exp,
  });
});

router.post('/logout', requireAdminAuth, async (req: AdminAuthedRequest, res) => {
  const s = req.adminSession!;
  try {
    await prisma.adminSession.updateMany({
      where: { jti: s.jti, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await recordAdminAuditLog({
      adminId: s.adminId,
      adminEmail: s.sub,
      action: 'admin.logout',
      targetType: 'AdminSession',
      targetId: s.jti,
      ipAddress: req.ip ?? null,
    });
  } finally {
    clearAdminSessionCookie(res);
  }
  res.json({ ok: true });
});

export default router;
