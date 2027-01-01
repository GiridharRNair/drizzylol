import { vi } from "vitest";

// Stands in for the browser's localStorage, which every tab of the site shares.
export function stubStorage(text?: string) {
    const items = new Map<string, string>();
    if (text !== undefined) items.set("playlists", text);
    const storage = {
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => void items.set(key, value),
    };
    vi.stubGlobal("localStorage", storage);
    return {
        text: () => items.get("playlists"),
        fill() {
            storage.setItem = () => {
                throw new DOMException("Full", "QuotaExceededError");
            };
        },
        empty() {
            storage.setItem = (key, value) => void items.set(key, value);
        },
    };
}

// Browsers can throw as soon as localStorage is mentioned.
export function blockStorage() {
    vi.stubGlobal("localStorage", {
        getItem() {
            throw new DOMException("Blocked", "SecurityError");
        },
        setItem() {
            throw new DOMException("Blocked", "SecurityError");
        },
    });
}
