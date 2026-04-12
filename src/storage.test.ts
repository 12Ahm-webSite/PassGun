import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadFromStorage, saveToStorage, addPassword, deletePassword, clearAllPasswords, getPasswordById } from './storage';
import { STORAGE_KEY } from './types';

const mockPasswords = [
    { id: '1', password: 'test123', date: '2024-01-01', label: 'Test' },
    { id: '2', password: 'test456', date: '2024-01-02' }
];

describe('Storage Module', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.restoreAllMocks();
    });

    describe('loadFromStorage', () => {
        it('should return empty array when no data in storage', () => {
            const result = loadFromStorage();
            expect(result).toEqual([]);
        });

        it('should return parsed data when valid JSON exists', () => {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(mockPasswords));
            const result = loadFromStorage();
            expect(result).toEqual(mockPasswords);
        });

        it('should return empty array when data is invalid JSON', () => {
            localStorage.setItem(STORAGE_KEY, 'invalid-json');
            const result = loadFromStorage();
            expect(result).toEqual([]);
        });

        it('should return empty array when data is not an array', () => {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ key: 'value' }));
            const result = loadFromStorage();
            expect(result).toEqual([]);
        });
    });

    describe('saveToStorage', () => {
        it('should save passwords to localStorage', () => {
            saveToStorage(mockPasswords);
            const stored = localStorage.getItem(STORAGE_KEY);
            expect(stored).toBe(JSON.stringify(mockPasswords));
        });

        it('should overwrite existing data', () => {
            saveToStorage(mockPasswords);
            saveToStorage([{ id: '3', password: 'new', date: '2024-01-03' }]);
            const result = loadFromStorage();
            expect(result.length).toBe(1);
            expect(result[0].id).toBe('3');
        });
    });

    describe('addPassword', () => {
        it('should add new password to storage', () => {
            const result = addPassword('newPassword123', 'My Label', 'https://example.com');
            
            expect(result.password).toBe('newPassword123');
            expect(result.label).toBe('My Label');
            expect(result.website).toBe('https://example.com');
            expect(result.id).toBeDefined();
            expect(result.date).toBeDefined();

            const stored = loadFromStorage();
            expect(stored.length).toBe(1);
            expect(stored[0].password).toBe('newPassword123');
        });

        it('should add to beginning of list', () => {
            saveToStorage(mockPasswords);
            addPassword('newPass');
            
            const stored = loadFromStorage();
            expect(stored[0].password).toBe('newPass');
            expect(stored.length).toBe(3);
        });
    });

    describe('deletePassword', () => {
        it('should delete password by id', () => {
            saveToStorage(mockPasswords);
            const result = deletePassword('1');
            
            expect(result).toBe(true);
            const stored = loadFromStorage();
            expect(stored.length).toBe(1);
            expect(stored[0].id).toBe('2');
        });

        it('should return false when id not found', () => {
            saveToStorage(mockPasswords);
            const result = deletePassword('nonexistent');
            
            expect(result).toBe(false);
            expect(loadFromStorage().length).toBe(2);
        });
    });

    describe('clearAllPasswords', () => {
        it('should remove all passwords from storage', () => {
            saveToStorage(mockPasswords);
            clearAllPasswords();
            
            const stored = localStorage.getItem(STORAGE_KEY);
            expect(stored).toBeNull();
        });
    });

    describe('getPasswordById', () => {
        it('should return password when found', () => {
            saveToStorage(mockPasswords);
            const result = getPasswordById('1');
            
            expect(result).toBeDefined();
            expect(result?.password).toBe('test123');
        });

        it('should return undefined when not found', () => {
            saveToStorage(mockPasswords);
            const result = getPasswordById('999');
            
            expect(result).toBeUndefined();
        });
    });
});