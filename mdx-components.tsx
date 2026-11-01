import Link from "next/link";
import type { MDXComponents } from "mdx/types";

// Required by @next/mdx in the App Router. Markdown is styled by the `prose` wrapper in
// app/(legal)/layout.tsx; the only override is for links.
const components: MDXComponents = {
    // Markdown links render as plain <a> tags, which reload the whole page and stop the
    // music. Links to pages on this site use next/link instead, so they navigate like
    // the rest of the app; mailto: and external links stay ordinary anchors.
    a: ({ href = "", ...props }) =>
        href.startsWith("/") ? (
            <Link href={href} {...props} />
        ) : (
            <a href={href} {...props} />
        ),
};

export function useMDXComponents(): MDXComponents {
    return components;
}
