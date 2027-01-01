import type { Metadata } from "next";
import { Suspense } from "react";
import { PlaylistView } from "@/components/playlist-view";
import { getTracks } from "@/lib/catalog";

export const metadata: Metadata = {
    title: "Playlist",
    // Playlists are only in people's browsers, so there is nothing here to find.
    robots: { index: false },
};

export default async function PlaylistsPage() {
    const catalog = await getTracks();

    return (
        <div className="mx-auto w-full max-w-screen-2xl flex-1 px-4 pb-10 md:px-6">
            <Suspense>
                <PlaylistView catalog={catalog} />
            </Suspense>
        </div>
    );
}
