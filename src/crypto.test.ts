// Web Crypto polyfill for jsdom test environment (jsdom lacks crypto.subtle)
import { webcrypto } from "node:crypto";
if (!globalThis.crypto || typeof (globalThis.crypto as Crypto).subtle === "undefined") {
    Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
}

import { describe, it, expect } from 'vitest';
import {
    randomBytes,
    bytesToBase64,
    base64ToBytes,
    deriveVaultKey,
    encryptPayload,
    decryptPayload
} from './crypto';

describe('Crypto Module', () => {
    it('base64 roundtrip preserves bytes', () => {
        const bytes = new TextEncoder().encode('hello 🔐 secret');
        const decoded = base64ToBytes(bytesToBase64(bytes));
        expect(Array.from(decoded)).toEqual(Array.from(bytes));
        expect(decoded).toHaveLength(bytes.length);
    });

    it('randomBytes returns the requested length', () => {
        expect(randomBytes(16).length).toBe(16);
        expect(randomBytes(0).length).toBe(0);
    });

    it('encrypt/decrypt roundtrip with a derived key', async () => {
        const salt = randomBytes(16);
        const key = await deriveVaultKey('master-password', salt);
        const { iv, data } = await encryptPayload('my secret password', key);

        const plaintext = await decryptPayload({ iv, data }, key);
        expect(plaintext).toBe('my secret password');
    });

    it('decrypt with a wrong key fails (AES-GCM authentication)', async () => {
        const salt = randomBytes(16);
        const key = await deriveVaultKey('right-password', salt);
        const wrongKey = await deriveVaultKey('wrong-password', salt);
        const { iv, data } = await encryptPayload('top secret', key);

        await expect(decryptPayload({ iv, data }, wrongKey)).rejects.toThrow();
    });

    it('same password with different salts produces different keys', async () => {
        const keyA = await deriveVaultKey('password', randomBytes(16));
        const keyB = await deriveVaultKey('password', randomBytes(16));
        const { iv, data } = await encryptPayload('secret', keyA);

        await expect(decryptPayload({ iv, data }, keyB)).rejects.toThrow();
    });

    it('two encryptions of the same plaintext differ (random IV)', async () => {
        const key = await deriveVaultKey('password', randomBytes(16));
        const a = await encryptPayload('same text', key);
        const b = await encryptPayload('same text', key);

        expect(a.iv).not.toBe(b.iv);
        expect(a.data).not.toBe(b.data);
        expect(await decryptPayload(a, key)).toBe('same text');
        expect(await decryptPayload(b, key)).toBe('same text');
    });
});
