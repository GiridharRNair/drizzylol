"use client";

import { useState } from "react";
import { SearchField } from "@/components/search-field";
import { useSearchResults } from "@/hooks/use-search-results";
import { SongGrid, SongList } from "@/components/song-list";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useView } from "@/components/view-provider";
import { ViewToggle } from "@/components/view-toggle";
import type { Collection } from "@/models/collection";

export function SearchableSongList({
    collection,
    header,
    whenEmpty = "No songs",
}: {
    collection: Collection;
    header?: React.ReactNode;
    whenEmpty?: string;
}) {
    const [query, setQuery] = useState("");
    const shown = useSearchResults(collection.tracks, query);
    const { view } = useView();

    const Songs = view === "grid" ? SongGrid : SongList;

    return (
        <>
            <div className="sticky top-0 z-20 -mx-[calc(50cqw-50%)] flex items-center gap-2 bg-background/90 px-[calc(50cqw-50%)] pt-4 pb-3 backdrop-blur-md">
                <SidebarTrigger className="size-10 shrink-0 rounded-full text-muted-foreground md:hidden" />
                <SearchField value={query} onChange={setQuery} />
                <ViewToggle />
            </div>
            {header}
            {shown.length > 0 ? (
                <Songs shown={shown} collection={collection} />
            ) : (
                <p className="py-24 text-center text-sm text-muted-foreground">
                    {collection.tracks.length > 0 ? "No songs" : whenEmpty}
                </p>
            )}
        </>
    );
}
