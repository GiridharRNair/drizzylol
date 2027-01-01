"use client";

import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { GripVerticalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SCROLL_EDGE_PX = 48;
const MAX_SCROLL_PX_PER_SECOND = 900;
const ROW = "-mx-2 flex items-center rounded-md py-1.5 pl-2";

type Props<T> = {
    items: T[];
    nameOf: (item: T) => string;
    onReorder: (items: T[]) => void;
    children: (item: T, index: number) => React.ReactNode;
    // A last row that always stays last.
    pinned?: React.ReactNode;
    "aria-labelledby": string;
};

type Drag = {
    id: string;
    to: number;
    height: number;
};

type Grab = {
    row: HTMLElement;
    scroller: Element;
    pointerId: number;
    startY: number;
    pointerY: number;
    // How far below the top of the row the pointer took hold of it.
    rowOffset: number;
};

function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}

function scrollerOf(element: Element): Element {
    let parent = element.parentElement;
    while (parent && !/auto|scroll/.test(getComputedStyle(parent).overflowY))
        parent = parent.parentElement;
    return parent ?? document.documentElement;
}

// Where the pointer puts the row. Rows are compared by their place in the layout, which
// doesn't change while they slide aside.
function locate(list: HTMLElement, { row, pointerY, rowOffset }: Grab) {
    const rows = Array.from(
        list.querySelectorAll<HTMLElement>(":scope > :not([data-pinned])"),
    );
    const from = rows.indexOf(row);
    const height = row.offsetHeight;
    const last = rows[rows.length - 1];
    const top = clamp(
        pointerY - rowOffset - list.getBoundingClientRect().top,
        0,
        last.offsetTop + last.offsetHeight - height,
    );
    const to = rows.filter((other, i) => {
        if (other === row) return false;
        const otherTop = other.offsetTop - (i > from ? height : 0);
        return otherTop + other.offsetHeight / 2 <= top;
    }).length;
    return { to, shift: top - row.offsetTop };
}

// From -1 (up) to 1 (down), when the pointer is near an edge and the list goes on past it.
// Also limited by how far the pointer has moved, so pressing a handle that is already near
// an edge doesn't scroll.
function scrollSpeed(
    list: HTMLElement,
    { scroller, startY, pointerY }: Grab,
): number {
    const view = scroller.getBoundingClientRect();
    const top = Math.max(view.top, 0);
    const bottom = Math.min(view.bottom, window.innerHeight);
    const { top: listTop, bottom: listBottom } = list.getBoundingClientRect();
    const up = Math.min(
        top + SCROLL_EDGE_PX - pointerY,
        startY - pointerY,
        top - listTop,
    );
    const down = Math.min(
        pointerY - (bottom - SCROLL_EDGE_PX),
        pointerY - startY,
        listBottom - bottom,
    );
    return (
        (clamp(down, 0, SCROLL_EDGE_PX) - clamp(up, 0, SCROLL_EDGE_PX)) /
        SCROLL_EDGE_PX
    );
}

