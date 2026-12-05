import { EscrowStatus } from '@prisma/client';
import { ConflictError } from '@/lib/errors';

const ALLOWED_TRANSITIONS: Record<EscrowStatus, EscrowStatus[]> = {
  awaiting_delivery: ['delivered', 'cancelled', 'refunded'],
  delivered: ['awaiting_confirmation', 'disputed', 'released'],
  awaiting_confirmation: ['released', 'disputed'],
  disputed: ['released', 'refunded'],
  released: [],
  refunded: [],
  cancelled: [],
};

export function assertValidEscrowTransition(
  currentStatus: EscrowStatus,
  nextStatus: EscrowStatus
): void {
  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw new ConflictError(
      `Transisi status rekber tidak valid: dari '${currentStatus}' ke '${nextStatus}'`
    );
  }
}