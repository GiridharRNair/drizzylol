"use client";

import Image from "next/image";
import { DownloadIcon, MusicIcon, PauseIcon, PlayIcon } from "lucide-react";
import { Marquee } from "@/components/marquee";
import { usePlayer } from "@/components/player-provider";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Track } from "@/models/track";

type ViewProps = { tracks: Track[] };

// Covers in the first row of the widest grid (seven columns) load eagerly, since one of
// them is the page's Largest Contentful Paint. On narrower layouts that is still within
// the first few rows; everything further down stays lazy.
const EAGER_COVERS = 7;

// Tiles after the first four rows of the widest grid skip rendering until scrolled near.
const DEFER_TILES_FROM = 28;

// Columns follow the list's own width (container queries), not the window's, so the
// grid fits both the full-width home page and the narrower era pages.
export function SongGrid({ tracks }: ViewProps) {
    return (
        <div className="@container">
            <ul className="grid grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-x-4 gap-y-6 [--cols:2] @md:[--cols:3] @2xl:[--cols:4] @4xl:[--cols:5] @6xl:[--cols:6] @7xl:[--cols:7]">
                {tracks.map((track, i) => (
                    <SongTile
                        key={track.id}
                        track={track}
                        eager={i < EAGER_COVERS}
                        highPriority={i === 0}
                        deferred={i >= DEFER_TILES_FROM}
                    />
                ))}
            </ul>
        </div>
    );
}

export function SongList({ tracks }: ViewProps) {
    return (
        <ul className="-mx-2 flex flex-col">
            {tracks.map((track, i) => (
                <SongRow
                    key={track.id}
                    track={track}
                    eager={i < EAGER_COVERS}
                />
            ))}
        </ul>
    );
}

type ItemProps = {
    track: Track;
    eager: boolean;
    highPriority?: boolean;
    deferred?: boolean;
};

type PlayState = "playing" | "paused" | null;

// Whether this is the player's song, and if so whether it's playing.
function usePlayState(track: Track): PlayState {
    const player = usePlayer();
    if (player.track?.id !== track.id) return null;
    return player.playing ? "playing" : "paused";
}

function SongTile({ track, eager, highPriority, deferred }: ItemProps) {
    const { play } = usePlayer();
    const state = usePlayState(track);

    return (
        <li className={cn("group/track min-w-0", deferred && "tile-deferred")}>
            <button
                type="button"
                onClick={() => play(track)}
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
                <DownloadLink track={track} />
            </div>
        </li>
    );
}

function SongRow({ track, eager }: ItemProps) {
    const { play } = usePlayer();
    const state = usePlayState(track);

    return (
        <li
            className={cn(
                "group/track flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-muted/50",
                state && "bg-muted/60 hover:bg-muted/60",
            )}
        >
            {/* The whole row except the download link plays, so it's an easy target on phones. */}
            <button
                type="button"
                onClick={() => play(track)}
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
            <DownloadLink track={track} />
        </li>
    );
}

export function Cover({
    src,
    sizes,
    eager,
    highPriority,
    className,
    children,
}: {
    src: string | null;
    sizes: string;
    eager: boolean;
    // The likely Largest Contentful Paint; keep to one or two images per page.
    highPriority?: boolean;
    className?: string;
    children?: React.ReactNode;
}) {
    return (
        <div className={cn("relative overflow-hidden bg-muted", className)}>
            {src ? (
                <Image
                    src={src}
                    alt=""
                    fill
                    sizes={sizes}
                    loading={eager ? "eager" : "lazy"}
                    fetchPriority={highPriority ? "high" : undefined}
                    className="object-cover"
                />
            ) : (
                <MusicIcon
                    className="absolute inset-0 m-auto size-1/3 max-h-10 max-w-10 text-muted-foreground/50"
                    strokeWidth={1}
                />
            )}
            {children}
        </div>
    );
}

// Shown on hover, and always on the current song so it's clear which one is playing.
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

// Long names slide on hover (`group/track` on the tile or row), and always for the current
// song, so they can be read in full (phones have no hover).
function SongText({ track, current }: { track: Track; current: boolean }) {
    return (
        <div className="min-w-0 flex-1">
            <p className="text-sm">
                <Marquee always={current}>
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
                <Marquee always={current}>{track.subtitle}</Marquee>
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
