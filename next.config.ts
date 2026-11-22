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
        loader: "custom",
        loaderFile: "./lib/image-loader.ts",
        imageSizes: [128, 256],
        deviceSizes: [512],
    },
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
