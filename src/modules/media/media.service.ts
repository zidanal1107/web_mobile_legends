import { prisma } from '@/lib/prisma';
import { AppError, NotFoundError } from '@/lib/errors';
import { LocalStorageAdapter } from './storage/local.storage';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export class MediaService {
  private static storage = new LocalStorageAdapter();

  static validateFile(file: File) {
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      throw new AppError('Format file harus JPG, PNG, WEBP, GIF, atau SVG', 400, 'INVALID_FILE_TYPE');
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new AppError('Ukuran file maksimal 5 MB', 400, 'FILE_TOO_LARGE');
    }
  }

  static async upload(uploadedById: string, file: File, altText?: string) {
    this.validateFile(file);
    const stored = await this.storage.save(file);

    return prisma.media.create({
      data: {
        uploadedById,
        fileName: stored.fileName,
        filePath: stored.filePath,
        mimeType: stored.mimeType,
        fileSize: stored.fileSize,
        altText: altText || stored.fileName,
      },
    });
  }

  static async replace(mediaId: string, file: File) {
    this.validateFile(file);
    const existing = await prisma.media.findUnique({ where: { id: mediaId } });
    if (!existing) throw new NotFoundError('Media tidak ditemukan');

    const stored = await this.storage.save(file);
    await this.storage.remove(existing.filePath);

    return prisma.media.update({
      where: { id: mediaId },
      data: {
        fileName: stored.fileName,
        filePath: stored.filePath,
        mimeType: stored.mimeType,
        fileSize: stored.fileSize,
      },
    });
  }

  static async remove(mediaId: string) {
    const existing = await prisma.media.findUnique({ where: { id: mediaId } });
    if (!existing) throw new NotFoundError('Media tidak ditemukan');

    await prisma.media.delete({ where: { id: mediaId } });
    await this.storage.remove(existing.filePath);
  }
}