import type { EraRef } from "./era";

export type Track = {
    id: string;
    title: string;
    name: string;
    version: string | null;
    mainArtists: string[];
    featuredArtists: string[];
    artists: string[];
    artistLine: string;
    subtitle: string;
    era: EraRef;
    date: string | null;
    duration: string;
    durationSeconds: number;
    searchText: string;
    cover: string | null;
    stream: string;
    download: string;
};

export type ArtistOption = {
    name: string;
    count: number;
};

export type TrackList = {
    tracks: Track[];
    artists: ArtistOption[];
};
