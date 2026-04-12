import { PasswordOptions, SavedPassword, DEFAULT_OPTIONS, MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH } from "./types.js";
import { generatePassword } from "./generator.js";
import { loadFromStorage, addPassword, deletePassword, clearAllPasswords } from "./storage.js";
import { showToast, copyToClipboard, renderSavedList, confirmDelete, getElement, bindSliderAndInput, escapeHtml } from "./ui.js";

let currentOptions: PasswordOptions = { ...DEFAULT_OPTIONS };
let savedPasswords: SavedPassword[] = [];

const elements = {
    lengthSlider: getElement<HTMLInputElement>("passwordLengthSlider"),
    lengthInput: getElement<HTMLInputElement>("passwordLengthInput"),
    lengthValueDisplay: document.getElementById("lengthValueDisplay"),
    includeUppercase: getElement<HTMLInputElement>("includeUppercase"),
    includeLowercase: getElement<HTMLInputElement>("includeLowercase"),
    includeNumbers: getElement<HTMLInputElement>("includeNumbers"),
    includeSymbols: getElement<HTMLInputElement>("includeSymbols"),
    generateBtn: getElement<HTMLButtonElement>("generateBtn"),
    copyPasswordBtn: getElement<HTMLButtonElement>("copyPasswordBtn"),
    savePasswordBtn: getElement<HTMLButtonElement>("savePasswordBtn"),
    generatedPasswordDisplay: document.getElementById("generatedPasswordDisplay"),
    generationWarning: document.getElementById("generationWarning"),
    savedPasswordsList: getElement<HTMLDivElement>("savedPasswordsList"),
    clearAllSavedBtn: getElement<HTMLButtonElement>("clearAllSavedBtn")
};

function updatePasswordDisplay(password: string | null, error?: string): void {
    if (!elements.generatedPasswordDisplay) return;
    if (error) {
        elements.generatedPasswordDisplay.textContent = "❌ " + error;
        if (elements.generationWarning) elements.generationWarning.style.display = "block";
    } else {
        elements.generatedPasswordDisplay.textContent = password || "";
        if (elements.generationWarning) elements.generationWarning.style.display = "none";
    }
}

function handleGenerate(): void {
    const result = generatePassword(currentOptions);
    if (result.password) {
        updatePasswordDisplay(result.password);
    } else {
        updatePasswordDisplay(null, result.error);
    }
}

function handleCopyCurrent(): void {
    const password = elements.generatedPasswordDisplay?.textContent;
    if (!password || password.includes("❌")) {
        showToast("⚠️ كلمة المرور غير صالحة للنسخ", 1200);
        return;
    }
    copyToClipboard(password).then(success => {
        if (success) {
            showToast("🔐 تم نسخ كلمة المرور إلى الحافظة", 1200);
        } else {
            showToast("❌ فشل النسخ", 1500);
        }
    });
}

function handleSave(): void {
    const password = elements.generatedPasswordDisplay?.textContent;
    if (!password || password.trim() === "" || password.includes("❌")) {
        showToast("⚠️ لا توجد كلمة مرور صالحة للحفظ", 1500);
        return;
    }
    addPassword(password);
    savedPasswords = loadFromStorage();
    renderSavedListUI();
    showToast("💾 تم حفظ كلمة المرور بنجاح!", 1500);
}

function handleCopyFromList(password: string): void {
    copyToClipboard(password).then(success => {
        showToast(success ? "📋 تم نسخ كلمة المرور!" : "❌ فشل النسخ", 1200);
    });
}

function handleDeleteFromList(id: string): void {
    deletePassword(id);
    savedPasswords = loadFromStorage();
    renderSavedListUI();
    showToast("🗑️ تم حذف كلمة المرور", 1500);
}

function handleClearAll(): void {
    if (savedPasswords.length === 0) return;
    if (confirmDelete()) {
        clearAllPasswords();
        savedPasswords = [];
        renderSavedListUI();
        showToast("✅ تم مسح جميع كلمات المرور", 1500);
    }
}

function renderSavedListUI(): void {
    if (!elements.savedPasswordsList) return;
    renderSavedList(savedPasswords, elements.savedPasswordsList, {
        onCopy: handleCopyFromList,
        onDelete: handleDeleteFromList
    });
}

function handleLengthChange(value: number): void {
    currentOptions.length = value;
    handleGenerate();
}

function handleOptionChange(): void {
    currentOptions = {
        length: currentOptions.length,
        includeUppercase: elements.includeUppercase?.checked ?? true,
        includeLowercase: elements.includeLowercase?.checked ?? true,
        includeNumbers: elements.includeNumbers?.checked ?? true,
        includeSymbols: elements.includeSymbols?.checked ?? true
    };
    handleGenerate();
}

function init(): void {
    savedPasswords = loadFromStorage();
    
    if (elements.lengthSlider && elements.lengthInput && elements.lengthValueDisplay) {
        bindSliderAndInput(elements.lengthSlider, elements.lengthInput, elements.lengthValueDisplay, handleLengthChange);
    }

    elements.includeUppercase?.addEventListener("change", handleOptionChange);
    elements.includeLowercase?.addEventListener("change", handleOptionChange);
    elements.includeNumbers?.addEventListener("change", handleOptionChange);
    elements.includeSymbols?.addEventListener("change", handleOptionChange);

    elements.generateBtn?.addEventListener("click", handleGenerate);
    elements.copyPasswordBtn?.addEventListener("click", handleCopyCurrent);
    elements.savePasswordBtn?.addEventListener("click", handleSave);
    elements.clearAllSavedBtn?.addEventListener("click", handleClearAll);

    renderSavedListUI();
    handleGenerate();
}

document.addEventListener("DOMContentLoaded", init);