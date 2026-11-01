import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

// Shared by the markdown pages in this route group (/dmca, /terms, /privacy); the
// group's name doesn't appear in their URLs. `prose` styles the rendered markdown,
// adjusted to the site's type (light headings, no bold) and colours.
export default function LegalLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-6 md:px-6">
            {/* Back to all songs. A plain link with no padding, so it lines up with the
                text below; 40px tall like the search row on song pages. */}
            <Link
                href="/"
                className="inline-flex h-10 items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
                {/* The icon has ~3px of empty space on its left; pull it back so the
                    arrow itself lines up with the text. */}
                <ArrowLeftIcon className="-ml-0.75 size-4" />
                All Songs
            </Link>
            <article className="prose prose-neutral mt-6 max-w-none prose-headings:font-light prose-h1:text-3xl prose-h2:mt-10 prose-h2:text-xl prose-strong:font-normal prose-strong:text-foreground prose-a:font-normal prose-a:underline-offset-4">
                {children}
            </article>
        </div>
    );
}
