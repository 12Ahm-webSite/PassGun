import { PasswordOptions, GeneratorResult, CharType, CHAR_SETS, MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH } from "./types.js";

function getCharSet(options: PasswordOptions): string {
    let charSet = "";
    if (options.includeUppercase) charSet += CHAR_SETS.uppercase;
    if (options.includeLowercase) charSet += CHAR_SETS.lowercase;
    if (options.includeNumbers) charSet += CHAR_SETS.numbers;
    if (options.includeSymbols) charSet += CHAR_SETS.symbols;
    return charSet;
}

function hasAtLeastOneOfType(password: string, type: CharType): boolean {
    const charSet = CHAR_SETS[type];
    const escaped = charSet.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
    return new RegExp(`[${escaped}]`).test(password);
}

function injectChar(password: string, charSet: string): string {
    if (charSet.length === 0) return password;
    const randomChar = charSet[Math.floor(Math.random() * charSet.length)];
    const pos = Math.floor(Math.random() * password.length);
    return password.slice(0, pos) + randomChar + password.slice(pos + 1);
}

export function generatePassword(options: PasswordOptions): GeneratorResult {
    let length = options.length;
    
    if (isNaN(length)) length = 12;
    length = Math.min(MAX_PASSWORD_LENGTH, Math.max(MIN_PASSWORD_LENGTH, length));

    const hasUpper = options.includeUppercase;
    const hasLower = options.includeLowercase;
    const hasNumber = options.includeNumbers;
    const hasSymbol = options.includeSymbols;

    if (!hasUpper && !hasLower && !hasNumber && !hasSymbol) {
        return {
            password: null,
            error: "اختر نوعاً واحداً على الأقل"
        };
    }

    const charSet = getCharSet(options);
    if (charSet.length === 0) {
        return {
            password: null,
            error: "مجموعة الأحرف فارغة"
        };
    }

    const array = new Uint32Array(length);
    crypto.getRandomValues(array);
    
    let password = "";
    for (let i = 0; i < length; i++) {
        const randomIndex = array[i] % charSet.length;
        password += charSet[randomIndex];
    }

    const allTypesSelected = hasUpper && hasLower && hasNumber && hasSymbol && length >= 4;
    if (allTypesSelected) {
        if (hasUpper && !hasAtLeastOneOfType(password, 'uppercase')) {
            password = injectChar(password, CHAR_SETS.uppercase);
        }
        if (hasLower && !hasAtLeastOneOfType(password, 'lowercase')) {
            password = injectChar(password, CHAR_SETS.lowercase);
        }
        if (hasNumber && !hasAtLeastOneOfType(password, 'numbers')) {
            password = injectChar(password, CHAR_SETS.numbers);
        }
        if (hasSymbol && !hasAtLeastOneOfType(password, 'symbols')) {
            password = injectChar(password, CHAR_SETS.symbols);
        }
    }

    return { password };
}

export function validateOptions(options: PasswordOptions): string | null {
    if (options.length < MIN_PASSWORD_LENGTH || options.length > MAX_PASSWORD_LENGTH) {
        return `الطول يجب أن يكون بين ${MIN_PASSWORD_LENGTH} و ${MAX_PASSWORD_LENGTH}`;
    }
    if (!options.includeUppercase && !options.includeLowercase && 
        !options.includeNumbers && !options.includeSymbols) {
        return "اختر نوعاً واحداً على الأقل";
    }
    return null;
}