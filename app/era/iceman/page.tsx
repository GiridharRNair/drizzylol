import { EraPage, eraMetadata } from "@/components/era-page";

const SLUG = "iceman";

export function generateMetadata() {
    return eraMetadata(SLUG);
}

export default function Page() {
    return <EraPage slug={SLUG} />;
}
