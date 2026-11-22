import { EraPage, eraMetadata } from "@/components/era-page";

const SLUG = "certified-lover-boy";

export function generateMetadata() {
    return eraMetadata(SLUG);
}

export default function Page() {
    return <EraPage slug={SLUG} />;
}
