export interface StoredFileResult {
  fileName: string;
  filePath: string; // URL relatif atau CDN URL
  mimeType: string;
  fileSize: number;
}

export interface StorageAdapter {
  save(file: File): Promise<StoredFileResult>;
  remove(filePath: string): Promise<void>;
}