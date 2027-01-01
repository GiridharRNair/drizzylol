import { cn } from "@/lib/utils";

export function IconSquare({
    className,
    children,
}: {
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <span
            className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-[6px] bg-muted",
                className,
            )}
        >
            {children}
        </span>
    );
}
