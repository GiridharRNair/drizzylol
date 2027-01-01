"use client";

import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LibraryIcon, ListMusicIcon, PlusIcon } from "lucide-react";
import { IconSquare } from "@/components/icon-square";
import { openNewPlaylist } from "@/components/new-playlist-dialog";
import { buttonVariants } from "@/components/ui/button";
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
import { usePlaylists } from "@/hooks/use-playlists";
import { eraImage } from "@/lib/era-image";
import { ERAS } from "@/lib/eras";
import { DISCORD, FEEDBACK_FORM } from "@/lib/links";
import { playlistHref } from "@/lib/playlists";
import { cn } from "@/lib/utils";

const SQUARE = "size-9 shrink-0 rounded-[6px]";

const BUTTON = "h-12 [&_svg]:size-5";

const FEEDBACK_LINKS = [
    { href: FEEDBACK_FORM, label: "Feedback Form" },
    { href: DISCORD, label: "Discord" },
];

function Count({ children }: { children: number }) {
    return (
        <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground tabular-nums">
            {children}
        </span>
    );
}

function PlaylistLinks({ onNavigate }: { onNavigate: () => void }) {
    const playlists = usePlaylists();
    const pathname = usePathname();
    const openId = useSearchParams().get("id");

    return playlists.map(({ id, name }) => (
        <SidebarMenuItem key={id}>
            <SidebarMenuButton
                size="lg"
                className={BUTTON}
                isActive={pathname === "/playlists" && id === openId}
                render={<Link href={playlistHref(id)} onClick={onNavigate} />}
            >
                <IconSquare>
                    <ListMusicIcon />
                </IconSquare>
                <span className="truncate">{name}</span>
            </SidebarMenuButton>
        </SidebarMenuItem>
    ));
}

export function AppSidebar({ counts }: { counts: Record<string, number> }) {
    const pathname = usePathname();
    const { setOpenMobile } = useSidebar();
    const close = () => setOpenMobile(false);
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
                                <IconSquare>
                                    <LibraryIcon />
                                </IconSquare>
                                <span className="truncate">All songs</span>
                                <Count>{total}</Count>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarGroup>
                <SidebarGroup>
                    <SidebarGroupLabel>Playlists</SidebarGroupLabel>
                    <SidebarMenu>
                        <Suspense>
                            <PlaylistLinks onNavigate={close} />
                        </Suspense>
                        <SidebarMenuItem>
                            <SidebarMenuButton
                                size="lg"
                                className={BUTTON}
                                onClick={() => {
                                    close();
                                    openNewPlaylist();
                                }}
                            >
                                <IconSquare>
                                    <PlusIcon />
                                </IconSquare>
                                <span className="truncate">New playlist</span>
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
                <SidebarGroup className="items-start">
                    {FEEDBACK_LINKS.map(({ href, label }) => (
                        <a
                            key={href}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cn(
                                buttonVariants({ variant: "link" }),
                                "border-0 px-2 font-light text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {label}
                        </a>
                    ))}
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    );
}
