import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

export const metadata: Metadata = {
    title: "Page not found",
};

// Any URL that matches no route, and any notFound() call, such as an unknown era.
// Renders inside the root layout, so the sidebar and player stay put.
export default function NotFound() {
    return (
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center md:px-6">
            <h1 className="text-2xl font-light md:text-4xl">
                You Lost, Crodie?
            </h1>
            <Link
                href="/"
                className="inline-flex h-10 items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
                <ArrowLeftIcon className="size-4" />
                All Songs
            </Link>
        </div>
    );
}
