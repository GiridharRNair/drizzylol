"use client";

import { useState } from "react";
import { SearchField, useSearchResults } from "@/components/search-field";
import { SongGrid, SongList } from "@/components/song-list";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useView, ViewToggle } from "@/components/view-toggle";
import type { View } from "@/lib/view";
import type { Track } from "@/models/track";

export function SearchableSongList({
    tracks,
    initialView,
    header,
}: {
    tracks: Track[];
    initialView: View;
    header?: React.ReactNode;
}) {
    const [query, setQuery] = useState("");
    const shown = useSearchResults(tracks, query);
    const [view, setView] = useView(initialView);

    const Songs = view === "grid" ? SongGrid : SongList;

    return (
        <>
            {/* Bleeds to the full width beside the sidebar (cqw: the layout's container; the
                page content is capped), with the bleed added back as padding so the search
                stays aligned with the songs. */}
            <div className="sticky top-0 z-20 -mx-[calc(50cqw-50%)] flex items-center gap-2 bg-background/90 px-[calc(50cqw-50%)] pt-4 pb-3 backdrop-blur-md">
                {/* The sidebar's only toggle: collapses it to icons on desktop, opens it on phones. */}
                <SidebarTrigger className="size-10 shrink-0 rounded-full text-muted-foreground" />
                <SearchField value={query} onChange={setQuery} />
                <ViewToggle view={view} onChange={setView} />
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
