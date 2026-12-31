"use client";

import { useState } from "react";
import {
    DownloadIcon,
    EllipsisIcon,
    EllipsisVerticalIcon,
    ListPlusIcon,
} from "lucide-react";
import { Marquee } from "@/components/marquee";
import { usePlayer } from "@/components/player-provider";
import { Cover, SongName } from "@/components/song-details";
import { Button, buttonVariants } from "@/components/ui/button";
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerTitle,
    DrawerTrigger,
} from "@/components/ui/drawer";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import type { Collection } from "@/models/collection";
import type { Track } from "@/models/track";

type MenuProps = {
    track: Track;
    vertical?: boolean;
    onAddToQueue: () => void;
};

const DRAWER_ACTION =
    "h-12 w-full justify-start gap-4 px-3 text-base [&_svg:not([class*='size-'])]:size-5";

export function SongMenu({
    track,
    collection,
    vertical,
}: {
    track: Track;
    collection: Collection;
    vertical?: boolean;
}) {
    const { addToQueue } = usePlayer();
    const isMobile = useIsMobile();
    const Menu = isMobile ? SongDrawer : SongDropdown;

    return (
        <Menu
            track={track}
            vertical={vertical}
            onAddToQueue={() => {
                addToQueue(track, collection);
                toast.add({
                    title: "Added to queue",
                });
            }}
        />
    );
}

// Easier to tap than it looks: the area around the icon counts too.
function MenuButton({
    vertical,
    ...props
}: React.ComponentProps<typeof Button> & { vertical?: boolean }) {
    return (
        <Button
            variant="ghost"
            size="icon-sm"
            className="relative text-muted-foreground after:absolute after:-inset-2"
            {...props}
        >
            {vertical ? <EllipsisVerticalIcon /> : <EllipsisIcon />}
        </Button>
    );
}

function SongDropdown({ track, vertical, onAddToQueue }: MenuProps) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={<MenuButton vertical={vertical} />}
                aria-label={`More options for ${track.title}`}
            />
            <DropdownMenuContent align="end" className="w-auto">
                <DropdownMenuItem onClick={onAddToQueue}>
                    <ListPlusIcon />
                    Add to queue
                </DropdownMenuItem>
                <DropdownMenuItem render={<a href={track.download} download />}>
                    <DownloadIcon />
                    Download
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function SongDrawer({ track, vertical, onAddToQueue }: MenuProps) {
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);

    return (
        <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
            <DrawerTrigger
                render={<MenuButton vertical={vertical} />}
                aria-label={`More options for ${track.title}`}
            />
            <DrawerContent>
                <div className="flex items-center gap-3 border-b px-6 pt-3 pb-4">
                    <Cover
                        src={track.cover}
                        sizes="48px"
                        eager
                        className="size-12 shrink-0 rounded-sm"
                    />
                    <div className="min-w-0 flex-1">
                        <DrawerTitle>
                            <Marquee always>
                                <SongName track={track} />
                            </Marquee>
                        </DrawerTitle>
                        <DrawerDescription>
                            <Marquee always>
                                {[
                                    ...track.mainArtists,
                                    ...track.featuredArtists,
                                ].join(", ")}
                            </Marquee>
                        </DrawerDescription>
                    </div>
                </div>
                <div className="px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <Button
                        variant="ghost"
                        className={DRAWER_ACTION}
                        onClick={() => {
                            onAddToQueue();
                            close();
                        }}
                    >
                        <ListPlusIcon />
                        Add to queue
                    </Button>
                    <a
                        href={track.download}
                        download
                        className={cn(
                            buttonVariants({ variant: "ghost" }),
                            DRAWER_ACTION,
                        )}
                        onClick={close}
                    >
                        <DownloadIcon />
                        Download
                    </a>
                </div>
            </DrawerContent>
        </Drawer>
    );
}
