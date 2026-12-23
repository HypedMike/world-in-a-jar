/** Traits shared by every animal. */
export interface AnimalTraits {
  /** Probability of reproducing when the species' breeding condition is met. */
  readonly birthRate: number;
  /** Typical number of turns an animal lives before it dies of old age. */
  readonly averageAge: number;
  /**
   * Each animal's death age is drawn from averageAge - deathRandomness to
   * averageAge + deathRandomness. 0 = every animal dies at exactly averageAge.
   */
  readonly deathRandomness: number;
}

/** A rabbit's breeding condition: it just moved. */
export type RabbitTraits = AnimalTraits;

export interface FoxTraits extends AnimalTraits {
  /** Energy gained by eating one prey. */
  readonly energyGain: number;
  /** A fox's breeding condition: it just moved and has at least this much energy. */
  readonly birthEnergy: number;
}

export interface SpeciesTraits {
  readonly rabbit: RabbitTraits;
  readonly fox: FoxTraits;
}
