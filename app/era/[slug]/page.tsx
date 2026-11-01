import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { EraHeading } from "@/components/era-heading";
import { SongBrowser } from "@/components/song-browser";
import { getEra, getEras } from "@/lib/api";
import { eraImage } from "@/lib/era-image";
import { cn } from "@/lib/utils";
import type { Era } from "@/models/era";

export async function generateStaticParams() {
    const eras = await getEras();
    return eras.map((era) => ({ slug: era.slug }));
}

export async function generateMetadata({
    params,
}: PageProps<"/era/[slug]">): Promise<Metadata> {
    const { slug } = await params;
    const era = await getEra(slug);
    if (!era) return { title: "Era not found" };
    const title = `${era.name} Leaks`;
    const image = eraImage(era.slug);
    // Replaces the site-wide app/opengraph-image.gif for this page. The covers are
    // square, so the small "summary" card fits them better than a wide one.
    return {
        title,
        openGraph: { title, images: [image] },
        twitter: { card: "summary", title, images: [image] },
    };
}

// The page itself reads no URL data, so a client navigation can show it the moment
// the link is clicked; everything that needs the slug streams in under Suspense.
// Trade-off: an unknown slug's not-found page now arrives with a 200 status (plus a
// noindex tag) instead of a 404, because the response has started streaming.
export default function EraPage({ params }: PageProps<"/era/[slug]">) {
    return (
        <div className="mx-auto w-full max-w-screen-2xl flex-1 px-4 pb-10 md:px-6">
            <Suspense fallback={<EraSkeleton />}>
                <EraSongs params={params} />
            </Suspense>
        </div>
    );
}

async function EraSongs({ params }: Pick<PageProps<"/era/[slug]">, "params">) {
    const { slug } = await params;
    const era = await getEra(slug);
    if (!era) notFound();

    return (
        // Keyed by era, so moving to another era starts with an empty search.
        <SongBrowser
            key={slug}
            tracks={era.tracks}
            header={<EraHeader era={era} />}
        />
    );
}

const COVER = "aspect-square w-32 shrink-0 rounded-md sm:w-44 md:w-52";

function EraHeader({ era }: { era: Era }) {
    return (
        <section className="mt-2 mb-8 flex items-end gap-4 md:gap-6">
            <div className={cn("relative overflow-hidden bg-muted", COVER)}>
                <Image
                    src={eraImage(era.slug)}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 208px, (min-width: 640px) 176px, 128px"
                    loading="eager"
                    className="object-cover"
                />
            </div>
            <EraHeading name={era.name} count={era.trackCount} />
        </section>
    );
}

// Same shape as the search bar and header, so nothing moves when the era arrives.
function EraSkeleton() {
    return (
        <div aria-hidden className="animate-pulse">
            <div className="h-17" />
            <div className="mt-2 mb-8 flex items-end gap-4 md:gap-6">
                <div className={cn("bg-muted", COVER)} />
                <div className="min-w-0">
                    <div className="h-8 w-48 rounded-md bg-muted md:h-10" />
                    <div className="mt-1 h-5 w-16 rounded-md bg-muted" />
                </div>
            </div>
        </div>
    );
}
