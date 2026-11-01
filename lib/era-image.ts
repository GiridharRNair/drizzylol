// Each era's artwork lives in public/, named by slug: the sidebar thumbnail, the era
// page's cover, and its link preview image.
export function eraImage(slug: string): string {
    return `/${slug}.webp`;
}
