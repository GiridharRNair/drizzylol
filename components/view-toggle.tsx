"use client";

import { LayoutGridIcon, ListIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useView } from "@/components/view-provider";
import { cn } from "@/lib/utils";

const OPTIONS = [
    { value: "grid", label: "Grid", Icon: LayoutGridIcon },
    { value: "list", label: "List", Icon: ListIcon },
] as const;

export function ViewToggle() {
    const { view, setView } = useView();
    return (
        <div role="group" aria-label="View" className="flex shrink-0 gap-1">
            {OPTIONS.map(({ value, label, Icon }) => (
                <Button
                    key={value}
                    variant="ghost"
                    size="icon"
                    aria-label={label}
                    aria-pressed={view === value}
                    onClick={() => setView(value)}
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
