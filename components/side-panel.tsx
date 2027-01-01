"use client";

import type { RefObject } from "react";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerTitle,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";

// A drawer at the side of the screen, or over all of it on a phone.
export function SidePanel(
    props: Omit<React.ComponentProps<typeof Drawer>, "swipeDirection">,
) {
    const isMobile = useIsMobile();
    return <Drawer swipeDirection={isMobile ? "down" : "right"} {...props} />;
}

export function SidePanelContent({
    title,
    closeIcon = <XIcon className="size-5" />,
    closeLabel,
    closeRef,
    children,
}: {
    title: string;
    closeIcon?: React.ReactNode;
    closeLabel: string;
    closeRef: RefObject<HTMLButtonElement | null>;
    children: React.ReactNode;
}) {
    return (
        <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-height:100dvh] data-[swipe-axis=y]:[--drawer-content-max-height:none] data-[swipe-direction=down]:rounded-none data-[swipe-direction=down]:border-t-0">
            <div className="flex items-center justify-between pt-2 pr-3.5 pl-6">
                <DrawerTitle className="text-xl">{title}</DrawerTitle>
                <DrawerClose
                    ref={closeRef}
                    render={
                        <Button
                            variant="ghost"
                            className="size-11 rounded-full"
                        />
                    }
                    aria-label={closeLabel}
                >
                    {closeIcon}
                </DrawerClose>
            </div>
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                {children}
            </div>
        </DrawerContent>
    );
}

export function PanelHeading({
    id,
    children,
}: {
    id: string;
    children: React.ReactNode;
}) {
    return (
        <h3 id={id} className="mb-2 text-sm text-muted-foreground">
            {children}
        </h3>
    );
}
