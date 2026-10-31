import { SongList } from "@/components/song-list";
import { getTracks } from "@/lib/api";

export default async function Home() {
    const { tracks } = await getTracks();

    return (
        <main className="mx-auto w-full max-w-screen-2xl flex-1 px-4 py-6 md:px-6">
            <h1 className="sr-only">All songs</h1>
            {tracks.length > 0 ? (
                <SongList tracks={tracks} />
            ) : (
                <p className="py-24 text-center text-sm text-muted-foreground">
                    No songs
                </p>
            )}
        </main>
    );
}
