"use client";

import { useState } from "react";
import { SearchField, useSearchResults } from "@/components/search-field";
import { SongGrid, SongList } from "@/components/song-list";
import { useView, ViewToggle } from "@/components/view-toggle";
import type { View } from "@/lib/view";
import type { Track } from "@/models/track";

export function SearchableSongList({
    tracks,
    initialView,
}: {
    tracks: Track[];
    initialView: View;
}) {
    const [query, setQuery] = useState("");
    const shown = useSearchResults(tracks, query);
    const [view, setView] = useView(initialView);

    const Songs = view === "grid" ? SongGrid : SongList;

    return (
        <>
            {/* Bleeds to the full window width (the page content is capped), with the
                bleed added back as padding so the search stays aligned with the songs. */}
            <div className="sticky top-0 z-20 -mx-[calc(50vw-50%)] flex items-center gap-2 bg-background/90 px-[calc(50vw-50%)] pt-4 pb-3 backdrop-blur-md">
                <SearchField value={query} onChange={setQuery} />
                <ViewToggle view={view} onChange={setView} />
            </div>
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
