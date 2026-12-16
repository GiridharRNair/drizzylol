"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LibraryIcon } from "lucide-react";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar";
import { eraImage } from "@/lib/era-image";
import { ERAS } from "@/lib/eras";
import { cn } from "@/lib/utils";

// Each link starts with a 36px square (cover or icon). A fixed radius: the sidebar scales
// its radii up, which would round these into circles.
const SQUARE = "size-9 shrink-0 rounded-[6px]";

// 48px rows.
const BUTTON = "h-12 [&_svg]:size-5";

const FEEDBACK_FORM = "https://forms.gle/TqaczRTp5HZaLjYE8";
const COVER_ARTIST = "https://www.bandicootdesign.com/";

const FOOTER_LINK =
    "rounded-md px-2 py-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline";

// The markdown pages in app/(legal), listed at the bottom of the sidebar.
const FOOTER_LINKS = [
    { href: "/dmca", label: "DMCA Policy" },
    { href: "/terms", label: "Terms of Service" },
    { href: "/privacy", label: "Privacy Policy" },
];

function Count({ children }: { children: number }) {
    return (
        <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground tabular-nums">
            {children}
        </span>
    );
}

// Always open on desktop (app/layout.tsx holds it open). On phones it's a sheet, opened by
// the button next to the search (or ⌘/Ctrl+B).
// The eras are the fixed list in lib/eras.ts; `counts` (songs per era slug, from
// tracks.json) fills in the numbers beside them.
export function AppSidebar({ counts }: { counts: Record<string, number> }) {
    const pathname = usePathname();
    const { setOpenMobile } = useSidebar();
    // On phones the sidebar covers the page; close it once a page is picked.
    const close = () => setOpenMobile(false);
    // Every song, including any from an album not in the list.
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

    return (
        <Sidebar>
            <SidebarContent>
                <SidebarGroup>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton
                                size="lg"
                                className={BUTTON}
                                isActive={pathname === "/"}
                                render={<Link href="/" onClick={close} />}
                            >
                                <span
                                    className={cn(
                                        SQUARE,
                                        "flex items-center justify-center bg-sidebar-accent",
                                    )}
                                >
                                    <LibraryIcon />
                                </span>
                                <span className="truncate">All songs</span>
                                <Count>{total}</Count>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarGroup>
                <SidebarGroup>
                    <SidebarGroupLabel>Eras</SidebarGroupLabel>
                    <SidebarMenu>
                        {ERAS.map((era) => {
                            const href = `/era/${era.slug}`;
                            return (
                                <SidebarMenuItem key={era.slug}>
                                    <SidebarMenuButton
                                        size="lg"
                                        className={BUTTON}
                                        isActive={pathname === href}
                                        render={
                                            <Link href={href} onClick={close} />
                                        }
                                    >
                                        <Image
                                            src={eraImage(era.slug)}
                                            alt=""
                                            width={32}
                                            height={32}
                                            className={cn(
                                                SQUARE,
                                                "object-cover",
                                            )}
                                        />
                                        <span className="truncate">
                                            {era.name}
                                        </span>
                                        <Count>{counts[era.slug] ?? 0}</Count>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
                {/* Plain links after the eras, scrolling with them. */}
                <SidebarGroup>
                    <a
                        href={FEEDBACK_FORM}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={FOOTER_LINK}
                    >
                        Feedback
                    </a>
                    {FOOTER_LINKS.map(({ href, label }) => (
                        <Link
                            key={href}
                            href={href}
                            onClick={close}
                            className={FOOTER_LINK}
                        >
                            {label}
                        </Link>
                    ))}
                    <p className="px-2 text-sm text-muted-foreground">
                        Unofficial cover art by{" "}
                        <a
                            href={COVER_ARTIST}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-4 hover:text-foreground"
                        >
                            Bandicoot
                        </a>
                    </p>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    );
}
