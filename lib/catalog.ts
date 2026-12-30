import { ERAS } from "@/lib/eras";
import { IMAGE_SIZES, sized } from "@/lib/image";
import type { Era, EraRef } from "@/models/era";
import type { Track } from "@/models/track";
import type { RawTrack } from "@/models/raw-track";

export const MEDIA_URL = "https://media.drizzy.lol";

export async function getTracks(): Promise<Track[]> {
    const res = await fetch(`${MEDIA_URL}/tracks.json`);
    if (!res.ok) throw new Error(`GET tracks.json failed: ${res.status}`);
    const { tracks }: { tracks: RawTrack[] } = await res.json();
    return tracks.map(toTrack).sort(byTitle);
}

export async function getEraCounts(): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    for (const { era } of await getTracks()) {
        counts[era.slug] = (counts[era.slug] ?? 0) + 1;
    }
    return counts;
}

export async function getEra(slug: string): Promise<Era | null> {
    const era = ERAS.find((era) => era.slug === slug);
    if (!era) return null;
    const tracks = (await getTracks())
        .filter((track) => track.era.slug === slug)
        .sort(
            (a, b) =>
                (a.date ?? "").localeCompare(b.date ?? "") || byTitle(a, b),
        );
    return { ...era, trackCount: tracks.length, tracks };
}

function byTitle(a: Track, b: Track): number {
    return a.title.localeCompare(b.title);
}

function albumEra(raw: RawTrack): EraRef {
    const slug = slugify(raw.album.replace(/ Era$/, ""));
    const era = ERAS.find((era) => era.slug === slug);
    if (!era) {
        throw new Error(
            `"${raw.title}" has an era that isn't in lib/eras.ts: "${raw.album}"`,
        );
    }
    return era;
}

function toTrack(raw: RawTrack): Track {
    const mainArtists = raw.main_artists;
    const featuredArtists = raw.featured_artists;
    const artistLine = joinNames(mainArtists);
    const audio = `${MEDIA_URL}/audio/${raw.audio_path}`;

    let title = raw.title;
    if (featuredArtists.length > 0) {
        title += ` (feat. ${joinNames(featuredArtists)})`;
    }
    if (raw.version) title += ` [${raw.version}]`;

    const subtitle = [
        mainArtists.length === 1 && mainArtists[0] === "Drake"
            ? null
            : artistLine,
        featuredArtists.length > 0
            ? `feat. ${joinNames(featuredArtists)}`
            : null,
    ]
        .filter(Boolean)
        .join(" · ");

    return {
        id: raw.id,
        title,
        name: raw.title,
        version: raw.version,
        mainArtists,
        featuredArtists,
        artistLine,
        subtitle,
        era: albumEra(raw),
        date: raw.date,
        duration: formatDuration(raw.duration_seconds),
        durationSeconds: raw.duration_seconds,
        cover: coverPattern(raw),
        stream: audio,
        // Each audio file in the bucket carries Content-Disposition: attachment with
        // the song's title, so the same URL saves the file under a readable name.
        download: audio,
    };
}

function coverPattern(raw: RawTrack): string {
    const pattern = `${MEDIA_URL}/covers/${raw.covers["512"].replace(/-512\.webp$/, "-{size}.webp")}`;
    for (const size of IMAGE_SIZES) {
        if (
            sized(pattern, size) !== `${MEDIA_URL}/covers/${raw.covers[size]}`
        ) {
            throw new Error(
                `Cover files for "${raw.title}" don't follow <name>-<size>.webp: ${JSON.stringify(raw.covers)}`,
            );
        }
    }
    return pattern;
}

// "A", "A & B", "A, B & C".
function joinNames(names: string[]): string {
    if (names.length <= 1) return names.join("");
    return `${names.slice(0, -1).join(", ")} & ${names.at(-1)}`;
}

function formatDuration(seconds: number): string {
    const whole = Math.floor(seconds);
    const rest = String(whole % 60).padStart(2, "0");
    return `${Math.floor(whole / 60)}:${rest}`;
}

function slugify(name: string): string {
    return name
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}
