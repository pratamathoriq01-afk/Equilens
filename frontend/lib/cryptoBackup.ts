/**
 * Client-Side Web Crypto Utilities:
 *   1. AES-GCM 256-bit + PBKDF2 passphrase encryption for Demo Account Backup JSON.
 *   2. SHA-256 Integrity Digest for Classroom Demo Trading Reports (verifiable by lecturers).
 */

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    return "UNAVAILABLE";
  }
  const encoded = new TextEncoder().encode(input);
  const buf = await window.crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations: 120_000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export interface EncryptedBackupEnvelope {
  format: "EQUILENS_AES_GCM_256_V1";
  createdAt: string;
  salt: string;
  iv: string;
  ciphertext: string;
}

export async function encryptBackupJson(
  plainJson: string,
  passphrase: string
): Promise<string> {
  if (!passphrase.trim()) return plainJson;
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const cipherBuf = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    new TextEncoder().encode(plainJson)
  );
  const envelope: EncryptedBackupEnvelope = {
    format: "EQUILENS_AES_GCM_256_V1",
    createdAt: new Date().toISOString(),
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(cipherBuf)),
  };
  return JSON.stringify(envelope, null, 2);
}

export async function decryptBackupJson(
  rawText: string,
  passphrase: string
): Promise<string> {
  const parsed = JSON.parse(rawText) as Partial<EncryptedBackupEnvelope>;
  if (parsed.format !== "EQUILENS_AES_GCM_256_V1") {
    return rawText;
  }
  if (!passphrase.trim()) {
    throw new Error("Passphrase required to decrypt AES-256 backup.");
  }
  const salt = fromBase64(parsed.salt || "");
  const iv = fromBase64(parsed.iv || "");
  const ciphertext = fromBase64(parsed.ciphertext || "");
  const key = await deriveAesKey(passphrase, salt);
  const plainBuf = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    ciphertext as BufferSource
  );
  return new TextDecoder().decode(plainBuf);
}
