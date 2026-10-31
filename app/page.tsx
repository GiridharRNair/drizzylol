import { SearchableSongList } from "@/components/searchable-song-list";
import { getTracks } from "@/lib/api";

export default async function Home() {
    const { tracks } = await getTracks();

    return (
        <main className="mx-auto w-full max-w-screen-2xl flex-1 px-4 pb-10 md:px-6">
            <h1 className="sr-only">All songs</h1>
            <SearchableSongList tracks={tracks} />
        </main>
    );
}
