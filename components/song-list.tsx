"use client";

import { PauseIcon, PlayIcon } from "lucide-react";
import { usePlayer } from "@/components/player-provider";
import { Cover, SongText } from "@/components/song-details";
import { SongMenu } from "@/components/song-menu";
import { cn } from "@/lib/utils";
import type { Collection } from "@/models/collection";
import type { Track } from "@/models/track";

type ViewProps = {
    shown: Track[];
    collection: Collection;
};

const EAGER_COVERS = 7;

export function SongGrid({ shown, collection }: ViewProps) {
    return (
        <div className="@container">
            <ul className="grid grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-x-4 gap-y-6 [--cols:2] @md:[--cols:3] @2xl:[--cols:4] @4xl:[--cols:5] @6xl:[--cols:6] @7xl:[--cols:7]">
                {shown.map((track, i) => (
                    <SongTile
                        key={track.id}
                        track={track}
                        collection={collection}
                        eager={i < EAGER_COVERS}
                        highPriority={i === 0}
                    />
                ))}
            </ul>
        </div>
    );
}

export function SongList({ shown, collection }: ViewProps) {
    return (
        <ul className="-mx-2 flex flex-col">
            {shown.map((track, i) => (
                <SongRow
                    key={track.id}
                    track={track}
                    collection={collection}
                    eager={i < EAGER_COVERS}
                />
            ))}
        </ul>
    );
}

type ItemProps = {
    track: Track;
    collection: Collection;
    eager: boolean;
    highPriority?: boolean;
};

type PlayState = "playing" | "paused" | null;

function usePlayState(track: Track): PlayState {
    const player = usePlayer();
    if (player.track?.id !== track.id) return null;
    return player.playing ? "playing" : "paused";
}

function SongTile({ track, collection, eager, highPriority }: ItemProps) {
    const { play } = usePlayer();
    const state = usePlayState(track);

    return (
        <li className="group/track min-w-0">
            <button
                type="button"
                onClick={() => play(track, collection)}
                aria-label={`${state === "playing" ? "Pause" : "Play"} ${track.title}`}
                className="group/play block w-full rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
                <Cover
                    src={track.cover}
                    eager={eager}
                    highPriority={highPriority}
                    sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 50vw"
                    className="aspect-square w-full rounded-md"
                >
                    <PlayOverlay state={state} className="size-8" />
                </Cover>
            </button>
            <div className="mt-2 flex items-start gap-1">
                <SongText track={track} current={state !== null} />
                <SongMenu track={track} collection={collection} vertical />
            </div>
        </li>
    );
}

function SongRow({ track, collection, eager }: ItemProps) {
    const { play } = usePlayer();
    const state = usePlayState(track);

    return (
        <li
            className={cn(
                "group/track flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-muted/50",
                state && "bg-muted/60 hover:bg-muted/60",
            )}
        >
            <button
                type="button"
                onClick={() => play(track, collection)}
                aria-label={`${state === "playing" ? "Pause" : "Play"} ${track.title}`}
                className="group/play flex min-w-0 flex-1 items-center gap-3 rounded-sm text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
                <Cover
                    src={track.cover}
                    eager={eager}
                    sizes="40px"
                    className="size-10 shrink-0 rounded-sm"
                >
                    <PlayOverlay state={state} />
                </Cover>
                <SongText track={track} current={state !== null} />
                <span className="hidden w-12 text-sm text-muted-foreground tabular-nums md:block">
                    {track.date?.slice(0, 4)}
                </span>
                <span className="hidden w-12 text-right text-sm text-muted-foreground tabular-nums sm:block">
                    {track.duration}
                </span>
            </button>
            <SongMenu track={track} collection={collection} />
        </li>
    );
}

function PlayOverlay({
    state,
    className,
}: {
    state: PlayState;
    className?: string;
}) {
    const Icon = state === "playing" ? PauseIcon : PlayIcon;
    return (
        <div
            className={cn(
                "absolute inset-0 flex items-center justify-center bg-black/25 text-white transition-opacity",
                state
                    ? "opacity-100"
                    : "opacity-0 group-hover/play:opacity-100 group-focus-visible/play:opacity-100",
            )}
        >
            <Icon
                className={cn("size-4", className)}
                fill="currentColor"
                strokeWidth={0}
            />
        </div>
    );
}
