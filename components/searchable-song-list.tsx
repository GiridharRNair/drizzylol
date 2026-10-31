"use client";

import { useState } from "react";
import { SearchField, useSearchResults } from "@/components/search-field";
import { SongList } from "@/components/song-list";
import type { Track } from "@/models/track";

export function SearchableSongList({ tracks }: { tracks: Track[] }) {
    const [query, setQuery] = useState("");
    const shown = useSearchResults(tracks, query);

    return (
        <>
            <div className="sticky top-0 z-20 bg-background/90 pt-4 pb-3 backdrop-blur-md">
                <SearchField value={query} onChange={setQuery} />
            </div>
            {shown.length > 0 ? (
                <SongList tracks={shown} />
            ) : (
                <p className="py-24 text-center text-sm text-muted-foreground">
                    No songs
                </p>
            )}
        </>
    );
}
