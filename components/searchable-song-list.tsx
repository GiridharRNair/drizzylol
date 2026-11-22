"use client";

import { useState } from "react";
import { SearchField } from "@/components/search-field";
import { useSearchResults } from "@/components/use-search-results";
import { SongGrid, SongList } from "@/components/song-list";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useView } from "@/components/view-provider";
import { ViewToggle } from "@/components/view-toggle";
import type { Track } from "@/models/track";

export function SearchableSongList({
    tracks,
    header,
}: {
    tracks: Track[];
    // Shown between the search bar and the songs (an era's cover and title).
    header?: React.ReactNode;
}) {
    const [query, setQuery] = useState("");
    const shown = useSearchResults(tracks, query);
    const { view } = useView();

    const Songs = view === "grid" ? SongGrid : SongList;

    return (
        <>
            {/* Bleeds to the full width beside the sidebar */}
            <div className="sticky top-0 z-20 -mx-[calc(50cqw-50%)] flex items-center gap-2 bg-background/90 px-[calc(50cqw-50%)] pt-4 pb-3 backdrop-blur-md">
                <SidebarTrigger className="size-10 shrink-0 rounded-full text-muted-foreground" />
                <SearchField value={query} onChange={setQuery} />
                <ViewToggle />
            </div>
            {header}
            {shown.length > 0 ? (
                <Songs tracks={shown} />
            ) : (
                <p className="py-24 text-center text-sm text-muted-foreground">
                    No songs
                </p>
            )}
        </>
    );
}
