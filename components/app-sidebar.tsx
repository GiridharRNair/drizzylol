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

const SQUARE = "size-9 shrink-0 rounded-[6px]";

const BUTTON = "h-12 [&_svg]:size-5";

function Count({ children }: { children: number }) {
    return (
        <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground tabular-nums">
            {children}
        </span>
    );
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
            </SidebarContent>
        </Sidebar>
    );
}
