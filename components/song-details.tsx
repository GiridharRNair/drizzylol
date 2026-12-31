"use client";

import Image from "next/image";
import { MusicIcon } from "lucide-react";
import { Marquee } from "@/components/marquee";
import { cn } from "@/lib/utils";
import type { Track } from "@/models/track";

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
                    // Async decoding can paint a cover late, flashing grey while scrolling on iOS.
                    decoding="sync"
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

export function SongName({ track }: { track: Track }) {
    return (
        <>
            {track.name}
            {track.version && (
                <span className="text-muted-foreground">
                    {" "}
                    [{track.version}]
                </span>
            )}
        </>
    );
}

export function SongText({
    track,
    current,
}: {
    track: Track;
    current: boolean;
}) {
    return (
        <div className="min-w-0 flex-1">
            <p className="text-sm">
                <Marquee always={current}>
                    <SongName track={track} />
                </Marquee>
            </p>
            <p className="text-xs text-muted-foreground">
                <Marquee always={current}>{track.subtitle}</Marquee>
            </p>
        </div>
    );
}
