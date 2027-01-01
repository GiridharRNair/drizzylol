"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { CollectionButtons } from "@/components/collection-buttons";
import {
    CollectionHeader,
    HEADER_COVER_SIZES,
} from "@/components/collection-header";
import { EditPlaylistButton } from "@/components/edit-playlist";
import { SearchableSongList } from "@/components/searchable-song-list";
import { Cover } from "@/components/song-details";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
    announceChange,
    playlistStore,
    usePlaylists,
} from "@/hooks/use-playlists";
import { playlistCollection, playlistCovers } from "@/lib/playlists";
import type { Collection } from "@/models/collection";
import type { Playlist } from "@/models/playlist";
import type { Track } from "@/models/track";

// The playlist in the address, such as /playlists?id=1234.
export function PlaylistView({ catalog }: { catalog: Track[] }) {
    const id = useSearchParams().get("id");
    const saved = usePlaylists().find((playlist) => playlist.id === id);
    // Stays on screen until the next page has loaded.
    const [deleted, setDeleted] = useState<Playlist | null>(null);
    const playlist = saved ?? deleted;
    const collection = useMemo(
        () => playlist && playlistCollection(playlist, catalog),
        [playlist, catalog],
    );
    const router = useRouter();

    if (!playlist || !collection) return <PlaylistNotFound />;

    function remove(playlist: Playlist) {
        setDeleted(playlist);
        announceChange(
            playlistStore.remove(playlist.id),
            `Deleted ${playlist.name}`,
        );
        router.replace("/");
    }

    return (
        <SearchableSongList
            key={playlist.id}
            collection={collection}
            header={
                <PlaylistHeader
                    playlist={playlist}
                    collection={collection}
                    onDelete={() => remove(playlist)}
                />
            }
            whenEmpty="No songs yet. Add some from the menu next to any song."
        />
    );
}

function PlaylistHeader({
    playlist,
    collection,
    onDelete,
}: {
    playlist: Playlist;
    collection: Collection;
    onDelete: () => void;
}) {
    return (
        <CollectionHeader
            name={collection.name}
            cover={<PlaylistCover tracks={collection.tracks} />}
        >
            <div className="flex gap-2">
                {collection.tracks.length > 0 && (
                    <CollectionButtons collection={collection} />
                )}
                <EditPlaylistButton
                    playlist={playlist}
                    tracks={collection.tracks}
                    onDelete={onDelete}
                />
            </div>
        </CollectionHeader>
    );
}

function PlaylistCover({ tracks }: { tracks: Track[] }) {
    const covers = playlistCovers(tracks);
    if (covers.length <= 1)
        return (
            <Cover
                src={covers[0] ?? null}
                sizes={HEADER_COVER_SIZES}
                eager
                className="size-full"
            />
        );

    return (
        <div className="grid size-full grid-cols-2 grid-rows-2">
            {covers.map((cover, i) => (
                <Cover
                    // Songs can share a cover.
                    key={i}
                    src={cover}
                    sizes="(min-width: 768px) 104px, (min-width: 640px) 88px, 64px"
                    eager
                />
            ))}
        </div>
    );
}

function PlaylistNotFound() {
    return (
        <>
            <div className="pt-4">
                <SidebarTrigger className="size-10 shrink-0 rounded-full text-muted-foreground md:hidden" />
            </div>
            <div className="mx-auto flex max-w-xl flex-col items-center gap-4 py-20 text-center">
                <h1 className="text-2xl font-light md:text-4xl">
                    Playlist not found
                </h1>
                <p className="text-sm text-muted-foreground">
                    Playlists are saved only in the browser they were made in.
                    This one may have been deleted, or made somewhere else.
                </p>
                <Link
                    href="/"
                    className="inline-flex h-10 items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                    <ArrowLeftIcon className="size-4" />
                    All Songs
                </Link>
            </div>
        </>
    );
}
