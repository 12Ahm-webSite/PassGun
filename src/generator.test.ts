import { describe, it, expect, beforeEach, vi } from 'vitest';
import { generatePassword, validateOptions } from './generator';
import { PasswordOptions, CHAR_SETS } from './types';

describe('Generator Module', () => {
    describe('generatePassword', () => {
        it('should generate password with default options', () => {
            const result = generatePassword({
                length: 12,
                includeUppercase: true,
                includeLowercase: true,
                includeNumbers: true,
                includeSymbols: true
            });

            expect(result.password).toBeDefined();
            expect(result.password?.length).toBe(12);
            expect(result.error).toBeUndefined();
        });

        it('should generate password with only uppercase', () => {
            const result = generatePassword({
                length: 10,
                includeUppercase: true,
                includeLowercase: false,
                includeNumbers: false,
                includeSymbols: false
            });

            expect(result.password).toBeDefined();
            expect(result.password?.length).toBe(10);
            expect(result.password).toMatch(/^[A-Z]+$/);
        });

        it('should generate password with only lowercase', () => {
            const result = generatePassword({
                length: 10,
                includeUppercase: false,
                includeLowercase: true,
                includeNumbers: false,
                includeSymbols: false
            });

            expect(result.password).toBeDefined();
            expect(result.password?.length).toBe(10);
            expect(result.password).toMatch(/^[a-z]+$/);
        });

        it('should generate password with only numbers', () => {
            const result = generatePassword({
                length: 10,
                includeUppercase: false,
                includeLowercase: false,
                includeNumbers: true,
                includeSymbols: false
            });

            expect(result.password).toBeDefined();
            expect(result.password?.length).toBe(10);
            expect(result.password).toMatch(/^[0-9]+$/);
        });

        it('should generate password with only symbols', () => {
            const result = generatePassword({
                length: 10,
                includeUppercase: false,
                includeLowercase: false,
                includeNumbers: false,
                includeSymbols: true
            });

            expect(result.password).toBeDefined();
            expect(result.password?.length).toBe(10);
            const symbols = CHAR_SETS.symbols;
            const escaped = symbols.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            const regex = new RegExp(`^[${escaped}]+$`);
            expect(result.password).toMatch(regex);
        });

        it('should return error when no options selected', () => {
            const result = generatePassword({
                length: 12,
                includeUppercase: false,
                includeLowercase: false,
                includeNumbers: false,
                includeSymbols: false
            });

            expect(result.password).toBeNull();
            expect(result.error).toBeDefined();
        });

        it('should enforce minimum length', () => {
            const result = generatePassword({
                length: 2,
                includeUppercase: true,
                includeLowercase: true,
                includeNumbers: true,
                includeSymbols: true
            });

            expect(result.password).toBeDefined();
            expect(result.password?.length).toBeGreaterThanOrEqual(4);
        });

        it('should enforce maximum length', () => {
            const result = generatePassword({
                length: 100,
                includeUppercase: true,
                includeLowercase: true,
                includeNumbers: true,
                includeSymbols: true
            });

            expect(result.password).toBeDefined();
            expect(result.password?.length).toBeLessThanOrEqual(48);
        });

        it('should contain all selected types when all are selected', () => {
            const options: PasswordOptions = {
                length: 20,
                includeUppercase: true,
                includeLowercase: true,
                includeNumbers: true,
                includeSymbols: true
            };

            const result = generatePassword(options);
            expect(result.password).toBeDefined();

            const password = result.password!;
            expect(/[A-Z]/.test(password)).toBe(true);
            expect(/[a-z]/.test(password)).toBe(true);
            expect(/[0-9]/.test(password)).toBe(true);
            const symbolRegex = new RegExp(`[${CHAR_SETS.symbols.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}]`);
            expect(symbolRegex.test(password)).toBe(true);
        });
    });

    describe('validateOptions', () => {
        it('should return null for valid options', () => {
            const result = validateOptions({
                length: 12,
                includeUppercase: true,
                includeLowercase: true,
                includeNumbers: false,
                includeSymbols: false
            });
            expect(result).toBeNull();
        });

        it('should return error for length below minimum', () => {
            const result = validateOptions({
                length: 2,
                includeUppercase: true,
                includeLowercase: true,
                includeNumbers: true,
                includeSymbols: true
            });
            expect(result).toBeDefined();
        });

        it('should return error for length above maximum', () => {
            const result = validateOptions({
                length: 50,
                includeUppercase: true,
                includeLowercase: true,
                includeNumbers: true,
                includeSymbols: true
            });
            expect(result).toBeDefined();
        });

        it('should return error when no character type selected', () => {
            const result = validateOptions({
                length: 12,
                includeUppercase: false,
                includeLowercase: false,
                includeNumbers: false,
                includeSymbols: false
            });
            expect(result).toBeDefined();
        });
    });
});