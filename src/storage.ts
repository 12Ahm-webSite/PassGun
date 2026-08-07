import { SavedPassword, EncryptedVault, STORAGE_KEY, VAULT_KEY } from "./types.js";
import { randomBytes, bytesToBase64, base64ToBytes, deriveVaultKey, encryptPayload, decryptPayload, PBKDF2_ITERATIONS } from "./crypto.js";

const MIN_VAULT_ITERATIONS = 100_000;

let currentKey: CryptoKey | null = null;
let currentVault: EncryptedVault | null = null;
let cachedPasswords: SavedPassword[] = [];

export function hasMasterPassword(): boolean {
    return localStorage.getItem(VAULT_KEY) !== null;
}

export function isUnlocked(): boolean {
    return currentKey !== null;
}

function readLegacyPlaintext(): SavedPassword[] {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) return [];
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? (parsed as SavedPassword[]) : [];
    } catch {
        return [];
    }
}

function isValidBase64(value: string): boolean {
    try {
        base64ToBytes(value);
        return true;
    } catch {
        return false;
    }
}

function parseVault(raw: string): EncryptedVault {
    const parsed = JSON.parse(raw) as Partial<EncryptedVault>;
    const valid =
        parsed &&
        parsed.version === 1 &&
        typeof parsed.iterations === "number" &&
        parsed.iterations >= MIN_VAULT_ITERATIONS &&
        typeof parsed.salt === "string" && isValidBase64(parsed.salt) &&
        typeof parsed.iv === "string" && isValidBase64(parsed.iv) &&
        typeof parsed.data === "string" && isValidBase64(parsed.data);
    if (!valid) {
        throw new Error("بيانات الخزنة تالفة");
    }
    return parsed as EncryptedVault;
}

export async function createMasterPassword(masterPassword: string): Promise<void> {
    if (hasMasterPassword()) throw new Error("الخزنة موجودة بالفعل");
    const initialPasswords = readLegacyPlaintext();
    const salt = randomBytes(16);
    const key = await deriveVaultKey(masterPassword, salt);
    const { iv, data } = await encryptPayload(JSON.stringify(initialPasswords), key);
    const vault: EncryptedVault = { version: 1, iterations: PBKDF2_ITERATIONS, salt: bytesToBase64(salt), iv, data };
    localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
    localStorage.removeItem(STORAGE_KEY);
    currentKey = key;
    currentVault = vault;
    cachedPasswords = initialPasswords;
}

export async function unlockVault(masterPassword: string): Promise<SavedPassword[]> {
    const raw = localStorage.getItem(VAULT_KEY);
    if (!raw) throw new Error("لا توجد خزنة، أنشئ كلمة مرور رئيسية أولاً");
    const vault = parseVault(raw);
    const key = await deriveVaultKey(masterPassword, base64ToBytes(vault.salt), vault.iterations);
    let plaintext: string;
    try {
        plaintext = await decryptPayload(vault, key);
    } catch {
        throw new Error("كلمة المرور الرئيسية غير صحيحة");
    }
    let parsed: unknown;
    try {
        parsed = JSON.parse(plaintext);
    } catch {
        throw new Error("بيانات الخزنة تالفة");
    }
    currentKey = key;
    currentVault = vault;
    cachedPasswords = Array.isArray(parsed) ? (parsed as SavedPassword[]) : [];
    return cachedPasswords;
}

export function lockVault(): void {
    currentKey = null;
    currentVault = null;
    cachedPasswords = [];
}

export async function changeMasterPassword(newPassword: string): Promise<void> {
    if (!currentKey || !currentVault) throw new Error("الخزنة مقفلة");
    const passwords = loadFromStorage();
    const salt = randomBytes(16);
    const key = await deriveVaultKey(newPassword, salt);
    const { iv, data } = await encryptPayload(JSON.stringify(passwords), key);
    const vault: EncryptedVault = { version: 1, iterations: PBKDF2_ITERATIONS, salt: bytesToBase64(salt), iv, data };
    localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
    currentKey = key;
    currentVault = vault;
}

export function loadFromStorage(): SavedPassword[] {
    return currentKey ? cachedPasswords : [];
}

async function persist(passwords: SavedPassword[]): Promise<void> {
    if (!currentKey || !currentVault) throw new Error("الخزنة مقفلة");
    const { iv, data } = await encryptPayload(JSON.stringify(passwords), currentKey);
    const vault: EncryptedVault = { ...currentVault, iv, data };
    localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
    currentVault = vault;
    cachedPasswords = passwords;
}

export async function saveToStorage(passwords: SavedPassword[]): Promise<void> {
    await persist(passwords);
}

export async function addPassword(password: string, label?: string, website?: string): Promise<SavedPassword> {
    const passwords = [...loadFromStorage()];
    const newPassword: SavedPassword = {
        id: generateId(),
        password,
        date: new Date().toISOString(),
        label,
        website
    };
    passwords.unshift(newPassword);
    await persist(passwords);
    return newPassword;
}

export async function deletePassword(id: string): Promise<boolean> {
    const passwords = loadFromStorage();
    const filtered = passwords.filter(p => p.id !== id);
    if (filtered.length === passwords.length) return false;
    await persist(filtered);
    return true;
}

export async function clearAllPasswords(): Promise<void> {
    await persist([]);
}

export function getPasswordById(id: string): SavedPassword | undefined {
    return loadFromStorage().find(p => p.id === id);
}

function generateId(): string {
    return Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 8);
}
