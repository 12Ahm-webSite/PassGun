import { PasswordOptions, SavedPassword, DEFAULT_OPTIONS, MASTER_PASSWORD_MIN_LENGTH } from "./types.js";
import { generatePassword } from "./generator.js";
import {
    hasMasterPassword,
    isUnlocked,
    createMasterPassword,
    unlockVault,
    lockVault,
    changeMasterPassword,
    loadFromStorage,
    addPassword,
    deletePassword,
    clearAllPasswords
} from "./storage.js";
import { showToast, copyToClipboard, renderSavedList, confirmDelete, getElement, bindSliderAndInput } from "./ui.js";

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
    clearAllSavedBtn: getElement<HTMLButtonElement>("clearAllSavedBtn"),
    lockOverlay: getElement<HTMLDivElement>("lockOverlay"),
    setupSection: getElement<HTMLDivElement>("setupSection"),
    setupPassword: getElement<HTMLInputElement>("setupPassword"),
    setupConfirm: getElement<HTMLInputElement>("setupConfirm"),
    setupError: getElement<HTMLDivElement>("setupError"),
    setupBtn: getElement<HTMLButtonElement>("setupBtn"),
    unlockSection: getElement<HTMLDivElement>("unlockSection"),
    unlockPassword: getElement<HTMLInputElement>("unlockPassword"),
    unlockError: getElement<HTMLDivElement>("unlockError"),
    unlockBtn: getElement<HTMLButtonElement>("unlockBtn"),
    lockBtn: getElement<HTMLButtonElement>("lockBtn"),
    changeMasterPasswordBtn: getElement<HTMLButtonElement>("changeMasterPasswordBtn")
};

function showLockScreen(mode: "setup" | "unlock"): void {
    if (!elements.lockOverlay) return;
    const isSetup = mode === "setup";
    if (elements.setupSection) elements.setupSection.style.display = isSetup ? "block" : "none";
    if (elements.unlockSection) elements.unlockSection.style.display = isSetup ? "none" : "block";
    if (elements.setupError) elements.setupError.textContent = "";
    if (elements.unlockError) elements.unlockError.textContent = "";
    elements.lockOverlay.classList.remove("hidden");
    const focus = isSetup ? elements.setupPassword : elements.unlockPassword;
    setTimeout(() => focus?.focus(), 60);
}

function hideLockScreen(): void {
    elements.lockOverlay?.classList.add("hidden");
    if (elements.setupPassword) elements.setupPassword.value = "";
    if (elements.setupConfirm) elements.setupConfirm.value = "";
    if (elements.unlockPassword) elements.unlockPassword.value = "";
}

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

async function handleSave(): Promise<void> {
    if (!isUnlocked()) {
        showToast("⚠️ افتح الخزنة أولاً لتتمكن من الحفظ", 1500);
        return;
    }
    const password = elements.generatedPasswordDisplay?.textContent;
    if (!password || password.trim() === "" || password.includes("❌")) {
        showToast("⚠️ لا توجد كلمة مرور صالحة للحفظ", 1500);
        return;
    }
    try {
        await addPassword(password);
        savedPasswords = loadFromStorage();
        renderSavedListUI();
        showToast("💾 تم حفظ كلمة المرور مشفرة بنجاح!", 1500);
    } catch {
        showToast("❌ فشل حفظ كلمة المرور", 1500);
    }
}

function handleCopyFromList(password: string): void {
    copyToClipboard(password).then(success => {
        showToast(success ? "📋 تم نسخ كلمة المرور!" : "❌ فشل النسخ", 1200);
    });
}

async function handleDeleteFromList(id: string): Promise<void> {
    try {
        await deletePassword(id);
        savedPasswords = loadFromStorage();
        renderSavedListUI();
        showToast("🗑️ تم حذف كلمة المرور", 1500);
    } catch {
        showToast("❌ فشل حذف كلمة المرور", 1500);
    }
}

async function handleClearAll(): Promise<void> {
    if (savedPasswords.length === 0) return;
    if (confirmDelete()) {
        try {
            await clearAllPasswords();
            savedPasswords = loadFromStorage();
            renderSavedListUI();
            showToast("✅ تم مسح جميع كلمات المرور", 1500);
        } catch {
            showToast("❌ فشل مسح كلمات المرور", 1500);
        }
    }
}

