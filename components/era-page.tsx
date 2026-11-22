import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { EraHeading } from "@/components/era-heading";
import { SongBrowser } from "@/components/song-browser";
import { getEra } from "@/lib/catalog";
import { eraImage } from "@/lib/era-image";
import { cn } from "@/lib/utils";
import type { Era } from "@/models/era";

// Each era has its own folder under app/era/ whose page.tsx renders this with its slug.
// A new era needs a folder here and an entry in lib/eras.ts, which the sidebar lists.
export async function eraMetadata(slug: string): Promise<Metadata> {
    const era = await getEra(slug);
    if (!era) return { title: "Era not found" };
    const title = `${era.name} Leaks`;
    const image = eraImage(era.slug);
    return {
        title,
        openGraph: { title, images: [image] },
        twitter: { card: "summary", title, images: [image] },
    };
}

// The slug is fixed per page and getEra is cached, so the whole page, songs included,
// is prerendered at build time.
export async function EraPage({ slug }: { slug: string }) {
    const era = await getEra(slug);
    if (!era) notFound();

    return (
        <div className="mx-auto w-full max-w-screen-2xl flex-1 px-4 pb-10 md:px-6">
            <SongBrowser tracks={era.tracks} header={<EraHeader era={era} />} />
        </div>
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
