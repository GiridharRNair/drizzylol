import type { Track } from "@/models/track";

// Search matches whole words, not loose characters: every word typed must match the
// start of a word in the name, version, artists or era, or a whole word with one typo
// (for words of five or more letters). Fuzzy character matching made "carti" hit
// "Certified" and "lose" hit "Closer", so short queries returned half the library.
const FIELD_WEIGHTS = { name: 4, artists: 3, version: 2, era: 1 } as const;
type Field = keyof typeof FIELD_WEIGHTS;
const FIELDS = Object.keys(FIELD_WEIGHTS) as Field[];

function words(text: string): string[] {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replace(/['’]/g, "")
        .split(/[^\p{L}\p{N}]+/u)
        .filter(Boolean);
}

// Optimal string alignment distance, capped: a swapped pair of letters counts as one edit.
function withinOneEdit(a: string, b: string): boolean {
    if (Math.abs(a.length - b.length) > 1) return false;
    const d = Array.from({ length: a.length + 1 }, (_, i) =>
        Array.from({ length: b.length + 1 }, (_, j) =>
            i === 0 ? j : j === 0 ? i : 0,
        ),
    );
    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            d[i][j] = Math.min(
                d[i - 1][j] + 1,
                d[i][j - 1] + 1,
                d[i - 1][j - 1] + cost,
            );
            if (
                i > 1 &&
                j > 1 &&
                a[i - 1] === b[j - 2] &&
                a[i - 2] === b[j - 1]
            ) {
                d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
            }
        }
    }
    return d[a.length][b.length] <= 1;
}

// 3 = the whole word, 2 = the start of a word, 1 = the whole word with one typo.
// A typo against the start of a longer word ("carti" vs "certi|fied") is too loose.
function wordScore(term: string, word: string): number {
    if (word === term) return 3;
    if (word.startsWith(term)) return 2;
    if (term.length >= 5 && withinOneEdit(term, word)) return 1;
    return 0;
}

// `name` rather than `title`: the API's title already repeats the features and version.
export function createSearch(tracks: Track[]): (query: string) => Track[] {
    const indexed = tracks.map((track) => ({
        track,
        fields: {
            name: words(track.name),
            artists: words(
                [...track.mainArtists, ...track.featuredArtists].join(" "),
            ),
            version: words(track.version ?? ""),
            era: words(track.era.name),
        } satisfies Record<Field, string[]>,
    }));

    return (query) => {
        const terms = words(query);
        if (terms.length === 0) return tracks;
        const scored = [];
        for (const { track, fields } of indexed) {
            let total = 0;
            const allMatch = terms.every((term) => {
                let best = 0;
                for (const field of FIELDS) {
                    for (const word of fields[field]) {
                        best = Math.max(
                            best,
                            wordScore(term, word) * FIELD_WEIGHTS[field],
                        );
                    }
                }
                total += best;
                return best > 0;
            });
            if (allMatch) scored.push({ track, total });
        }
        return scored
            .sort(
                (a, b) =>
                    b.total - a.total ||
                    a.track.name.localeCompare(b.track.name),
            )
            .map((s) => s.track);
    };
}
