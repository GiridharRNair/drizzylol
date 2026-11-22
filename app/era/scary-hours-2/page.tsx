import { EraPage, eraMetadata } from "@/components/era-page";

const SLUG = "scary-hours-2";

export function generateMetadata() {
    return eraMetadata(SLUG);
}

export default function Page() {
    return <EraPage slug={SLUG} />;
}
