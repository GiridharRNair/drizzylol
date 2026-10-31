"use client";

import { useState } from "react";
import { LayoutGridIcon, ListIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { saveView, type View } from "@/lib/view";

export function useView(initialView: View) {
    const [view, setView] = useState(initialView);
    function changeView(next: View) {
        setView(next);
        saveView(next);
    }
    return [view, changeView] as const;
}

const OPTIONS = [
    { value: "grid", label: "Grid", Icon: LayoutGridIcon },
    { value: "list", label: "List", Icon: ListIcon },
] as const;

export function ViewToggle({
    view,
    onChange,
}: {
    view: View;
    onChange: (view: View) => void;
}) {
    return (
        <div role="group" aria-label="View" className="flex shrink-0 gap-1">
            {OPTIONS.map(({ value, label, Icon }) => (
                <Button
                    key={value}
                    variant="ghost"
                    size="icon"
                    aria-label={label}
                    aria-pressed={view === value}
                    onClick={() => onChange(value)}
                    className={cn(
                        "size-10 text-muted-foreground",
                        view === value && "bg-muted text-foreground",
                    )}
                >
                    <Icon />
                </Button>
            ))}
        </div>
    );
}
