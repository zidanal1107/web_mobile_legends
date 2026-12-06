import { prisma } from '@/lib/prisma';
import { AppError, NotFoundError } from '@/lib/errors';
import { LocalStorageAdapter } from './storage/local.storage';
import { VercelBlobStorageAdapter } from './storage/vercel-blob.storage';
import { StorageAdapter } from './storage/storage.interface';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

/**
 * Produksi memakai Vercel Blob. LocalStorageAdapter hanya untuk development
 * tanpa token (filesystem Vercel bersifat read-only & ephemeral).
 */
function getStorage(): StorageAdapter {
  if (process.env.BLOB_READ_WRITE_TOKEN) return new VercelBlobStorageAdapter();
  if (process.env.NODE_ENV === 'production') {
    throw new Error('BLOB_READ_WRITE_TOKEN wajib diisi di production');
  }
  return new LocalStorageAdapter();
}

export class MediaService {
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
    const stored = await getStorage().save(file);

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

    const storage = getStorage();
    const stored = await storage.save(file);
    await storage.remove(existing.filePath);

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
    await getStorage().remove(existing.filePath);
  }
}
