import { EraPage, eraMetadata } from "@/components/era-page";

const SLUG = "loosies";

export function generateMetadata() {
    return eraMetadata(SLUG);
}

export default function Page() {
    return <EraPage slug={SLUG} />;
}
