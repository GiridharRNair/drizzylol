import type { MDXComponents } from "mdx/types";

// Required by @next/mdx in the App Router. Markdown is styled by the `prose` wrapper in
// app/dmca/layout.tsx, so no element overrides are needed here.
const components: MDXComponents = {};

export function useMDXComponents(): MDXComponents {
    return components;
}
