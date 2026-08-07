// Web Crypto polyfill for jsdom test environment (jsdom lacks crypto.subtle)
import { webcrypto } from "node:crypto";
if (!globalThis.crypto || typeof (globalThis.crypto as Crypto).subtle === "undefined") {
    Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
}

import { describe, it, expect, beforeEach } from 'vitest';
import {
    hasMasterPassword,
    isUnlocked,
    createMasterPassword,
    unlockVault,
    lockVault,
    changeMasterPassword,
    loadFromStorage,
    saveToStorage,
    addPassword,
    deletePassword,
    clearAllPasswords,
    getPasswordById
} from './storage';
import { STORAGE_KEY, VAULT_KEY } from './types';

const MASTER = 'MasterPass123!';

describe('Encrypted Storage Module', () => {
    beforeEach(() => {
        localStorage.clear();
        lockVault();
    });

    describe('vault lifecycle', () => {
        it('hasMasterPassword returns false when no vault exists', () => {
            expect(hasMasterPassword()).toBe(false);
            expect(isUnlocked()).toBe(false);
        });

        it('createMasterPassword stores an encrypted vault and unlocks', async () => {
            await createMasterPassword(MASTER);

            expect(hasMasterPassword()).toBe(true);
            expect(isUnlocked()).toBe(true);
            expect(loadFromStorage()).toEqual([]);

            const raw = localStorage.getItem(VAULT_KEY);
            expect(raw).not.toBeNull();
            const vault = JSON.parse(raw!);
            expect(vault.version).toBe(1);
            expect(vault.iterations).toBeGreaterThanOrEqual(100000);
            expect(vault.salt).toBeDefined();
            expect(vault.iv).toBeDefined();
            expect(vault.data).toBeDefined();
            expect(raw).not.toContain('password');
        });

        it('unlockVault throws on wrong master password', async () => {
            await createMasterPassword(MASTER);
            lockVault();

            await expect(unlockVault('wrong-password')).rejects.toThrow();
            expect(isUnlocked()).toBe(false);
        });

        it('unlockVault rejects a tampered vault (bad version) instead of wrong-password', async () => {
            localStorage.setItem(
                VAULT_KEY,
                JSON.stringify({ version: 99, iterations: 310000, salt: 'AAAA', iv: 'AAAA', data: 'AAAA' })
            );
            return expect(unlockVault(MASTER)).rejects.toThrow('بيانات الخزنة تالفة');
        });

        it('unlockVault returns saved passwords with correct password', async () => {
            await createMasterPassword(MASTER);
            const added = await addPassword('secret123', 'Label', 'https://site.com');
            lockVault();

            const result = await unlockVault(MASTER);
            expect(result.length).toBe(1);
            expect(result[0].id).toBe(added.id);
            expect(result[0].password).toBe('secret123');
            expect(isUnlocked()).toBe(true);
        });

        it('lockVault clears in-memory state', async () => {
            await createMasterPassword(MASTER);
            lockVault();

            expect(isUnlocked()).toBe(false);
            expect(loadFromStorage()).toEqual([]);
        });

        it('changeMasterPassword re-encrypts so the old password no longer works', async () => {
            await createMasterPassword(MASTER);
            await addPassword('data123');
            await changeMasterPassword('NewMasterPass456!');
            lockVault();

            await expect(unlockVault(MASTER)).rejects.toThrow();
            const result = await unlockVault('NewMasterPass456!');
            expect(result[0].password).toBe('data123');
        });
    });

    describe('legacy plaintext migration', () => {
        it('encrypts existing plaintext passwords into the new vault and removes legacy key', async () => {
            const legacy = [{ id: '1', password: 'legacy-pass', date: '2024-01-01' }];
            localStorage.setItem(STORAGE_KEY, JSON.stringify(legacy));

            await createMasterPassword(MASTER);

            expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
            expect(loadFromStorage()).toEqual(legacy);
            expect(localStorage.getItem(VAULT_KEY)).not.toContain('legacy-pass');
        });
    });

    describe('storage operations while unlocked', () => {
        it('addPassword adds to the beginning and persists encrypted', async () => {
            await createMasterPassword(MASTER);
            await addPassword('first-pass');
            await addPassword('second-pass', 'Label', 'https://x.com');

            const stored = loadFromStorage();
            expect(stored.length).toBe(2);
            expect(stored[0].password).toBe('second-pass');
            expect(stored[0].label).toBe('Label');
            expect(stored[0].website).toBe('https://x.com');

            const raw = localStorage.getItem(VAULT_KEY)!;
            expect(raw).not.toContain('second-pass');
        });

        it('deletePassword removes by id and returns false for missing id', async () => {
            await createMasterPassword(MASTER);
            const added = await addPassword('keep-me');
            await addPassword('delete-me');

            expect(await deletePassword(added.id)).toBe(true);
            const stored = loadFromStorage();
            expect(stored.length).toBe(1);
            expect(stored[0].password).toBe('delete-me');

            expect(await deletePassword('missing-id')).toBe(false);
        });

        it('clearAllPasswords empties the vault', async () => {
            await createMasterPassword(MASTER);
            await addPassword('x');

            await clearAllPasswords();

            expect(loadFromStorage()).toEqual([]);
            lockVault();
            expect(await unlockVault(MASTER)).toEqual([]);
        });

        it('getPasswordById finds a password when unlocked', async () => {
            await createMasterPassword(MASTER);
            const added = await addPassword('find-me');

            expect(getPasswordById(added.id)?.password).toBe('find-me');
            expect(getPasswordById('missing')).toBeUndefined();
        });

        it('saveToStorage overwrites existing data', async () => {
            await createMasterPassword(MASTER);
            await saveToStorage([{ id: '3', password: 'new-pass', date: '2024-01-03' }]);

            const stored = loadFromStorage();
            expect(stored.length).toBe(1);
            expect(stored[0].id).toBe('3');
        });
    });
});
