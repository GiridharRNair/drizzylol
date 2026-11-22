// Resizes era art images to multiple sizes for use in the app.
// This is a one-time script that should be run whenever new era art is added to the source directory.
import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

// Keep in step with IMAGE_SIZES in lib/image.ts.
const SIZES = [128, 256, 512];
const SOURCE = "art/eras";
const OUT = "public/eras";

await mkdir(OUT, { recursive: true });
const files = (await readdir(SOURCE)).filter((file) => file.endsWith(".webp"));
for (const file of files) {
    const slug = path.basename(file, ".webp");
    for (const size of SIZES) {
        // Smaller originals keep their size rather than being blown up.
        await sharp(path.join(SOURCE, file))
            .resize(size, size, { fit: "cover", withoutEnlargement: true })
            .webp({ quality: 80 })
            .toFile(path.join(OUT, `${slug}-${size}.webp`));
    }
}
console.log(`Wrote ${files.length * SIZES.length} images to ${OUT}/`);
