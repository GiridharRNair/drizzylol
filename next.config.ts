import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    /* config options here */
    experimental: {
        agentFeedback: true,
    },
    cacheComponents: true,
    images: {
        remotePatterns: [new URL("https://cdn.drizzy.lol/covers/**")],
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
