import type { Track } from "./track";

export type EraRef = {
    name: string;
    slug: string;
};

export type EraSummary = EraRef & {
    trackCount: number;
    cover: string | null;
};

export type Era = EraSummary & {
    tracks: Track[];
};
