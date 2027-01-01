import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CollectionButtons } from "@/components/collection-buttons";
import {
    CollectionHeader,
    HEADER_COVER_SIZES,
} from "@/components/collection-header";
import { SearchableSongList } from "@/components/searchable-song-list";
import { getEra } from "@/lib/catalog";
import { eraImage } from "@/lib/era-image";
import { sized } from "@/lib/image";
import { ERAS } from "@/lib/eras";
import type { Era } from "@/models/era";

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
    const image = sized(eraImage(era.slug), 512);

    const metadata: Metadata = {
        title,
        openGraph: { title, images: [image] },
        twitter: { card: "summary", title, images: [image] },
    };

    if (slug != "loosies") {
        metadata.description = `listen to Drake's unreleased music from the ${era.name} era`;
    }

    return metadata;
}

// Only the eras in generateStaticParams get a page; any other slug is a 404.
export const dynamicParams = false;

export default async function EraPage({ params }: PageProps<"/era/[slug]">) {
    const { slug } = await params;
    const era = await getEra(slug);
    if (!era) notFound();

    return (
        <div className="mx-auto w-full max-w-screen-2xl flex-1 px-4 pb-10 md:px-6">
            <SearchableSongList
                collection={era}
                header={<EraHeader era={era} />}
            />
        </div>
    );
}

function EraHeader({ era }: { era: Era }) {
    return (
        <CollectionHeader
            name={era.name}
            cover={
                <Image
                    src={eraImage(era.slug)}
                    alt=""
                    fill
                    sizes={HEADER_COVER_SIZES}
                    loading="eager"
                    fetchPriority="high"
                    className="object-cover"
                />
            }
        >
            {era.tracks.length > 0 && <CollectionButtons collection={era} />}
        </CollectionHeader>
    );
}
