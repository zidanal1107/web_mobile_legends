import { del, put } from '@vercel/blob';
import { StorageAdapter, StoredFileResult } from './storage.interface';

/**
 * Menyimpan file media di Vercel Blob.
 * Path yang disimpan ke DB adalah URL publik Blob sehingga bisa langsung
 * dipakai oleh <img> tanpa endpoint penengah.
 */
export class VercelBlobStorageAdapter implements StorageAdapter {
  private readonly allowedPrefix = 'uploads/';

  async save(file: File): Promise<StoredFileResult> {
    const ext = file.name.includes('.') ? `.${file.name.split('.').pop()}` : '';
    const pathname = `${this.allowedPrefix}${Date.now()}-${crypto.randomUUID()}${ext}`;

    const blob = await put(pathname, file, {
      access: 'public',
      contentType: file.type,
      addRandomSuffix: false,
    });

    return {
      fileName: file.name,
      filePath: blob.url,
      mimeType: file.type,
      fileSize: file.size,
    };
  }

  async remove(filePath: string): Promise<void> {
    // Data lama hasil LocalStorageAdapter berupa path relatif; tidak ada Blob yang perlu dihapus.
    if (!filePath.startsWith('http://') && !filePath.startsWith('https://')) return;

    try {
      const url = new URL(filePath);
      const pathname = url.pathname.replace(/^\//, '');
      if (!pathname.startsWith(this.allowedPrefix)) return;
      await del(filePath);
    } catch {
      // URL tidak valid / sudah dihapus: abaikan agar penghapusan media tetap berhasil.
    }
  }
}
