import { createSearch } from "@/lib/search";
import type { Track } from "@/models/track";
import { useDeferredValue, useMemo } from "react";

export function useSearchResults(tracks: Track[], query: string): Track[] {
    const search = useMemo(() => createSearch(tracks), [tracks]);
    const deferredQuery = useDeferredValue(query);
    return useMemo(() => search(deferredQuery), [search, deferredQuery]);
}
