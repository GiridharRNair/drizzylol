import { EraPage, eraMetadata } from "@/components/era-page";

const SLUG = "dark-lane-demo-tapes";

export function generateMetadata() {
    return eraMetadata(SLUG);
}

export default function Page() {
    return <EraPage slug={SLUG} />;
}
