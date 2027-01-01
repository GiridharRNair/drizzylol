"use client";

import {
    PauseIcon,
    PlayIcon,
    Repeat1Icon,
    RepeatIcon,
    ShuffleIcon,
    SkipBackIcon,
    SkipForwardIcon,
    type LucideIcon,
} from "lucide-react";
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

type ControlProps = React.ComponentProps<typeof Button> & {
    iconClassName?: string;
};

export function PlayButton({
    className,
    iconClassName = "size-5",
    ...props
}: ControlProps) {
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

// Shows that a button is on without relying on its color alone.
function ActiveDot(props: React.ComponentProps<"span">) {
    return (
        <span
            className="absolute bottom-1 size-1 rounded-full bg-current"
            {...props}
        />
    );
}

export function ShuffleButton({
    className,
    iconClassName = "size-4",
    ...props
}: ControlProps) {
    const { shuffled, toggleShuffle } = usePlayer();
    return (
        <Button
            variant="ghost"
            size="icon-lg"
            className={cn(
                "relative rounded-full hover:bg-transparent",
                shuffled && "text-primary hover:text-primary",
                className,
            )}
            onClick={toggleShuffle}
            aria-label="Shuffle"
            aria-pressed={shuffled}
            {...props}
        >
            <ShuffleIcon className={iconClassName} />
            {shuffled && <ActiveDot data-slot="shuffle-dot" />}
        </Button>
    );
}

export function RepeatButton({
    className,
    iconClassName = "size-4",
    ...props
}: ControlProps) {
    const { repeat, cycleRepeat } = usePlayer();
    const Icon = repeat === "one" ? Repeat1Icon : RepeatIcon;
    return (
        <Button
            variant="ghost"
            size="icon-lg"
            className={cn(
                "relative rounded-full hover:bg-transparent",
                repeat !== "off" && "text-primary hover:text-primary",
                className,
            )}
            onClick={cycleRepeat}
            aria-label={`Repeat: ${repeat}`}
            {...props}
        >
            <Icon className={iconClassName} />
            {repeat !== "off" && <ActiveDot data-slot="repeat-dot" />}
        </Button>
    );
}

export function PreviousButton(props: ControlProps) {
    const { previous } = usePlayer();
    return (
        <SkipButton
            icon={SkipBackIcon}
            onClick={previous}
            aria-label="Previous"
            {...props}
        />
    );
}

export function NextButton(props: ControlProps) {
    const { hasNext, next } = usePlayer();
    return (
        <SkipButton
            icon={SkipForwardIcon}
            onClick={next}
            disabled={!hasNext}
            aria-label="Next"
            {...props}
        />
    );
}

function SkipButton({
    icon: Icon,
    className,
    iconClassName = "size-4",
    ...props
}: ControlProps & { icon: LucideIcon }) {
    return (
        <Button
            variant="ghost"
            size="icon-lg"
            focusableWhenDisabled
            className={cn(
                "rounded-full aria-disabled:opacity-50 aria-disabled:hover:bg-transparent",
                className,
            )}
            {...props}
        >
            <Icon className={iconClassName} fill="currentColor" />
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
