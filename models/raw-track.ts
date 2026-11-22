// One entry of tracks.json, as the bucket serves it.
export type RawTrack = {
    id: string;
    title: string;
    version: string | null;
    main_artists: string[];
    featured_artists: string[];
    album: string;
    date: string | null;
    covers: Record<"128" | "256" | "512", string>;
    duration_seconds: number;
    audio_path: string;
};
