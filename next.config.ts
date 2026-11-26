import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    /* config options here */
    // `next build` writes plain HTML, JS and CSS to out/; no server runs after that.
    output: "export",
    experimental: {
        agentFeedback: true,
        agentUpgrade: "security",
    },
    images: {
        loader: "custom",
        loaderFile: "./lib/image-loader.ts",
        imageSizes: [128, 256],
        deviceSizes: [512],
    },
    pageExtensions: ["ts", "tsx", "mdx"],
    turbopack: {
        rules: {
            "*.css": {
                loaders: ["@tailwindcss/turbopack"],
                as: "*.css",
            },
        },
    },
    allowedDevOrigins: ["192.168.4.115"],
};

const withMDX = createMDX();

export default withMDX(nextConfig);
