import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standar GCM 96-bit
const CURRENT_KEY_VERSION = process.env.ENCRYPTION_KEY_VERSION || 'v1';

function getMasterKey(): Buffer {
  const hexKey = process.env.ENCRYPTION_KEY || process.env.ENCRYPTION_MASTER_KEY;
  if (!hexKey || hexKey.length !== 64) {
    throw new Error('ENCRYPTION_KEY harus berupa 64 karakter hex (32 bytes)');
  }
  return Buffer.from(hexKey, 'hex');
}

export interface EncryptedPayload {
  ciphertext: string; // Format: iv:authTag:encryptedData (hex)
  keyVersion: string;
}

export function encryptCredentials(plainData: Record<string, unknown>): EncryptedPayload {
  const key = getMasterKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const jsonString = JSON.stringify(plainData);
  const encrypted = Buffer.concat([cipher.update(jsonString, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`,
    keyVersion: CURRENT_KEY_VERSION,
  };
}

export function decryptCredentials<T = Record<string, unknown>>(ciphertext: string): T {
  const parts = ciphertext.split(':');
  if (parts.length !== 3) {
    throw new Error('Format ciphertext tidak valid');
  }

  const [ivHex, authTagHex, encryptedHex] = parts;
  const key = getMasterKey();
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const encrypted = Buffer.from(encryptedHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return JSON.parse(decrypted.toString('utf8')) as T;
}