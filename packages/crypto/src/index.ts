import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard for GCM
const AUTH_TAG_LENGTH = 16;

export interface EncryptedPayload {
  ciphertext: string; // Hex string
  iv: string;         // Hex string
  authTag: string;    // Hex string
}

/**
 * Encrypts plaintext using AES-256-GCM.
 * @param plaintext Content to encrypt
 * @param masterKeyHex 64-char hex key (32 bytes)
 */
export function encryptContent(plaintext: string, masterKeyHex: string): EncryptedPayload {
  const key = Buffer.from(masterKeyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('ENCRYPTION_ERROR: Master key must be 32 bytes (64 hex characters).');
  }

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag().toString('hex');

  return {
    ciphertext: encrypted,
    iv: iv.toString('hex'),
    authTag: authTag
  };
}

/**
 * Decrypts AES-256-GCM payload.
 * @param payload Encrypted payload
 * @param masterKeyHex 64-char hex key (32 bytes)
 */
export function decryptContent(payload: EncryptedPayload, masterKeyHex: string): string {
  const key = Buffer.from(masterKeyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('ENCRYPTION_ERROR: Master key must be 32 bytes (64 hex characters).');
  }

  const iv = Buffer.from(payload.iv, 'hex');
  const authTag = Buffer.from(payload.authTag, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });

  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(payload.ciphertext, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
