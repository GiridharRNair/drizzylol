import { Suspense } from "react";
import { cookies } from "next/headers";
import { SearchableSongList } from "@/components/searchable-song-list";
import { parseView, VIEW_COOKIE } from "@/lib/view";
import type { Track } from "@/models/track";

type SongBrowserProps = {
    tracks: Track[];
    // Shown between the search bar and the songs (an era's cover and title).
    header?: React.ReactNode;
};

// The saved view lives in a cookie so the server renders the right layout. Reading
// it is per-request data, so it sits in its own Suspense boundary: the rest of the
// page stays in the prerendered shell and the songs stream into the same response.
// The fallback holds the search bar's space and shows the header, so the header is
// prerendered too and nothing shifts when the songs arrive.
export function SongBrowser({ tracks, header }: SongBrowserProps) {
    return (
        <Suspense
            fallback={
                <>
                    <div aria-hidden className="h-17" />
                    {header}
                </>
            }
        >
            <SavedViewSongList tracks={tracks} header={header} />
        </Suspense>
    );
}

async function SavedViewSongList({ tracks, header }: SongBrowserProps) {
    const cookieStore = await cookies();
    return (
        <SearchableSongList
            tracks={tracks}
            header={header}
            initialView={parseView(cookieStore.get(VIEW_COOKIE)?.value)}
        />
    );
}
