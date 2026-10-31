import Image from "next/image";
import { DownloadIcon, MusicIcon } from "lucide-react";
import { Marquee } from "@/components/marquee";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Track } from "@/models/track";

type ViewProps = { tracks: Track[] };

// Columns follow the list's own width (container queries), not the window's, so the
// grid fits both the full-width home page and the narrower era pages.
export function SongGrid({ tracks }: ViewProps) {
    return (
        <div className="@container">
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 @md:grid-cols-3 @2xl:grid-cols-4 @4xl:grid-cols-5 @6xl:grid-cols-6 @7xl:grid-cols-7">
                {tracks.map((track) => (
                    <SongTile key={track.id} track={track} />
                ))}
            </ul>
        </div>
    );
}

export function SongList({ tracks }: ViewProps) {
    return (
        <ul className="-mx-2 flex flex-col">
            {tracks.map((track) => (
                <SongRow key={track.id} track={track} />
            ))}
        </ul>
    );
}

function SongTile({ track }: { track: Track }) {
    return (
        <li className="group/track min-w-0">
            <Cover
                src={track.cover}
                sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 50vw"
                className="aspect-square w-full rounded-md"
            />
            <div className="mt-2 flex items-start gap-1">
                <SongText track={track} />
                <DownloadLink track={track} />
            </div>
        </li>
    );
}

function SongRow({ track }: { track: Track }) {
    return (
        <li className="group/track flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-muted/50">
            <Cover
                src={track.cover}
                sizes="40px"
                className="size-10 shrink-0 rounded-sm"
            />
            <SongText track={track} />
            <span className="hidden w-12 text-sm text-muted-foreground tabular-nums md:block">
                {track.date?.slice(0, 4)}
            </span>
            <span className="hidden w-12 text-right text-sm text-muted-foreground tabular-nums sm:block">
                {track.duration}
            </span>
            <DownloadLink track={track} />
        </li>
    );
}

function Cover({
    src,
    sizes,
    className,
}: {
    src: string | null;
    sizes: string;
    className?: string;
}) {
    return (
        <div className={cn("relative overflow-hidden bg-muted", className)}>
            {src ? (
                <Image
                    src={src}
                    alt=""
                    fill
                    sizes={sizes}
                    className="object-cover"
                />
            ) : (
                <MusicIcon
                    className="absolute inset-0 m-auto size-1/3 max-h-10 max-w-10 text-muted-foreground/50"
                    strokeWidth={1}
                />
            )}
        </div>
    );
}

// Long names slide on hover (`group/track` on the tile or row) so they can be read in full.
function SongText({ track }: { track: Track }) {
    return (
        <div className="min-w-0 flex-1">
            <p className="text-sm">
                <Marquee>
                    {track.name}
                    {track.version && (
                        <span className="text-muted-foreground">
                            {" "}
                            [{track.version}]
                        </span>
                    )}
                </Marquee>
            </p>
            <p className="text-xs text-muted-foreground">
                <Marquee>{track.subtitle}</Marquee>
            </p>
        </div>
    );
}

function DownloadLink({ track }: { track: Track }) {
    return (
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
    );
}
