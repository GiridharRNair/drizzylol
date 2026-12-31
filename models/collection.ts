import type { Track } from "./track";

// Songs that are played as a group, such as an era or all songs.
export type Collection = {
    // Unique across every kind of collection, such as "era:views".
    id: string;
    name: string;
    tracks: Track[];
};
