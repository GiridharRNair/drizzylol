import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SongBrowser } from "@/components/song-browser";
import { getEra, getEras } from "@/lib/api";

export async function generateStaticParams() {
    const eras = await getEras();
    return eras.map((era) => ({ slug: era.slug }));
}

export async function generateMetadata({
    params,
}: PageProps<"/era/[slug]">): Promise<Metadata> {
    const { slug } = await params;
    const era = await getEra(slug);
    return { title: era ? `${era.name} Leaks` : "Era not found" };
}

// The page itself reads no URL data, so a client navigation can show it the moment
// the link is clicked; everything that needs the slug streams in under Suspense.
// Trade-off: an unknown slug's not-found page now arrives with a 200 status (plus a
// noindex tag) instead of a 404, because the response has started streaming.
export default function EraPage({ params }: PageProps<"/era/[slug]">) {
    return (
        <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
            <Suspense fallback={<EraHeaderSkeleton />}>
                <Era params={params} />
            </Suspense>
        </div>
    );
}

async function Era({ params }: Pick<PageProps<"/era/[slug]">, "params">) {
    const { slug } = await params;
    const era = await getEra(slug);
    if (!era) notFound();

    return (
        <>
            <h1 className="mt-4 text-3xl font-semibold">{era.name}</h1>
            <p className="mt-2 text-zinc-500">
                {era.trackCount} {era.trackCount === 1 ? "track" : "tracks"}
            </p>
            <div className="mt-4">
                {/* Keyed by era, so moving to another era starts with an empty search. */}
                <SongBrowser key={slug} tracks={era.tracks} />
            </div>
        </>
    );
}

function EraHeaderSkeleton() {
    return (
        <div aria-hidden className="animate-pulse">
            <div className="mt-4 h-9 w-48 rounded-md bg-muted" />
            <div className="mt-2 h-6 w-20 rounded-md bg-muted" />
        </div>
    );
}
