"use client";

import { PauseIcon, PlayIcon } from "lucide-react";
import { ShuffleButton } from "@/components/player-controls";
import { usePlayer } from "@/components/player-provider";
import { Button } from "@/components/ui/button";
import type { Collection } from "@/models/collection";

export function CollectionButtons({ collection }: { collection: Collection }) {
    const player = usePlayer();
    const current = player.collection?.id === collection.id;
    const playing = current && player.playing;
    const PlayPauseIcon = playing ? PauseIcon : PlayIcon;

    function playOrPause() {
        // Resuming after the last song has ended would only repeat that song.
        const finished = player.isLast && player.audioRef.current?.ended;
        if (current && !finished) player.toggle();
        else player.playAll(collection);
    }

    return (
        <div className="mt-3 flex gap-2">
            <Button
                className="size-11 rounded-full"
                onClick={playOrPause}
                aria-label={`${playing ? "Pause" : "Play"} ${collection.name}`}
            >
                <PlayPauseIcon
                    className="size-5"
                    fill="currentColor"
                    strokeWidth={0}
                />
            </Button>
            <ShuffleButton className="size-11" iconClassName="size-5" />
        </div>
    );
}
