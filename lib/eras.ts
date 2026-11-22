import type { EraRef } from "@/models/era";

// The eras in the sidebar, top to bottom. Adding one takes three things: an entry here,
// a page folder at app/era/<slug>/ and artwork at public/<slug>.webp. Its songs are the
// tracks.json songs whose album gives the same slug ("Thank Me Later Era" ->
// "thank-me-later"); songs from an album not listed here only appear under All songs.
export const ERAS: EraRef[] = [
    { name: "FOMO", slug: "fomo" },
    { name: "Iceman", slug: "iceman" },
    { name: "100 Gigs", slug: "100-gigs" },
    { name: "For All the Dogs", slug: "for-all-the-dogs" },
    { name: "Honestly, Nevermind", slug: "honestly-nevermind" },
    { name: "Certified Lover Boy", slug: "certified-lover-boy" },
    { name: "Scary Hours 2", slug: "scary-hours-2" },
    { name: "Dark Lane Demo Tapes", slug: "dark-lane-demo-tapes" },
    { name: "Scorpion", slug: "scorpion" },
    { name: "More Life", slug: "more-life" },
    { name: "Views", slug: "views" },
    {
        name: "If You're Reading This It's Too Late",
        slug: "if-youre-reading-this-its-too-late",
    },
    { name: "Nothing Was the Same", slug: "nothing-was-the-same" },
    { name: "Take Care", slug: "take-care" },
    { name: "Thank Me Later", slug: "thank-me-later" },
    { name: "So Far Gone", slug: "so-far-gone" },
    { name: "Comeback Season", slug: "comeback-season" },
    { name: "Room for Improvement", slug: "room-for-improvement" },
    { name: "Loosies", slug: "loosies" },
];
