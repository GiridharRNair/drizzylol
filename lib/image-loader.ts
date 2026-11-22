import type { ImageLoaderProps } from "next/image";
import { IMAGE_SIZES, sized } from "@/lib/image";

// Set as images.loaderFile in next.config.ts, so every next/image uses it. For each
// width the browser may want, it picks the smallest pre-made size that covers it.
export default function imageLoader({ src, width }: ImageLoaderProps): string {
    const size = IMAGE_SIZES.find((size) => size >= width) ?? 512;
    return sized(src, size);
}
