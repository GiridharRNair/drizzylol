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
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
    SidebarTrigger,
    useSidebar,
} from "@/components/ui/sidebar";
import { eraImage } from "@/lib/era-image";
import { cn } from "@/lib/utils";
import type { EraSummary } from "@/models/era";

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

function Count({ children }: { children: number }) {
    return (
        <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground tabular-nums">
            {children}
        </span>
    );
}

// Collapses to icons on desktop (the header button, ⌘/Ctrl+B, or the rail on its edge);
// on phones it's a sheet opened from the menu button next to the search.
export function AppSidebar({ eras }: { eras: EraSummary[] }) {
    const pathname = usePathname();
    const { setOpenMobile } = useSidebar();
    // On phones the sidebar covers the page; close it once a page is picked.
    const close = () => setOpenMobile(false);
    const total = eras.reduce((sum, era) => sum + era.trackCount, 0);

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader>
                <SidebarTrigger className="size-10 text-muted-foreground" />
            </SidebarHeader>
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
                        {eras.map((era) => {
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
                                        <Count>{era.trackCount}</Count>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
                {/* A plain link after the eras, scrolling with them. Hidden when the sidebar is
                    collapsed to icons; the phone sheet always shows it. */}
                <SidebarGroup className="group-data-[collapsible=icon]:hidden">
                    <Link
                        href="/dmca"
                        onClick={close}
                        className="rounded-md px-2 py-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                        DMCA Policy
                    </Link>
                </SidebarGroup>
            </SidebarContent>
            <SidebarRail />
        </Sidebar>
    );
}
