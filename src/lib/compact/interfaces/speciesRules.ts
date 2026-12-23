import type { Random } from "../../util/Random";
import type { CompactJar } from "../CompactJar";

/**
 * Flyweight: one object per species holds what every animal of that species
 * shares (its traits and its behaviour). The animal itself is only a cell
 * index into the CompactJar's arrays.
 */
export interface SpeciesRules {
  /**
   * The species' own turn for the animal in `cell`: move, eat, reproduce or
   * die. Age and old age are already handled by CompactEcosystem.
   */
  behave(jar: CompactJar, cell: number, random: Random): void;
}
