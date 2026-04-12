import { SavedPassword, STORAGE_KEY } from "./types.js";

export function loadFromStorage(): SavedPassword[] {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) return [];
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function saveToStorage(passwords: SavedPassword[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(passwords));
}

export function addPassword(password: string, label?: string, website?: string): SavedPassword {
    const passwords = loadFromStorage();
    const newPassword: SavedPassword = {
        id: generateId(),
        password,
        date: new Date().toISOString(),
        label,
        website
    };
    passwords.unshift(newPassword);
    saveToStorage(passwords);
    return newPassword;
}

export function deletePassword(id: string): boolean {
    const passwords = loadFromStorage();
    const filtered = passwords.filter(p => p.id !== id);
    if (filtered.length === passwords.length) return false;
    saveToStorage(filtered);
    return true;
}

export function clearAllPasswords(): void {
    localStorage.removeItem(STORAGE_KEY);
}

export function getPasswordById(id: string): SavedPassword | undefined {
    const passwords = loadFromStorage();
    return passwords.find(p => p.id === id);
}

function generateId(): string {
    return Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 8);
}