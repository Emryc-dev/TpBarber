import type { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma';

export async function recordAdminAuditLog(params: {
  adminId?: string | null;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminId: params.adminId ?? null,
        adminEmail: params.adminEmail,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId ?? null,
        details: params.details,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch (err) {
    // Audit logging should never crash the request, but must be visible in server logs
    console.error('[AuditLog] Failed to record admin audit event:', err);
  }
}
