export type Playlist = {
    id: string;
    name: string;
    // In playing order, each at most once. Some may no longer be on the site.
    songIds: string[];
};
