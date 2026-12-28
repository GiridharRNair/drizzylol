import type { MetadataRoute } from "next";
import { ERAS } from "@/lib/eras";

const SITE_URL = "https://drizzy.lol";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        { url: SITE_URL },
        ...ERAS.map((era) => ({ url: `${SITE_URL}/era/${era.slug}` })),
    ];
}
