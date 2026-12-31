import { SearchableSongList } from "@/components/searchable-song-list";
import { getTracks } from "@/lib/catalog";

export default async function Home() {
    const tracks = await getTracks();

    return (
        <div className="mx-auto w-full max-w-screen-2xl flex-1 px-4 pb-10 md:px-6">
            <h1 className="sr-only">All songs</h1>
            <SearchableSongList
                collection={{ id: "all-songs", name: "All songs", tracks }}
            />
        </div>
    );
}
