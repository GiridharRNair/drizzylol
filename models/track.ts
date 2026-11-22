import type { EraRef } from "./era";

export type Track = {
    id: string;
    title: string;
    name: string;
    version: string | null;
    mainArtists: string[];
    featuredArtists: string[];
    artistLine: string;
    subtitle: string;
    era: EraRef;
    date: string | null;
    duration: string;
    durationSeconds: number;
    cover: string;
    stream: string;
    download: string;
};
