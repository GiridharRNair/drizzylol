"use client";

import { useState } from "react";
import {
    CirclePlusIcon,
    EllipsisIcon,
    EllipsisVerticalIcon,
    ListPlusIcon,
} from "lucide-react";
import {
    AddToPlaylistDrawer,
    PlaylistMenuItems,
} from "@/components/add-to-playlist";
import { usePlayer } from "@/components/player-provider";
import { SongName } from "@/components/song-details";
import {
    SongDrawerAction,
    SongDrawerActions,
    SongDrawerHeader,
} from "@/components/song-drawer";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Collection } from "@/models/collection";
import type { Track } from "@/models/track";

type MenuProps = {
    track: Track;
    vertical?: boolean;
    onAddToQueue: () => void;
};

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
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <CirclePlusIcon />
                        Add to playlist
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="max-w-64">
                        <PlaylistMenuItems track={track} />
                    </DropdownMenuSubContent>
                </DropdownMenuSub>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function SongDrawer({ track, vertical, onAddToQueue }: MenuProps) {
    const [open, setOpen] = useState(false);

    return (
        <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
            <DrawerTrigger
                render={<MenuButton vertical={vertical} />}
                aria-label={`More options for ${track.title}`}
            />
            <DrawerContent>
                <SongDrawerHeader
                    track={track}
                    title={<SongName track={track} />}
                    description={[
                        ...track.mainArtists,
                        ...track.featuredArtists,
                    ].join(", ")}
                />
                <SongDrawerActions>
                    <SongDrawerAction
                        onClick={() => {
                            onAddToQueue();
                            setOpen(false);
                        }}
                    >
                        <ListPlusIcon />
                        Add to queue
                    </SongDrawerAction>
                    <AddToPlaylistDrawer
                        track={track}
                        onDone={() => setOpen(false)}
                        render={<SongDrawerAction />}
                    >
                        <CirclePlusIcon />
                        Add to playlist
                    </AddToPlaylistDrawer>
                </SongDrawerActions>
            </DrawerContent>
        </Drawer>
    );
}
