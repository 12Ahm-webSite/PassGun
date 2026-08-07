export interface PasswordOptions {
    length: number;
    includeUppercase: boolean;
    includeLowercase: boolean;
    includeNumbers: boolean;
    includeSymbols: boolean;
}

export interface SavedPassword {
    id: string;
    password: string;
    date: string;
    label?: string;
    website?: string;
}

export interface GeneratorResult {
    password: string | null;
    error?: string;
}

export interface ToastOptions {
    message: string;
    duration?: number;
}

export type CharType = 'uppercase' | 'lowercase' | 'numbers' | 'symbols';

export const CHAR_SETS: Record<CharType, string> = {
    uppercase: "ABCDEFGHJKLMNPQRSTUVWXYZ",
    lowercase: "abcdefghijkmnopqrstuvwxyz",
    numbers: "0123456789",
    symbols: "!@#$%^&*()_+~`|}{[]:;?><,./-="
} as const;

export const DEFAULT_OPTIONS: PasswordOptions = {
    length: 12,
    includeUppercase: true,
    includeLowercase: true,
    includeNumbers: true,
    includeSymbols: true
} as const;

export interface EncryptedVault {
    version: number;
    iterations: number;
    salt: string;
    iv: string;
    data: string;
}

export const STORAGE_KEY = "passgun_saved_passwords";

export const VAULT_KEY = "passgun_vault";

export const MASTER_PASSWORD_MIN_LENGTH = 8;

export const MIN_PASSWORD_LENGTH = 4;
export const MAX_PASSWORD_LENGTH = 48;