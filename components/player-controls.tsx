"use client";

import { PauseIcon, PlayIcon } from "lucide-react";
import { usePlayer } from "@/components/player-provider";
import type { Playback } from "@/hooks/use-playback";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";

export const LOAD_ERROR = "Couldn't play this song";

export function first(value: number | readonly number[]): number {
    return typeof value === "number" ? value : value[0];
}

export function PlayButton({
    className,
    iconClassName = "size-5",
    ...props
}: React.ComponentProps<typeof Button> & { iconClassName?: string }) {
    const { playing, toggle } = usePlayer();
    const Icon = playing ? PauseIcon : PlayIcon;
    return (
        <Button
            variant="ghost"
            size="icon-lg"
            className={cn("rounded-full", className)}
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            {...props}
        >
            <Icon
                className={iconClassName}
                fill="currentColor"
                strokeWidth={0}
            />
        </Button>
    );
}

export function SeekSlider({
    playback: { position, length, scrub, seek },
    className,
}: {
    playback: Playback;
    className?: string;
}) {
    return (
        <Slider
            className={className}
            aria-label="Seek"
            min={0}
            max={length || 1}
            step={0.1}
            value={[position]}
            getAriaValueText={(_, value) =>
                `${formatTime(value)} of ${formatTime(length)}`
            }
            disabled={!length}
            onValueChange={(value) => scrub(first(value))}
            onValueCommitted={(value) => seek(first(value))}
            // Inside the full-screen player, dragging this must not swipe the player away.
            data-base-ui-swipe-ignore=""
        />
    );
}
