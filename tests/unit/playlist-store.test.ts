import { beforeEach, describe, expect, test, vi } from "vitest";
import { createPlaylistStore } from "@/lib/playlist-store";
import { blockStorage, stubStorage } from "./fixtures/fake-storage";

const GYM = { id: "gym", name: "Gym", songIds: ["a", "b"] };

function saved(...playlists: unknown[]) {
    return JSON.stringify({ version: 1, playlists });
}

// A new store reads what is saved, as a new tab or a reload does.
function reload() {
    return createPlaylistStore().get();
}

beforeEach(() => void stubStorage());

describe("changes", () => {
    test("playlists are kept after a reload, in the order they were made", () => {
        const store = createPlaylistStore();
        const gym = store.create("Gym");
        const late = store.create("Late night", ["a"]);

        expect(gym.saved).toBe(true);
        expect(gym.playlist).toMatchObject({ name: "Gym", songIds: [] });
        expect(late.playlist.id).not.toBe(gym.playlist.id);
        expect(reload()).toEqual([gym.playlist, late.playlist]);
    });

    test("songs are added last, and only once", () => {
        stubStorage(saved(GYM));
        const store = createPlaylistStore();
        expect(store.addSong("gym", "c")).toBe(true);
        store.addSong("gym", "a");
        expect(reload()).toEqual([{ ...GYM, songIds: ["a", "b", "c"] }]);
    });

    test("a playlist can be renamed", () => {
        const late = { ...GYM, id: "late" };
        stubStorage(saved(GYM, late));
        expect(createPlaylistStore().rename("gym", "Leg day")).toBe(true);
        expect(reload()).toEqual([{ ...GYM, name: "Leg day" }, late]);
    });

    test("a song can be removed, and put back where it was", () => {
        const abc = { ...GYM, songIds: ["a", "b", "c"] };
        stubStorage(saved(abc));
        const store = createPlaylistStore();
        expect(store.removeSong("gym", "b")).toBe(true);
        expect(reload()).toEqual([{ ...GYM, songIds: ["a", "c"] }]);
        store.addSong("gym", "b", 1);
        expect(reload()).toEqual([abc]);
    });

    test("songs can be reordered around ones that aren't shown", () => {
        stubStorage(saved({ ...GYM, songIds: ["gone", "a", "b", "new", "c"] }));
        const store = createPlaylistStore();
        expect(store.reorder("gym", ["c", "a", "b"])).toBe(true);
        expect(reload()[0].songIds).toEqual(["gone", "c", "a", "new", "b"]);
        // One of them was just removed in another tab.
        store.reorder("gym", ["b", "removed", "a", "c"]);
        expect(reload()[0].songIds).toEqual(["gone", "b", "a", "new", "c"]);
    });

    test("only the chosen playlist is removed", () => {
        const late = { ...GYM, id: "late" };
        stubStorage(saved(GYM, late));
        expect(createPlaylistStore().remove("gym")).toBe(true);
        expect(reload()).toEqual([late]);
    });

    test("listeners are told about changes until they stop listening", () => {
        const store = createPlaylistStore();
        const listener = vi.fn();
        const stop = store.subscribe(listener);
        store.create("Gym");
        expect(listener).toHaveBeenCalledTimes(1);
        stop();
        store.create("Late night");
        expect(listener).toHaveBeenCalledTimes(1);
    });

    // React renders forever if this is a new array every time.
    test("the playlists are the same array until something changes", () => {
        stubStorage(saved(GYM));
        const store = createPlaylistStore();
        expect(store.get()).toBe(store.get());
    });
});

describe("two tabs", () => {
    test("don't overwrite each other's changes", () => {
        stubStorage(saved(GYM));
        const [one, two] = [createPlaylistStore(), createPlaylistStore()];
        // Both have read the playlists before either changes them.
        one.get();
        two.get();

        one.addSong("gym", "c");
        const { playlist } = two.create("Chill");
        one.rename("gym", "Leg day");
        two.reorder("gym", ["b", "a"]);
        const expected = [
            { ...GYM, name: "Leg day", songIds: ["b", "a", "c"] },
            playlist,
        ];
        expect(reload()).toEqual(expected);
        expect(two.get()).toEqual(expected);
    });

    test("show each other's changes after a refresh", () => {
        const [one, two] = [createPlaylistStore(), createPlaylistStore()];
        two.get();
        const { playlist } = one.create("Gym");
        expect(two.get()).toEqual([]);
        two.refresh();
        expect(two.get()).toEqual([playlist]);
    });
});

describe("storage that can't be used", () => {
    test("playlists still work until a reload when it is blocked", () => {
        blockStorage();
        const store = createPlaylistStore();
        expect(store.get()).toEqual([]);
        const gym = store.create("Gym");
        expect(gym.saved).toBe(false);
        expect(store.addSong(gym.playlist.id, "a")).toBe(false);
        expect(store.get()).toEqual([{ ...gym.playlist, songIds: ["a"] }]);
        expect(reload()).toEqual([]);
    });

    test("changes made while it is full aren't lost by the next one", () => {
        const storage = stubStorage(saved(GYM));
        const store = createPlaylistStore();
        storage.fill();
        expect(store.addSong("gym", "c")).toBe(false);
        // Another tab's change can't undo it either.
        store.refresh();
        expect(store.addSong("gym", "d")).toBe(false);
        const expected = [{ ...GYM, songIds: ["a", "b", "c", "d"] }];
        expect(store.get()).toEqual(expected);
        expect(reload()).toEqual([GYM]);

        storage.empty();
        expect(store.addSong("gym", "e")).toBe(true);
        expect(reload()[0].songIds).toEqual(["a", "b", "c", "d", "e"]);
    });

    test.each([
        ["not JSON", "{playlists"],
        ["null", "null"],
        ["a list", "[]"],
        ["no playlists", '{"version":1}'],
        ["playlists that aren't a list", '{"version":1,"playlists":{}}'],
    ])("invalid data is replaced: %s", (_, text) => {
        stubStorage(text);
        const store = createPlaylistStore();
        expect(store.get()).toEqual([]);
        const { playlist, saved } = store.create("Gym");
        expect(saved).toBe(true);
        expect(reload()).toEqual([playlist]);
    });

    test("valid playlists are kept when others are invalid", () => {
        stubStorage(
            saved(
                null,
                "Gym",
                { id: "no-songs", name: "No songs" },
                { ...GYM, id: 1 },
                { ...GYM, songIds: [1] },
                GYM,
            ),
        );
        expect(reload()).toEqual([GYM]);
    });

    test("playlists saved by a newer version of the site aren't overwritten", () => {
        const text = JSON.stringify({ version: 2, lists: { gym: ["a"] } });
        const storage = stubStorage(text);
        const store = createPlaylistStore();
        expect(store.get()).toEqual([]);
        expect(store.create("Gym").saved).toBe(false);
        expect(store.get()).toHaveLength(1);
        expect(storage.text()).toBe(text);
    });
});
