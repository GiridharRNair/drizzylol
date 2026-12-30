import type { Collection } from "./collection";

export type EraRef = {
    name: string;
    slug: string;
};

export type Era = EraRef & Collection;
