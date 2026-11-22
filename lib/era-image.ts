// An era's artwork in public/eras/, as a "{size}" pattern for next/image (see
// lib/image.ts). Made from art/eras/<slug>.webp by `npm run era-art`.
export function eraImage(slug: string): string {
    return `/eras/${slug}-{size}.webp`;
}
