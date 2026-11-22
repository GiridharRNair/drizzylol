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
    SidebarRail,
    useSidebar,
} from "@/components/ui/sidebar";
import { eraImage } from "@/lib/era-image";
import { ERAS } from "@/lib/eras";
import { cn } from "@/lib/utils";

// Each link starts with a 36px square (cover or icon) that grows to fill the whole 40px
// button when the sidebar collapses to icons (the 56px strip set in app/layout.tsx, less
// the group's 8px padding either side). A fixed radius: the sidebar scales its radii up,
// which would round these into circles.
const SQUARE =
    "size-9 shrink-0 rounded-[6px] group-data-[collapsible=icon]:size-10";

// 48px rows, and 40px buttons when collapsed (overriding the sidebar's 32px). Collapsed,
// the square covers the whole button and hides its active background, so the current
// page gets a ring instead.
const BUTTON =
    "h-12 [&_svg]:size-5 group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:rounded-[6px] group-data-[collapsible=icon]:data-active:ring-2";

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

// Toggled by the button next to the search (or ⌘/Ctrl+B, or the rail on its edge): on
// desktop it collapses to icons, on phones it opens as a sheet.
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
        <Sidebar collapsible="icon">
            {/* The sidebar stops this scrolling when collapsed; the bigger covers don't all fit
                on shorter screens, so let it scroll vertically there too. */}
            <SidebarContent className="group-data-[collapsible=icon]:overflow-y-auto">
                <SidebarGroup>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton
                                size="lg"
                                className={BUTTON}
                                isActive={pathname === "/"}
                                tooltip="All songs"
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
                    {/* Collapsed, the covers fill their buttons, so they need space between them. */}
                    <SidebarMenu className="group-data-[collapsible=icon]:gap-2">
                        {ERAS.map((era) => {
                            const href = `/era/${era.slug}`;
                            return (
                                <SidebarMenuItem key={era.slug}>
                                    <SidebarMenuButton
                                        size="lg"
                                        className={BUTTON}
                                        isActive={pathname === href}
                                        tooltip={era.name}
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
                {/* Plain links after the eras, scrolling with them. Hidden when the sidebar is
                    collapsed to icons; the phone sheet always shows them. */}
                <SidebarGroup className="group-data-[collapsible=icon]:hidden">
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
            <SidebarRail />
        </Sidebar>
    );
}
