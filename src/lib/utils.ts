import crypto from 'crypto';

export function generateOrderCode(prefix: 'TOPUP' | 'JOKI' | 'ACC'): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `INV-${prefix}-${date}-${randomPart}`;
}