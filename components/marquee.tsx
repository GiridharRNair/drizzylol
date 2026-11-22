"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

const SPEED_PX_PER_SECOND = 40;
// Share of each pass spent moving; the rest is the pause at either end (see `marquee` in globals.css).
const MOVING_SHARE = 0.7;
// Keeps a short overflow from flicking back and forth.
const MIN_DURATION_SECONDS = 3;

type MarqueeProps = {
    children: React.ReactNode;
    // Scroll whenever the text overflows (e.g. the playing song); otherwise only while
    // its `group/track` is hovered or focused.
    always?: boolean;
};

// Measured once and on resize, so a parent should change `key` when the text changes.
export function Marquee({ children, always = false }: MarqueeProps) {
    const outerRef = useRef<HTMLSpanElement>(null);
    const textRef = useRef<HTMLSpanElement>(null);
    const [shift, setShift] = useState(0);

    useEffect(() => {
        const outer = outerRef.current;
        const text = textRef.current;
        if (!outer || !text) return;
        // Fractional widths, not scrollWidth: scrollWidth rounds, so a line cut off by
        // under a pixel or two still shows an ellipsis but would never scroll.
        const measure = () => {
            // A fresh range each time: a kept one collapses to nothing when React moves the
            // song in the DOM (search reorders results), and would then measure 0px.
            const range = document.createRange();
            range.selectNodeContents(text);
            const overflow =
                range.getBoundingClientRect().width -
                outer.getBoundingClientRect().width;
            setShift(overflow > 0.01 ? Math.ceil(overflow) : 0);
        };
        // The observer's first callback, after layout, is the initial measurement. Measuring
        // now instead would force a layout per song, and per skipped tile (tile-deferred).
        const observer = new ResizeObserver(measure);
        observer.observe(outer);
        if (document.fonts.status !== "loaded")
            document.fonts.ready.then(measure);
        return () => observer.disconnect();
    }, []);

    const overflowing = shift > 0;
    const style = overflowing
        ? ({
              "--marquee-shift": `-${shift}px`,
              "--marquee-duration": `${Math.max(MIN_DURATION_SECONDS, shift / SPEED_PX_PER_SECOND / MOVING_SHARE)}s`,
          } as CSSProperties)
        : undefined;

    return (
        <span ref={outerRef} className="block overflow-hidden">
            <span
                ref={textRef}
                style={style}
                className={cn(
                    "block truncate",
                    overflowing &&
                        (always
                            ? "marquee-run"
                            : "group-hover/track:marquee-run group-focus-within/track:marquee-run"),
                )}
            >
                {children}
            </span>
        </span>
    );
}
