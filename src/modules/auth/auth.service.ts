import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} from '@/lib/jwt';
import { AppError, ConflictError, NotFoundError, UnauthorizedError } from '@/lib/errors';
import { z } from 'zod';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
} from './auth.schema';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari

export class AuthService {
  static async register(input: z.infer<typeof registerSchema>) {
    const existing = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (existing) {
      throw new ConflictError('Email sudah terdaftar');
    }

    const passwordHash = await bcrypt.hash(input.password, 12);

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    const tokens = await this.issueTokenPair(user.id, user.email, user.role);
    return { user, ...tokens };
  }

  static async login(input: z.infer<typeof loginSchema>) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (!user) {
      throw new UnauthorizedError('Email atau password salah');
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Email atau password salah');
    }

    const tokens = await this.issueTokenPair(user.id, user.email, user.role);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      ...tokens,
    };
  }

  static async refresh(rawRefreshToken: string) {
    let payload: { sub: string };
    try {
      payload = await verifyRefreshToken(rawRefreshToken);
    } catch {
      throw new UnauthorizedError('Refresh token tidak valid atau kedaluwarsa');
    }

    const tokenHash = hashToken(rawRefreshToken);
    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!storedToken || storedToken.revokedAt || storedToken.expiresAt < new Date()) {
      // Token reuse detection: jika token yang sudah di-revoke dipakai lagi, cabut semua sesi user
      if (storedToken?.revokedAt) {
        await prisma.refreshToken.updateMany({
          where: { userId: storedToken.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      throw new UnauthorizedError('Sesi tidak valid, silakan login ulang');
    }

    // Rotasi refresh token (revoke yang lama, terbitkan yang baru)
    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await this.issueTokenPair(
      storedToken.user.id,
      storedToken.user.email,
      storedToken.user.role
    );

    return tokens;
  }

  static async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  static async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) throw new NotFoundError('User tidak ditemukan');
    return user;
  }

  static async updateMe(userId: string, input: z.infer<typeof updateProfileSchema>) {
    return prisma.user.update({
      where: { id: userId },
      data: input,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        updatedAt: true,
      },
    });
  }

  private static async issueTokenPair(
    userId: string,
    email: string,
    role: 'customer' | 'seller' | 'joki' | 'admin'
  ) {
    const [accessToken, refreshToken] = await Promise.all([
      signAccessToken({ sub: userId, email, role }),
      signRefreshToken(userId),
    ]);

    await prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });

    return { accessToken, refreshToken };
  }
}