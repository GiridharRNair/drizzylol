import type { Track } from "./track";

export type EraRef = {
    name: string;
    slug: string;
};

export type Era = EraRef & {
    tracks: Track[];
};
