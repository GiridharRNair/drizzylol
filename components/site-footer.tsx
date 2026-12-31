import Link from "next/link";
import { DISCORD, FEEDBACK_FORM } from "@/lib/links";
import { cn } from "@/lib/utils";

const GITHUB = "https://github.com/GiridharRNair/drizzylol";
const COVER_ARTIST = "https://www.bandicootdesign.com/";

const LEGAL_LINKS = [
    { href: "/takedown", label: "Takedown Policy" },
    { href: "/terms", label: "Terms of Service" },
    { href: "/privacy", label: "Privacy Policy" },
];

const LINK = "underline-offset-4 hover:text-foreground hover:underline";

function External({ href, children }: { href: string; children: string }) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(LINK, "inline-flex items-center gap-0.5")}
        >
            {children}
        </a>
    );
}

export function SiteFooter() {
    return (
        <footer className="mx-auto w-full max-w-screen-2xl space-y-4 px-4 py-6 text-sm text-muted-foreground md:px-6">
            <div className="max-w-2xl text-pretty">
                <p>
                    Non-commercial and not affiliated with Drake or his record
                    label.
                </p>
                <p>
                    Content is sourced from material already circulating
                    publicly.
                </p>
            </div>
            <nav aria-label="Footer" className="flex justify-between gap-3">
                <div className="flex flex-col items-start *:py-1">
                    <External href={FEEDBACK_FORM}>Feedback Form</External>
                    <External href={DISCORD}>Discord</External>
                    <External href={GITHUB}>GitHub</External>
                    <p>
                        Cover art by{" "}
                        <External href={COVER_ARTIST}>Bandicoot</External>
                    </p>
                </div>
                <div className="flex flex-col items-end *:py-1">
                    {LEGAL_LINKS.map(({ href, label }) => (
                        <Link key={href} href={href} className={LINK}>
                            {label}
                        </Link>
                    ))}
                </div>
            </nav>
        </footer>
    );
}
