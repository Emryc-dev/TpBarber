import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import {
  requireClientAuth,
  type ClientAuthedRequest,
} from '../middleware/auth';

const router = Router();

const updateProfileSchema = z.object({
  phone: z.string().trim().min(6).max(30).optional(),
  name: z.string().trim().min(2).max(80).optional(),
});

// Explicitly block Apple Sign-In on the backend
router.all('/apple', (_req, res) => {
  res.status(501).json({
    error: 'Apple Sign-In is currently unavailable. Please continue with Google.',
    code: 'apple_auth_disabled',
  });
});

router.all('/apple/*', (_req, res) => {
  res.status(501).json({
    error: 'Apple Sign-In is currently unavailable. Please continue with Google.',
    code: 'apple_auth_disabled',
  });
});

// Sync / fetch current authenticated Google user + profile summary
router.get('/me', requireClientAuth, async (req: ClientAuthedRequest, res) => {
  const user = req.clientUser!;
  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      provider: user.provider === 'google' ? ('google' as const) : ('email' as const),
      initials: user.initials,
      avatarUrl: user.avatarUrl,
      phone: user.phone,
      points: user.points,
      memberSince: user.memberSince,
    },
  });
});

router.patch('/me', requireClientAuth, async (req: ClientAuthedRequest, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile update payload.' });
    return;
  }

  const user = req.clientUser!;
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
    },
  });

  res.json({
    user: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      provider: user.provider === 'google' ? ('google' as const) : ('email' as const),
      initials: updated.initials,
      avatarUrl: updated.avatarUrl,
      phone: updated.phone,
      points: updated.points,
      memberSince: updated.memberSince,
    },
  });
});

export default router;
