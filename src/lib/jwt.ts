import { SignJWT, jwtVerify } from 'jose';
import crypto from 'crypto';
import { Role } from '@prisma/client';

const DEV_FALLBACK_SECRET = 'fallback-jwt-secret-minimal-32-karakter!!';

function getSecrets() {
  const base = process.env.JWT_SECRET;
  if (!base || base.length < 32) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET minimal 32 karakter wajib diisi di production');
    }
    return {
      access: new TextEncoder().encode(process.env.JWT_ACCESS_SECRET || `${DEV_FALLBACK_SECRET}:access`),
      refresh: new TextEncoder().encode(process.env.JWT_REFRESH_SECRET || `${DEV_FALLBACK_SECRET}:refresh`),
    };
  }

  return {
    access: new TextEncoder().encode(process.env.JWT_ACCESS_SECRET || `${base}:access`),
    refresh: new TextEncoder().encode(process.env.JWT_REFRESH_SECRET || `${base}:refresh`),
  };
}

export interface JwtPayloadData {
  sub: string; // userId
  email: string;
  role: Role;
}

export async function signAccessToken(payload: JwtPayloadData): Promise<string> {
  return new SignJWT({ email: payload.email, role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(getSecrets().access);
}

export async function signRefreshToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setJti(crypto.randomUUID()) // Mencegah token identik jika dibuat di detik yang sama
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecrets().refresh);
}

export async function verifyAccessToken(token: string): Promise<JwtPayloadData> {
  const { payload } = await jwtVerify(token, getSecrets().access);
  return {
    sub: payload.sub as string,
    email: payload.email as string,
    role: payload.role as Role,
  };
}

export async function verifyRefreshToken(token: string): Promise<{ sub: string }> {
  const { payload } = await jwtVerify(token, getSecrets().refresh);
  return { sub: payload.sub as string };
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
