import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { StorageAdapter, StoredFileResult } from './storage.interface';

export class LocalStorageAdapter implements StorageAdapter {
  private readonly uploadDir = path.join(process.cwd(), 'public', 'uploads');

  async save(file: File): Promise<StoredFileResult> {
    await fs.mkdir(this.uploadDir, { recursive: true });

    const ext = path.extname(file.name) || '.bin';
    const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    const fullPath = path.join(this.uploadDir, uniqueName);

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(fullPath, buffer);

    return {
      fileName: file.name,
      filePath: `/uploads/${uniqueName}`,
      mimeType: file.type,
      fileSize: file.size,
    };
  }

  async remove(filePath: string): Promise<void> {
    if (!filePath.startsWith('/uploads/')) return;
    const fullPath = path.join(process.cwd(), 'public', filePath);
    await fs.unlink(fullPath).catch(() => {});
  }
}