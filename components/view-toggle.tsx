"use client";

import { LayoutGridIcon, ListIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useView } from "@/components/view-provider";

// One button offering the view that isn't showing.
export function ViewToggle() {
    const { view, setView } = useView();
    const next = view === "grid" ? "list" : "grid";
    const Icon = next === "grid" ? LayoutGridIcon : ListIcon;

    return (
        <Button
            variant="ghost"
            size="icon"
            aria-label={`Show as ${next}`}
            onClick={() => setView(next)}
            className="size-10 shrink-0 text-muted-foreground"
        >
            <Icon />
        </Button>
    );
}
