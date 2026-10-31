// TODO: `params` or `searchParams` accessed outside of `<Suspense>` may prevent the navigation from being instant, leading to a slower user experience.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SearchableSongList } from "@/components/searchable-song-list";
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

export default async function EraPage({ params }: PageProps<"/era/[slug]">) {
    const { slug } = await params;
    const era = await getEra(slug);
    if (!era) notFound();

    return (
        <main className="mx-auto w-full max-w-3xl px-6 py-16">
            <h1 className="mt-4 text-3xl font-semibold">{era.name}</h1>
            <p className="mt-2 text-zinc-500">
                {era.trackCount} {era.trackCount === 1 ? "track" : "tracks"}
            </p>
            <div className="mt-4">
                {/* Keyed by era, so moving to another era starts with an empty search. */}
                <SearchableSongList key={slug} tracks={era.tracks} />
            </div>
        </main>
    );
}
