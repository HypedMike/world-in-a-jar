import type { Species } from "../../animal/interfaces/species";

/** Value object: how many animals of each species are in the jar. */
export type Population = Readonly<Record<Species, number>>;