// A list whose items are moved by dragging their handle, or with the arrow keys on it.
export function ReorderableList<T extends { id: string }>({
    items,
    nameOf,
    onReorder,
    children,
    pinned,
    "aria-labelledby": labelledBy,
}: Props<T>) {
    const hintId = useId();
    const listRef = useRef<HTMLOListElement>(null);
    const grabRef = useRef<Grab | null>(null);
    const [drag, setDrag] = useState<Drag | null>(null);
    const [announcement, setAnnouncement] = useState("");
    const dragging = drag !== null;
    // Items can come and go during a drag, such as when a queued song starts playing.
    const from = items.findIndex((item) => item.id === drag?.id);

    function release() {
        if (grabRef.current) grabRef.current.row.style.translate = "";
        grabRef.current = null;
        setDrag(null);
    }

    function move(index: number, to: number, row: Element) {
        if (to === index || to < 0 || to >= items.length) return;
        const item = items[index];
        setAnnouncement(
            `${nameOf(item)} moved to position ${to + 1} of ${items.length}`,
        );
        flushSync(() =>
            onReorder(items.toSpliced(index, 1).toSpliced(to, 0, item)),
        );
        row.scrollIntoView({ block: "nearest" });
    }

    // Runs every frame, because the row also has to keep up with scrolling and with items
    // that come and go while the pointer is still.
    useEffect(() => {
        if (!dragging) return;
        let last = performance.now();
        let frame = requestAnimationFrame(function step(now) {
            const list = listRef.current;
            const grab = grabRef.current;
            if (!list || !grab?.row.isConnected) return release();
            const seconds = Math.max(0, now - last) / 1000;
            last = now;
            grab.scroller.scrollTop +=
                scrollSpeed(list, grab) * MAX_SCROLL_PX_PER_SECOND * seconds;
            const { to, shift } = locate(list, grab);
            grab.row.style.translate = `0 ${shift}px`;
            setDrag((drag) =>
                drag && drag.to !== to ? { ...drag, to } : drag,
            );
            frame = requestAnimationFrame(step);
        });
        // Before anything else sees it, so Escape doesn't also close the drawer.
        function onKeyDown(event: KeyboardEvent) {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            release();
        }
        // Otherwise letting go while still moving counts as a fling, and the browser ignores
        // taps until that is over. React can't do this, as its touchmove listener is passive.
        function onTouchMove(event: TouchEvent) {
            event.preventDefault();
        }
        window.addEventListener("keydown", onKeyDown, { capture: true });
        window.addEventListener("touchmove", onTouchMove, { passive: false });
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("keydown", onKeyDown, { capture: true });
            window.removeEventListener("touchmove", onTouchMove);
        };
    }, [dragging]);

    function shiftOf(index: number): number {
        if (!drag || from === -1) return 0;
        if (index > from && index <= drag.to) return -drag.height;
        if (index < from && index >= drag.to) return drag.height;
        return 0;
    }

    return (
        <div className="relative">
            <ol
                ref={listRef}
                aria-labelledby={labelledBy}
                className="relative -my-1.5"
            >
                {items.map((item, i) => (
                    <li
                        key={item.id}
                        style={
                            dragging && i !== from
                                ? { translate: `0 ${shiftOf(i)}px` }
                                : undefined
                        }
                        className={cn(
                            ROW,
                            dragging &&
                                (i === from
                                    ? "relative z-10 bg-muted shadow-lg"
                                    : "transition-[translate] motion-reduce:transition-none"),
                        )}
                    >
                        {children(item, i)}
                        <Button
                            variant="ghost"
                            className="size-10 cursor-grab touch-none rounded-full text-muted-foreground active:cursor-grabbing"
                            aria-label={`Move ${nameOf(item)}`}
                            aria-describedby={hintId}
                            // Dragging it shouldn't swipe the drawer it's in away.
                            data-base-ui-swipe-ignore=""
                            onPointerDown={(event) => {
                                const row = event.currentTarget.closest("li");
                                if (event.button !== 0) return;
                                if (!row || grabRef.current) return;
                                event.currentTarget.setPointerCapture(
                                    event.pointerId,
                                );
                                grabRef.current = {
                                    row,
                                    scroller: scrollerOf(row),
                                    pointerId: event.pointerId,
                                    startY: event.clientY,
                                    pointerY: event.clientY,
                                    rowOffset:
                                        event.clientY -
                                        row.getBoundingClientRect().top,
                                };
                                setDrag({
                                    id: item.id,
                                    to: i,
                                    height: row.offsetHeight,
                                });
                            }}
                            onPointerMove={(event) => {
                                const grab = grabRef.current;
                                if (grab?.pointerId === event.pointerId)
                                    grab.pointerY = event.clientY;
                            }}
                            onPointerUp={(event) => {
                                const list = listRef.current;
                                const grab = grabRef.current;
                                if (
                                    !list ||
                                    grab?.pointerId !== event.pointerId
                                )
                                    return;
                                grab.pointerY = event.clientY;
                                const { to } = locate(list, grab);
                                release();
                                move(i, to, grab.row);
                            }}
                            onLostPointerCapture={(event) => {
                                if (
                                    grabRef.current?.pointerId ===
                                    event.pointerId
                                )
                                    release();
                            }}
                            onKeyDown={(event) => {
                                const row = event.currentTarget.closest("li");
                                const step =
                                    event.key === "ArrowUp"
                                        ? -1
                                        : event.key === "ArrowDown"
                                          ? 1
                                          : 0;
                                if (!row || !step) return;
                                event.preventDefault();
                                if (!dragging) move(i, i + step, row);
                            }}
                        >
                            <GripVerticalIcon />
                        </Button>
                    </li>
                ))}
                {pinned && (
                    <li data-pinned="" className={cn(ROW, "pr-2")}>
                        {pinned}
                    </li>
                )}
            </ol>
            <p id={hintId} className="sr-only">
                Drag, or press the up and down arrow keys, to move
            </p>
            <p role="status" className="sr-only">
                {announcement}
            </p>
        </div>
    );
}
