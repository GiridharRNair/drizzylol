export type View = "grid" | "list";

export const VIEW_COOKIE = "view";

export function parseView(value: string | undefined): View {
    return value === "list" ? "list" : "grid";
}

export function saveView(view: View) {
    document.cookie = `${VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
}
