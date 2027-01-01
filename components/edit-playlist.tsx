"use client";

import { useId, useRef, useState } from "react";
import { ChevronDownIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { PlaylistNameField } from "@/components/playlist-name-field";
import { RemovableSongs } from "@/components/removable-songs";
import {
    PanelHeading,
    SidePanel,
    SidePanelContent,
} from "@/components/side-panel";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DrawerTrigger } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePlaylistEdits } from "@/hooks/use-playlist-edits";
import { announceChange } from "@/hooks/use-playlists";
import type { Playlist } from "@/models/playlist";
import type { Track } from "@/models/track";

// Every change is saved right away.
export function EditPlaylistButton({
    playlist: { id, name },
    tracks,
    onDelete,
}: {
    playlist: Playlist;
    // The songs that are still on the site.
    tracks: Track[];
    onDelete: () => void;
}) {
    const isMobile = useIsMobile();
    const edits = usePlaylistEdits();
    const [open, setOpen] = useState(false);
    // The new name while it is being typed.
    const [draft, setDraft] = useState<string | null>(null);
    // Messages outside the panel can't be seen while it is open.
    const [unsaved, setUnsaved] = useState(false);
    const closeRef = useRef<HTMLButtonElement>(null);
    const songsId = useId();

    // An empty name is ignored. Returns whether everything is saved.
    function saveName(): boolean {
        const newName = draft?.trim();
        setDraft(null);
        if (!newName || newName === name) return !unsaved;
        const saved = edits.rename(id, newName);
        setUnsaved(!saved);
        return saved;
    }

    return (
        <SidePanel
            open={open}
            onOpenChange={(open) => {
                setOpen(open);
                if (!open) announceChange(saveName());
            }}
        >
            <DrawerTrigger
                render={
                    <Button
                        variant="ghost"
                        className="mt-3 -ml-3 size-11 rounded-full text-muted-foreground"
                    />
                }
                aria-label={`Edit ${name}`}
            >
                <PencilIcon className="size-5" />
            </DrawerTrigger>
            <SidePanelContent
                title="Edit playlist"
                // An X would look like it discards the changes.
                closeIcon={
                    isMobile ? (
                        <ChevronDownIcon className="size-6" />
                    ) : undefined
                }
                closeLabel="Close"
                closeRef={closeRef}
            >
                {unsaved && (
                    <p role="alert" className="text-destructive">
                        Couldn&apos;t save your playlists. Changes will be lost
                        when you reload the page.
                    </p>
                )}
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        // Also closes the keyboard on a phone.
                        event.currentTarget.querySelector("input")?.blur();
                    }}
                >
                    <PlaylistNameField
                        value={draft ?? name}
                        onChange={(event) => setDraft(event.target.value)}
                        onBlur={saveName}
                    />
                </form>
                {tracks.length > 0 ? (
                    <section>
                        <PanelHeading id={songsId}>Songs</PanelHeading>
                        <RemovableSongs
                            items={tracks}
                            trackOf={(track) => track}
                            from={name}
                            onReorder={(songs) =>
                                setUnsaved(!edits.reorder(id, songs))
                            }
                            onRemove={(song) =>
                                setUnsaved(!edits.removeSong(id, song))
                            }
                            onEmpty={() => closeRef.current?.focus()}
                            aria-labelledby={songsId}
                        />
                    </section>
                ) : (
                    <p className="text-muted-foreground">
                        This playlist has no songs.
                    </p>
                )}
                <DeleteButton
                    name={name}
                    onDelete={() => {
                        setOpen(false);
                        onDelete();
                    }}
                />
            </SidePanelContent>
        </SidePanel>
    );
}

function DeleteButton({
    name,
    onDelete,
}: {
    name: string;
    onDelete: () => void;
}) {
    return (
        <AlertDialog>
            <AlertDialogTrigger
                render={
                    <Button
                        variant="ghost"
                        className="-mx-2 h-11 gap-3 px-3 text-destructive hover:text-destructive aria-expanded:text-destructive"
                    />
                }
            >
                <Trash2Icon />
                Delete playlist
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle className="max-w-full wrap-break-word">
                        Delete {name}?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction variant="destructive" onClick={onDelete}>
                        Delete
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
