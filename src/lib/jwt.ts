import { SignJWT, jwtVerify } from 'jose';
import crypto from 'crypto';
import { Role } from '@prisma/client';

const BASE_JWT_SECRET =
  process.env.JWT_SECRET || 'fallback-jwt-secret-minimal-32-karakter!!';

const ACCESS_SECRET = new TextEncoder().encode(
  process.env.JWT_ACCESS_SECRET || `${BASE_JWT_SECRET}:access`
);
const REFRESH_SECRET = new TextEncoder().encode(
  process.env.JWT_REFRESH_SECRET || `${BASE_JWT_SECRET}:refresh`
);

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
    .sign(ACCESS_SECRET);
}

export async function signRefreshToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setJti(crypto.randomUUID()) // Mencegah token identik jika dibuat di detik yang sama
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(REFRESH_SECRET);
}

export async function verifyAccessToken(token: string): Promise<JwtPayloadData> {
  const { payload } = await jwtVerify(token, ACCESS_SECRET);
  return {
    sub: payload.sub as string,
    email: payload.email as string,
    role: payload.role as Role,
  };
}

export async function verifyRefreshToken(token: string): Promise<{ sub: string }> {
  const { payload } = await jwtVerify(token, REFRESH_SECRET);
  return { sub: payload.sub as string };
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}