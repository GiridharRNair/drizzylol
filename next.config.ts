import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    /* config options here */
    experimental: {
        agentFeedback: true,
        agentUpgrade: "security",
    },
    cacheComponents: true,
    images: {
        remotePatterns: [new URL("https://cdn.drizzy.lol/covers/**")],
        // Vercel bills a transformation for every cache MISS and STALE. Neither the
        // CDN covers (no Cache-Control) nor public/ files (max-age=0) set a lifetime,
        // so without this each one went stale after Next's 4-hour default. Covers never
        // change in place: give a replaced cover a new filename.
        minimumCacheTTL: 2678400, // 31 days
        // Every width here is a separate transformation per image. These cover the
        // 40px thumbnails and sidebar (48-128) and the tiles and era header at up to
        // 3x density (256-1080), and drop the 3840px fallback src that bots fetch.
        imageSizes: [48, 96, 128, 256, 384],
        deviceSizes: [640, 828, 1080],
    },
    // .mdx files can be pages (app/dmca/page.mdx).
    pageExtensions: ["ts", "tsx", "mdx"],
    partialPrefetching: true,
    turbopack: {
        rules: {
            "*.css": {
                loaders: ["@tailwindcss/turbopack"],
                as: "*.css",
            },
        },
    },
};

const withMDX = createMDX();

export default withMDX(nextConfig);
