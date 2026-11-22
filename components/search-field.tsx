import { SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SearchField({
    value,
    onChange,
}: {
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Escape") onChange("");
                }}
                placeholder="Search"
                aria-label="Search"
                autoComplete="off"
                enterKeyHint="search"
                className="h-10 rounded-full pr-10 pl-9 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {value && (
                <Button
                    variant="ghost"
                    size="icon-sm"
                    className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-full text-muted-foreground"
                    onClick={() => onChange("")}
                    aria-label="Clear search"
                >
                    <XIcon />
                </Button>
            )}
        </div>
    );
}
