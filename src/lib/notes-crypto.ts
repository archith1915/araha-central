const VAULT_VERSION = 1 as const;
const KDF_ITERATIONS = 600_000;
const AES_ALGORITHM = "AES-GCM";
const KDF_ALGORITHM = "PBKDF2";

export type WrappedKey = {
  iv: string;
  ciphertext: string;
};

export type NotesVaultEnvelope = {
  version: typeof VAULT_VERSION;
  kdf: "PBKDF2-SHA256";
  iterations: number;
  salt: string;
  passwordWrappedKey: WrappedKey;
  recoveryWrappedKey: WrappedKey;
};

export type EncryptedValue = {
  version: typeof VAULT_VERSION;
  algorithm: "AES-256-GCM";
  iv: string;
  ciphertext: string;
};

export type UnlockedNotesVault = CryptoKey;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function asBufferSource(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return copy.buffer;
}

function requireWebCrypto(): Crypto {
  if (!globalThis.crypto?.subtle || !globalThis.crypto.getRandomValues) {
    throw new Error("This browser does not provide the cryptographic APIs required by Notes.");
  }
  return globalThis.crypto;
}

function randomBytes(length: number): Uint8Array {
  return requireWebCrypto().getRandomValues(new Uint8Array(length));
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function deriveWrappingKey(passphrase: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const crypto = requireWebCrypto();
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    KDF_ALGORITHM,
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: KDF_ALGORITHM, hash: "SHA-256", salt: asBufferSource(salt), iterations },
    material,
    { name: AES_ALGORITHM, length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function importVaultKey(rawKey: Uint8Array): Promise<UnlockedNotesVault> {
  return requireWebCrypto().subtle.importKey(
    "raw",
    asBufferSource(rawKey),
    { name: AES_ALGORITHM },
    false,
    ["encrypt", "decrypt"]
  );
}

async function wrapRawKey(rawVaultKey: Uint8Array, wrappingKey: CryptoKey): Promise<WrappedKey> {
  const iv = randomBytes(12);
  const ciphertext = await requireWebCrypto().subtle.encrypt(
    { name: AES_ALGORITHM, iv: asBufferSource(iv) },
    wrappingKey,
    asBufferSource(rawVaultKey)
  );
  return { iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(ciphertext)) };
}

async function unwrapRawKey(wrapped: WrappedKey, wrappingKey: CryptoKey): Promise<Uint8Array> {
  const plaintext = await requireWebCrypto().subtle.decrypt(
    { name: AES_ALGORITHM, iv: asBufferSource(fromBase64(wrapped.iv)) },
    wrappingKey,
    asBufferSource(fromBase64(wrapped.ciphertext))
  );
  return new Uint8Array(plaintext);
}

export function generateRecoveryKey(): string {
  return toBase64(randomBytes(32)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function recoveryKeyBytes(recoveryKey: string): Uint8Array {
  const normalized = recoveryKey.trim().replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const bytes = fromBase64(padded);
  if (bytes.length !== 32) throw new Error("The recovery key is invalid.");
  return bytes;
}

async function importRecoveryWrappingKey(recoveryKey: string): Promise<CryptoKey> {
  return requireWebCrypto().subtle.importKey(
    "raw",
    asBufferSource(recoveryKeyBytes(recoveryKey)),
    { name: AES_ALGORITHM },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function createNotesVault(passphrase: string): Promise<{
  envelope: NotesVaultEnvelope;
  vault: UnlockedNotesVault;
  recoveryKey: string;
}> {
  if (passphrase.trim().length < 12) {
    throw new Error("Use a passphrase with at least 12 characters.");
  }

  const salt = randomBytes(16);
  const rawVaultKey = randomBytes(32);
  const recoveryKey = generateRecoveryKey();
  const passwordKey = await deriveWrappingKey(passphrase, salt, KDF_ITERATIONS);
  const recoveryWrappingKey = await importRecoveryWrappingKey(recoveryKey);

  const [passwordWrappedKey, recoveryWrappedKey, vault] = await Promise.all([
    wrapRawKey(rawVaultKey, passwordKey),
    wrapRawKey(rawVaultKey, recoveryWrappingKey),
    importVaultKey(rawVaultKey)
  ]);

  rawVaultKey.fill(0);

  return {
    envelope: {
      version: VAULT_VERSION,
      kdf: "PBKDF2-SHA256",
      iterations: KDF_ITERATIONS,
      salt: toBase64(salt),
      passwordWrappedKey,
      recoveryWrappedKey
    },
    vault,
    recoveryKey
  };
}

export async function unlockNotesVaultWithPassphrase(
  passphrase: string,
  envelope: NotesVaultEnvelope
): Promise<UnlockedNotesVault> {
  if (envelope.version !== VAULT_VERSION || envelope.kdf !== "PBKDF2-SHA256"
    || !Number.isSafeInteger(envelope.iterations) || envelope.iterations < 100_000 || envelope.iterations > 1_000_000) {
    throw new Error("This Notes vault uses an unsupported encryption format.");
  }
  const salt = fromBase64(envelope.salt);
  if (salt.length !== 16) throw new Error("The Notes vault configuration is invalid.");
  const wrappingKey = await deriveWrappingKey(passphrase, salt, envelope.iterations);
  try {
    const rawVaultKey = await unwrapRawKey(envelope.passwordWrappedKey, wrappingKey);
    const vault = await importVaultKey(rawVaultKey);
    rawVaultKey.fill(0);
    return vault;
  } catch {
    throw new Error("The passphrase is incorrect or the vault data is damaged.");
  }
}

export async function unlockNotesVaultWithRecoveryKey(
  recoveryKey: string,
  envelope: NotesVaultEnvelope
): Promise<UnlockedNotesVault> {
  if (envelope.version !== VAULT_VERSION) {
    throw new Error("This Notes vault uses an unsupported encryption format.");
  }
  try {
    const wrappingKey = await importRecoveryWrappingKey(recoveryKey);
    const rawVaultKey = await unwrapRawKey(envelope.recoveryWrappedKey, wrappingKey);
    const vault = await importVaultKey(rawVaultKey);
    rawVaultKey.fill(0);
    return vault;
  } catch {
    throw new Error("The recovery key is incorrect or the vault data is damaged.");
  }
}

export async function encryptNotesText(
  value: string,
  vault: UnlockedNotesVault,
  context: string
): Promise<EncryptedValue> {
  const iv = randomBytes(12);
  const ciphertext = await requireWebCrypto().subtle.encrypt(
    { name: AES_ALGORITHM, iv: asBufferSource(iv), additionalData: asBufferSource(encoder.encode(context)) },
    vault,
    encoder.encode(value)
  );
  return {
    version: VAULT_VERSION,
    algorithm: "AES-256-GCM",
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext))
  };
}

export async function decryptNotesText(
  value: EncryptedValue,
  vault: UnlockedNotesVault,
  context: string
): Promise<string> {
  if (value.version !== VAULT_VERSION || value.algorithm !== "AES-256-GCM") {
    throw new Error("This note uses an unsupported encryption format.");
  }
  try {
    const plaintext = await requireWebCrypto().subtle.decrypt(
      { name: AES_ALGORITHM, iv: asBufferSource(fromBase64(value.iv)), additionalData: asBufferSource(encoder.encode(context)) },
      vault,
      asBufferSource(fromBase64(value.ciphertext))
    );
    return decoder.decode(plaintext);
  } catch {
    throw new Error("The note could not be decrypted. Check the vault key and note integrity.");
  }
}

export async function encryptNotesBytes(
  value: ArrayBuffer,
  vault: UnlockedNotesVault,
  context: string
): Promise<EncryptedValue> {
  const iv = randomBytes(12);
  const ciphertext = await requireWebCrypto().subtle.encrypt(
    { name: AES_ALGORITHM, iv: asBufferSource(iv), additionalData: asBufferSource(encoder.encode(context)) },
    vault,
    value
  );
  return {
    version: VAULT_VERSION,
    algorithm: "AES-256-GCM",
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext))
  };
}

export async function decryptNotesBytes(
  value: EncryptedValue,
  vault: UnlockedNotesVault,
  context: string
): Promise<ArrayBuffer> {
  if (value.version !== VAULT_VERSION || value.algorithm !== "AES-256-GCM") {
    throw new Error("This attachment uses an unsupported encryption format.");
  }
  try {
    return await requireWebCrypto().subtle.decrypt(
      { name: AES_ALGORITHM, iv: asBufferSource(fromBase64(value.iv)), additionalData: asBufferSource(encoder.encode(context)) },
      vault,
      asBufferSource(fromBase64(value.ciphertext))
    );
  } catch {
    throw new Error("The attachment could not be decrypted. Check the vault key and attachment integrity.");
  }
}
