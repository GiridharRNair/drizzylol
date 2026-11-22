import type { Track } from "./track";

export type EraRef = {
    name: string;
    slug: string;
};

export type EraSummary = EraRef & {
    trackCount: number;
};

export type Era = EraSummary & {
    tracks: Track[];
};
