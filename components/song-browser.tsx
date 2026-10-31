import { Suspense } from "react";
import { cookies } from "next/headers";
import { SearchableSongList } from "@/components/searchable-song-list";
import { parseView, VIEW_COOKIE } from "@/lib/view";
import type { Track } from "@/models/track";

// The saved view lives in a cookie so the server renders the right layout. Reading
// it is per-request data, so it sits in its own Suspense boundary: the rest of the
// page stays in the prerendered shell and the songs stream into the same response.
export function SongBrowser({ tracks }: { tracks: Track[] }) {
    return (
        <Suspense>
            <SavedViewSongList tracks={tracks} />
        </Suspense>
    );
}

async function SavedViewSongList({ tracks }: { tracks: Track[] }) {
    const cookieStore = await cookies();
    return (
        <SearchableSongList
            tracks={tracks}
            initialView={parseView(cookieStore.get(VIEW_COOKIE)?.value)}
        />
    );
}
