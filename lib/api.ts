import type { Era, EraSummary } from "@/models/era";
import type { TrackList } from "@/models/track";

export const API_URL = "https://api.drizzy.lol";

export async function getEras(): Promise<EraSummary[]> {
    "use cache";
    const res = await fetch(`${API_URL}/eras`);
    if (!res.ok) throw new Error(`GET /eras failed: ${res.status}`);
    return res.json();
}

export async function getEra(slug: string): Promise<Era | null> {
    "use cache";
    const res = await fetch(`${API_URL}/eras/${encodeURIComponent(slug)}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GET /eras/${slug} failed: ${res.status}`);
    return res.json();
}

export async function getTracks(): Promise<TrackList> {
    "use cache";
    const res = await fetch(`${API_URL}/tracks`);
    if (!res.ok) throw new Error(`GET /tracks failed: ${res.status}`);
    return res.json();
}
