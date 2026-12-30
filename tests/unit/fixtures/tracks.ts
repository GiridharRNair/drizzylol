import type { RawTrack } from "@/models/raw-track";

function rawTrack(
    track: Partial<RawTrack> & Pick<RawTrack, "id" | "title">,
): RawTrack {
    return {
        version: null,
        main_artists: ["Drake"],
        featured_artists: [],
        album: "Loosies",
        date: "2020",
        covers: {
            "128": `${track.id}-128.webp`,
            "256": `${track.id}-256.webp`,
            "512": `${track.id}-512.webp`,
        },
        duration_seconds: 180,
        audio_path: `${track.id}.mp3`,
        ...track,
    };
}

export const rawTracks: RawTrack[] = [
    rawTrack({
        id: "northern-lights",
        title: "Northern Lights",
        album: "Views Era",
        date: "2016-04-29",
        duration_seconds: 59.9,
    }),
    rawTrack({
        id: "night-drive",
        title: "Night Drive",
        version: "V2",
        featured_artists: ["Marlo Finch", "Juno Bell", "Theo Park"],
        album: "Take Care Era",
        date: "2011-11",
        duration_seconds: 60,
    }),
    rawTrack({
        id: "closer-than-before",
        title: "Closer Than Before",
        featured_artists: ["Renée Vale"],
        album: "Certified Lover Boy Era",
        date: "2021-09-03",
    }),
    rawTrack({
        id: "gold-coast",
        title: "Gold Coast",
        main_artists: ["Drake", "Marlo Finch"],
        album: "More Life Era",
        date: "2017",
    }),
    rawTrack({
        id: "blue-room",
        title: "Blue Room",
        album: "Scorpion Era",
        date: "2018",
    }),
    rawTrack({
        id: "quiet-hours",
        title: "Quiet Hours",
        featured_artists: ["Scorpion Kid"],
    }),
    rawTrack({
        id: "scorpion-sting",
        title: "Scorpion Sting",
        main_artists: ["Marlo Finch"],
        featured_artists: ["Drake"],
    }),
    rawTrack({
        id: "cold-front",
        title: "Cold Front",
        album: "If You're Reading This It's Too Late Era",
        date: "2015-05",
    }),
    rawTrack({
        id: "basement-tape",
        title: "Basement Tape",
        album: "If You're Reading This It's Too Late Era",
        date: null,
    }),
    rawTrack({
        id: "dont-look-down",
        title: "Don't Look Down",
        album: "If You're Reading This It's Too Late Era",
        date: "2015",
    }),
    rawTrack({
        id: "second-wind",
        title: "Second Wind",
        album: "Nothing Was the Same Era",
        date: "2013",
    }),
    rawTrack({
        id: "first-light",
        title: "First Light",
        album: "Nothing Was The Same Era",
        date: "2013",
    }),
];

export const unknownEraTrack = rawTrack({
    id: "lost-tape",
    title: "Lost Tape",
    album: "Not a Real Era",
});

export const badCoverTrack = rawTrack({
    id: "wrong-cover",
    title: "Wrong Cover",
    covers: {
        "128": "wrong-cover-128.webp",
        "256": "a-different-song-256.webp",
        "512": "wrong-cover-512.webp",
    },
});
