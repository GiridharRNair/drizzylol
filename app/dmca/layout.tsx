import { SidebarTrigger } from "@/components/ui/sidebar";

// Markdown pages: `prose` styles the rendered markdown, adjusted to the site's type
// (light headings, no bold) and colours.
export default function DmcaLayout({ children }: LayoutProps<"/dmca">) {
    return (
        <div className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-16 md:px-6 md:pt-10">
            {/* Phones only: song pages keep this next to the search, which this page lacks. */}
            <SidebarTrigger className="mb-4 size-10 rounded-full text-muted-foreground md:hidden" />
            <article className="prose prose-neutral max-w-none prose-headings:font-light prose-h1:text-3xl prose-h2:mt-10 prose-h2:text-xl prose-strong:font-normal prose-strong:text-foreground prose-a:font-normal prose-a:underline-offset-4">
                {children}
            </article>
        </div>
    );
}
