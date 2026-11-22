import { EraPage, eraMetadata } from "@/components/era-page";

const SLUG = "nothing-was-the-same";

export function generateMetadata() {
    return eraMetadata(SLUG);
}

export default function Page() {
    return <EraPage slug={SLUG} />;
}
