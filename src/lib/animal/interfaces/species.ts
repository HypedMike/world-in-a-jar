import { SPECIES } from "../constants/species";

/**
 * Every kind of animal that can live in the jar.
 * To add one: add it to constants/species.ts, write a subclass of Animal, give it traits in
 * Traits.ts and a case in AnimalFactory.
 */
export type Species = (typeof SPECIES)[number];
