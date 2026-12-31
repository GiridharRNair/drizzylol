import { expect, test } from "vitest";
import { shuffle } from "@/lib/shuffle";

test("keeps every item once and leaves the original alone", () => {
    const items = Array.from({ length: 50 }, (_, i) => i);
    const original = [...items];

    const shuffled = shuffle(items);

    expect(items).toEqual(original);
    expect(shuffled).not.toEqual(original);
    expect(shuffled.toSorted((a, b) => a - b)).toEqual(original);
});

test("every order is about equally likely", () => {
    const RUNS = 6000;
    const counts: Record<string, number> = {};
    for (let run = 0; run < RUNS; run++) {
        const order = shuffle(["a", "b", "c"]).join("");
        counts[order] = (counts[order] ?? 0) + 1;
    }

    // Three items have six orders. Chance alone stays well within 20% of even.
    expect(Object.keys(counts)).toHaveLength(6);
    for (const count of Object.values(counts)) {
        expect(count).toBeGreaterThan((RUNS / 6) * 0.8);
        expect(count).toBeLessThan((RUNS / 6) * 1.2);
    }
});

test("handles lists too short to reorder", () => {
    expect(shuffle([])).toEqual([]);
    expect(shuffle(["only"])).toEqual(["only"]);
});
