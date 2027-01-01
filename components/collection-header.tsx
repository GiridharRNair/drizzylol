import { cn } from "@/lib/utils";

const SIZE = "w-32 sm:w-44 md:w-52";
// The same widths, for next/image.
export const HEADER_COVER_SIZES =
    "(min-width: 768px) 208px, (min-width: 640px) 176px, 128px";

export function CollectionHeader({
    name,
    cover,
    children,
}: {
    name: string;
    cover: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <section className="mt-2 mb-8 flex items-end gap-4 md:gap-6">
            <div
                className={cn(
                    "relative aspect-square shrink-0 overflow-hidden rounded-md bg-muted",
                    SIZE,
                )}
            >
                {cover}
            </div>
            <div className="min-w-0">
                <h1 className="text-2xl font-light wrap-break-word md:text-4xl">
                    {name}
                </h1>
                {children}
            </div>
        </section>
    );
}
