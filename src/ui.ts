import { SavedPassword } from "./types.js";

let toastTimeout: ReturnType<typeof setTimeout> | null = null;

export function escapeHtml(str: string): string {
    if (!str) return "";
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

export function showToast(message: string, duration: number = 1800): void {
    const existing = document.querySelector('.toast-msg');
    if (existing) existing.remove();
    
    if (toastTimeout) clearTimeout(toastTimeout);
    
    const toast = document.createElement('div');
    toast.className = 'toast-msg';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    toastTimeout = setTimeout(() => {
        toast.remove();
    }, duration);
}

export async function copyToClipboard(text: string): Promise<boolean> {
    if (!text) return false;
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
}

export function formatDate(dateString: string): string {
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return "تاريخ غير معروف";
        return date.toLocaleString('ar-EG', { hour12: true });
    } catch {
        return "تاريخ غير معروف";
    }
}

export function renderSavedList(
    passwords: SavedPassword[],
    container: HTMLElement,
    callbacks: {
        onCopy: (password: string) => void;
        onDelete: (id: string) => void;
    }
): void {
    if (passwords.length === 0) {
        container.innerHTML = `<div class="empty-message">📭 لا توجد كلمات مرور محفوظة، قم بحفظ كلمة مرور جديدة.</div>`;
        return;
    }
    
    const reversed = [...passwords].reverse();
    container.innerHTML = reversed.map(item => `
        <div class="saved-item" data-id="${escapeHtml(item.id)}">
            <div class="saved-pass">${escapeHtml(item.password)}</div>
            <div class="saved-meta">
                <i class="far fa-calendar-alt"></i> ${formatDate(item.date)}
            </div>
            <div class="saved-actions">
                <button class="icon-btn copy-btn" data-password="${escapeHtml(item.password)}" title="نسخ">
                    <i class="fas fa-copy"></i>
                </button>
                <button class="icon-btn delete-btn" data-id="${escapeHtml(item.id)}" title="حذف">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');

    container.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const password = (btn as HTMLElement).dataset.password;
            if (password) callbacks.onCopy(password);
        });
    });

    container.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = (btn as HTMLElement).dataset.id;
            if (id) callbacks.onDelete(id);
        });
    });
}

export function confirmDelete(): boolean {
    return confirm("⚠️ هل أنت متأكد من حذف جميع كلمات المرور المحفوظة؟");
}

export function getElement<T extends HTMLElement>(id: string): T | null {
    return document.getElementById(id) as T | null;
}

export function bindSliderAndInput(
    slider: HTMLInputElement,
    input: HTMLInputElement,
    display: HTMLElement,
    onChange: (value: number) => void
): void {
    slider.addEventListener('input', () => {
        const val = parseInt(slider.value);
        input.value = val.toString();
        if (display) display.textContent = val.toString();
        onChange(val);
    });

    input.addEventListener('change', () => {
        let val = parseInt(input.value);
        if (isNaN(val)) val = 12;
        val = Math.min(48, Math.max(4, val));
        slider.value = val.toString();
        if (display) display.textContent = val.toString();
        onChange(val);
    });
}