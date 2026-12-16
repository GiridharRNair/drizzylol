import { SidebarTrigger } from "@/components/ui/sidebar";

export default function LegalLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex-1">
            <div className="mx-auto w-full max-w-screen-2xl px-4 pt-4 md:px-6">
                <SidebarTrigger className="size-10 shrink-0 rounded-full text-muted-foreground md:hidden" />
            </div>
            <div className="mx-auto w-full max-w-3xl px-4 pb-6 md:px-6">
                <article className="prose prose-neutral mt-6 max-w-none prose-headings:font-light prose-h1:text-3xl prose-h2:mt-10 prose-h2:text-xl prose-strong:font-normal prose-strong:text-foreground prose-a:font-normal prose-a:underline-offset-4">
                    {children}
                </article>
            </div>
        </div>
    );
}
