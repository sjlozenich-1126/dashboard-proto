/**
 * Token encryption helpers.
 * Use a 32-byte key from env: TOKEN_ENCRYPTION_KEY (base64 or hex).
 * In production prefer a KMS (AWS KMS, GCP KMS, or Supabase Vault).
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'

const ALGO = 'aes-256-gcm'
const IV_LEN = 12
const TAG_LEN = 16

function getKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY
  if (!raw) {
    throw new Error('TOKEN_ENCRYPTION_KEY is not set')
  }
  // Accept base64 or derive from a passphrase
  if (raw.length === 44 || raw.endsWith('=')) {
    return Buffer.from(raw, 'base64')
  }
  return scryptSync(raw, 'nexus-salt', 32)
}

/** Encrypt plaintext → base64(iv + ciphertext + tag) */
export function encrypt(plaintext: string): string {
  const key = getKey()
  const iv = randomBytes(IV_LEN)
  const cipher = createCipheriv(ALGO, key, iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, encrypted, tag]).toString('base64')
}

/** Decrypt base64(iv + ciphertext + tag) → plaintext */
export function decrypt(payload: string): string {
  const key = getKey()
  const buf = Buffer.from(payload, 'base64')
  const iv = buf.subarray(0, IV_LEN)
  const tag = buf.subarray(buf.length - TAG_LEN)
  const data = buf.subarray(IV_LEN, buf.length - TAG_LEN)
  const decipher = createDecipheriv(ALGO, key, iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
}