async function handleSetup(): Promise<void> {
    const password = elements.setupPassword?.value ?? "";
    const confirm = elements.setupConfirm?.value ?? "";
    if (!password) {
        if (elements.setupError) elements.setupError.textContent = "يرجى إدخال كلمة المرور الرئيسية";
        return;
    }
    if (password.length < MASTER_PASSWORD_MIN_LENGTH) {
        if (elements.setupError) elements.setupError.textContent = `يجب أن تكون كلمة المرور ${MASTER_PASSWORD_MIN_LENGTH} أحرف على الأقل`;
        return;
    }
    if (password !== confirm) {
        if (elements.setupError) elements.setupError.textContent = "كلمتا المرور غير متطابقتين";
        return;
    }
    if (elements.setupBtn) elements.setupBtn.disabled = true;
    try {
        await createMasterPassword(password);
        savedPasswords = loadFromStorage();
        renderSavedListUI();
        hideLockScreen();
        showToast("🔐 تم تفعيل التشفير، جميع كلمات المرور محمية الآن", 2000);
    } catch {
        if (elements.setupError) elements.setupError.textContent = "حدث خطأ أثناء إنشاء الخزنة، حاول مجدداً";
    } finally {
        if (elements.setupBtn) elements.setupBtn.disabled = false;
    }
}

async function handleUnlock(): Promise<void> {
    const password = elements.unlockPassword?.value ?? "";
    if (!password) {
        if (elements.unlockError) elements.unlockError.textContent = "يرجى إدخال كلمة المرور الرئيسية";
        return;
    }
    if (elements.unlockBtn) elements.unlockBtn.disabled = true;
    try {
        savedPasswords = await unlockVault(password);
        renderSavedListUI();
        hideLockScreen();
        showToast("🔓 تم فتح الخزنة بنجاح", 1500);
    } catch (err) {
        if (elements.unlockError) {
            elements.unlockError.textContent = err instanceof Error ? err.message : "حدث خطأ أثناء فتح الخزنة";
        }
    } finally {
        if (elements.unlockBtn) elements.unlockBtn.disabled = false;
        elements.unlockPassword?.select();
    }
}

function handleLock(): void {
    lockVault();
    savedPasswords = [];
    renderSavedListUI();
    showLockScreen("unlock");
    showToast("🔒 تم قفل الخزنة", 1500);
}

async function handleChangeMasterPassword(): Promise<void> {
    if (!isUnlocked()) return;
    const current = prompt("🔐 أدخل كلمة المرور الرئيسية الحالية:");
    if (!current) return;
    try {
        await unlockVault(current);
    } catch {
        showToast("❌ كلمة المرور الرئيسية الحالية غير صحيحة", 2000);
        return;
    }
    const newPassword = prompt(`أدخل كلمة المرور الرئيسية الجديدة (${MASTER_PASSWORD_MIN_LENGTH} أحرف على الأقل):`);
    if (!newPassword) return;
    if (newPassword.length < MASTER_PASSWORD_MIN_LENGTH) {
        showToast(`⚠️ كلمة المرور قصيرة جداً، يجب ${MASTER_PASSWORD_MIN_LENGTH} أحرف على الأقل`, 2000);
        return;
    }
    const confirmPassword = prompt("أكد كلمة المرور الرئيسية الجديدة:");
    if (confirmPassword !== newPassword) {
        showToast("⚠️ كلمتا المرور غير متطابقتين", 2000);
        return;
    }
    try {
        await changeMasterPassword(newPassword);
        showToast("✅ تم تغيير كلمة المرور الرئيسية بنجاح", 2000);
    } catch {
        showToast("❌ فشل تغيير كلمة المرور", 2000);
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

    elements.setupBtn?.addEventListener("click", handleSetup);
    elements.unlockBtn?.addEventListener("click", handleUnlock);
    elements.lockBtn?.addEventListener("click", handleLock);
    elements.changeMasterPasswordBtn?.addEventListener("click", handleChangeMasterPassword);
    elements.setupPassword?.addEventListener("keydown", (e) => { if (e.key === "Enter") handleSetup(); });
    elements.setupConfirm?.addEventListener("keydown", (e) => { if (e.key === "Enter") handleSetup(); });
    elements.unlockPassword?.addEventListener("keydown", (e) => { if (e.key === "Enter") handleUnlock(); });

    if (typeof crypto === "undefined" || !crypto.subtle) {
        showToast("⚠️ Web Crypto غير متاح في هذه البيئة — يجب فتح التطبيق عبر HTTPS أو localhost", 5000);
    }

    if (hasMasterPassword()) {
        showLockScreen("unlock");
    } else {
        showLockScreen("setup");
    }

    renderSavedListUI();
    handleGenerate();
}

document.addEventListener("DOMContentLoaded", init);
