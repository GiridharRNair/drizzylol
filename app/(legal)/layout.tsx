// Shared by the markdown pages in this route group (/dmca, /terms); the group's name
// doesn't appear in their URLs. `prose` styles the rendered markdown, adjusted to the
// site's type (light headings, no bold) and colours.
export default function LegalLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-16 md:px-6 md:pt-10">
            <article className="prose prose-neutral max-w-none prose-headings:font-light prose-h1:text-3xl prose-h2:mt-10 prose-h2:text-xl prose-strong:font-normal prose-strong:text-foreground prose-a:font-normal prose-a:underline-offset-4">
                {children}
            </article>
        </div>
    );
}
