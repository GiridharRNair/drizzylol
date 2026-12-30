import { vi } from "vitest";
import type { RawTrack } from "@/models/raw-track";

// Makes lib/catalog.ts read these tracks instead of the live tracks.json.
export function stubCatalog(tracks: RawTrack[]) {
    vi.stubGlobal("fetch", async () => Response.json({ tracks }));
}
