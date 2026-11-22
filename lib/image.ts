export const IMAGE_SIZES = [128, 256, 512] as const;

export type ImageSize = (typeof IMAGE_SIZES)[number];

export function sized(pattern: string, size: ImageSize): string {
    return pattern.replace("{size}", String(size));
}
