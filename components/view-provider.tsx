"use client";

import { createContext, use, useState } from "react";
import type { View } from "@/models/view";

type ViewState = {
    view: View;
    setView: (view: View) => void;
};

const ViewContext = createContext<ViewState | null>(null);

export function ViewProvider({ children }: { children: React.ReactNode }) {
    const [view, setView] = useState<View>("grid");
    return <ViewContext value={{ view, setView }}>{children}</ViewContext>;
}

export function useView(): ViewState {
    const state = use(ViewContext);
    if (!state) throw new Error("useView must be used inside ViewProvider");
    return state;
}
