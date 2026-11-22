import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { EraHeading } from "@/components/era-heading";
import { SearchableSongList } from "@/components/searchable-song-list";
import { getEra } from "@/lib/catalog";
import { eraImage } from "@/lib/era-image";
import { sized } from "@/lib/image";
import { ERAS } from "@/lib/eras";
import { cn } from "@/lib/utils";
import type { Era } from "@/models/era";

const COVER = "aspect-square w-32 shrink-0 rounded-md sm:w-44 md:w-52";

export function generateStaticParams() {
    return ERAS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
    params,
}: PageProps<"/era/[slug]">): Promise<Metadata> {
    const { slug } = await params;
    const era = ERAS.find((era) => era.slug === slug);

    if (!era) return { title: "Era not found" };

    const title = `${era.name}`;
    // Link previews need one real file, not the {size} pattern.
    const image = sized(eraImage(era.slug), 512);

    return {
        title,
        description: `listen to Drake's unreleased music from the ${era.name} era`,
        openGraph: { title, images: [image] },
        twitter: { card: "summary", title, images: [image] },
    };
}

// Awaiting params outside Suspense keeps each listed era fully prerendered. A slug that
// isn't listed renders on request and shows the not-found page, but with a 200 status
// (and a noindex tag): it is served from the route's prerendered fallback shell
// (◐ /era/[slug] in the build output), so the status is sent before the page finds no
// era. A static export with dynamicParams = false makes it a 404.
export default async function EraPage({ params }: PageProps<"/era/[slug]">) {
    const { slug } = await params;
    const era = await getEra(slug);
    if (!era) notFound();

    return (
        <div className="mx-auto w-full max-w-screen-2xl flex-1 px-4 pb-10 md:px-6">
            <SearchableSongList
                tracks={era.tracks}
                header={<EraHeader era={era} />}
            />
        </div>
    );
}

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
