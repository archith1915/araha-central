import { webcrypto } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  createNotesVault,
  decryptNotesText,
  encryptNotesText,
  unlockNotesVaultWithPassphrase,
  unlockNotesVaultWithRecoveryKey
} from "./notes-crypto";

describe("Notes vault encryption", () => {
  beforeAll(() => {
    vi.stubGlobal("crypto", webcrypto as unknown as Crypto);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("encrypts and decrypts note content with the passphrase-unlocked vault", async () => {
    const created = await createNotesVault("a sufficiently long test passphrase");
    const encrypted = await encryptNotesText("Private note content", created.vault, "uid/note/note-1/content");
    const unlocked = await unlockNotesVaultWithPassphrase("a sufficiently long test passphrase", created.envelope);

    await expect(decryptNotesText(encrypted, unlocked, "uid/note/note-1/content"))
      .resolves.toBe("Private note content");
    await expect(unlockNotesVaultWithPassphrase("incorrect passphrase", created.envelope))
      .rejects.toThrow("passphrase is incorrect");
  });

  it("supports recovery-key unlock and authenticates the encryption context", async () => {
    const created = await createNotesVault("another sufficiently long passphrase");
    const encrypted = await encryptNotesText("Recovery test", created.vault, "uid/note/note-2/content");
    const recovered = await unlockNotesVaultWithRecoveryKey(created.recoveryKey, created.envelope);

    await expect(decryptNotesText(encrypted, recovered, "uid/note/note-2/content"))
      .resolves.toBe("Recovery test");
    await expect(decryptNotesText(encrypted, recovered, "uid/note/note-3/content"))
      .rejects.toThrow("could not be decrypted");
  });
});
