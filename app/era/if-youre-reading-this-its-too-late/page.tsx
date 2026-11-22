import { EraPage, eraMetadata } from "@/components/era-page";

const SLUG = "if-youre-reading-this-its-too-late";

export function generateMetadata() {
    return eraMetadata(SLUG);
}

export default function Page() {
    return <EraPage slug={SLUG} />;
}
