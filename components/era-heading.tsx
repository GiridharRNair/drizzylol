"use client";

export function EraHeading({ name, count }: { name: string; count: number }) {
    return (
        <div className="min-w-0">
            <h1 className="text-2xl font-light md:text-4xl">{name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
                {count} {count === 1 ? "song" : "songs"}
            </p>
        </div>
    );
}
