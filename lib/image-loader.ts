import type { ImageLoaderProps } from "next/image";
import { IMAGE_SIZES, sized } from "@/lib/image";

// Used by image loader in the next.config.ts
// This allows the loader to pick the smallest pre-made size that covers the requested width
export default function imageLoader({ src, width }: ImageLoaderProps): string {
    const size = IMAGE_SIZES.find((size) => size >= width) ?? 512;
    return sized(src, size);
}
