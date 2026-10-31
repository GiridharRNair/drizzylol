import Image from "next/image";
import { DownloadIcon, MusicIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { Track } from "@/models/track";

export function SongList({ tracks }: { tracks: Track[] }) {
    return (
        <ul className="-mx-2 flex flex-col">
            {tracks.map((track) => (
                <SongRow key={track.id} track={track} />
            ))}
        </ul>
    );
}

function SongRow({ track }: { track: Track }) {
    return (
        <li className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-muted/50">
            <div className="relative size-10 shrink-0 overflow-hidden rounded-sm bg-muted">
                {track.cover ? (
                    <Image
                        src={track.cover}
                        alt=""
                        fill
                        sizes="40px"
                        className="object-cover"
                    />
                ) : (
                    <MusicIcon
                        className="m-auto size-full p-2.5 text-muted-foreground/50"
                        strokeWidth={1}
                    />
                )}
            </div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm">
                    {track.name}
                    {track.version && (
                        <span className="text-muted-foreground">
                            {" "}
                            [{track.version}]
                        </span>
                    )}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                    {track.subtitle}
                </p>
            </div>
            <span className="hidden w-12 text-sm text-muted-foreground tabular-nums md:block">
                {track.date?.slice(0, 4)}
            </span>
            <span className="hidden w-12 text-right text-sm text-muted-foreground tabular-nums sm:block">
                {track.duration}
            </span>
            <a
                href={track.download}
                download
                aria-label={`Download ${track.title}`}
                className={buttonVariants({
                    variant: "ghost",
                    size: "icon-sm",
                    className: "text-muted-foreground",
                })}
            >
                <DownloadIcon />
            </a>
        </li>
    );
}
