import { Marquee } from "@/components/marquee";
import { Cover } from "@/components/song-details";
import { Button } from "@/components/ui/button";
import { DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import type { Track } from "@/models/track";

// The parts shared by the drawers that act on a song.
export function SongDrawerHeader({
    track,
    title,
    description,
}: {
    track: Track;
    title: React.ReactNode;
    description: React.ReactNode;
}) {
    return (
        <div className="flex items-center gap-3 border-b px-6 pt-3 pb-4">
            <Cover
                src={track.cover}
                sizes="48px"
                eager
                className="size-12 shrink-0 rounded-sm"
            />
            <div className="min-w-0 flex-1">
                <DrawerTitle>
                    <Marquee always>{title}</Marquee>
                </DrawerTitle>
                <DrawerDescription>
                    <Marquee always>{description}</Marquee>
                </DrawerDescription>
            </div>
        </div>
    );
}

export function SongDrawerActions({ children }: { children: React.ReactNode }) {
    return (
        <div className="min-h-0 overflow-y-auto px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {children}
        </div>
    );
}

export function SongDrawerAction({
    className,
    ...props
}: React.ComponentProps<typeof Button>) {
    return (
        <Button
            variant="ghost"
            className={cn(
                "h-12 w-full justify-start gap-4 px-3 text-base [&_svg:not([class*='size-'])]:size-5",
                className,
            )}
            {...props}
        />
    );
}
