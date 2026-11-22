import { EraPage, eraMetadata } from "@/components/era-page";

const SLUG = "so-far-gone";

export function generateMetadata() {
    return eraMetadata(SLUG);
}

export default function Page() {
    return <EraPage slug={SLUG} />;
}
