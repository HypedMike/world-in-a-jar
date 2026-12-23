import type { AnimalState } from "../animal/interfaces/animalFactory";
import type { RandomFactory } from "../util/Random";
import { VisualizationType } from "./constants/scenario";
import type { Scenario } from "./interfaces/scenario";
import type { RandomScenarioOptions } from "./interfaces/scenarioGenerator";

/** Domain service: makes reproducible random starting states. */
export class ScenarioGenerator {
  private readonly randomFactory: RandomFactory;

  constructor(randomFactory: RandomFactory) {
    this.randomFactory = randomFactory;
  }

  random(o: RandomScenarioOptions): Scenario {
    // Its own stream (derived from the seed), separate from the run's.
    const random = this.randomFactory(o.seed ^ 0x9e3779b9);
    const cells: (AnimalState | null)[] = [];
    for (let i = 0; i < o.width * o.height; i++) {
      const r = random.next();
      if (r < o.foxDensity) cells.push({ species: "fox", energy: o.foxEnergy });
      else if (r < o.foxDensity + o.rabbitDensity)
        cells.push({ species: "rabbit" });
      else cells.push(null);
    }
    return {
      name: o.name,
      seed: o.seed,
      visualizationType: o.visualizationType ?? VisualizationType.DRAWING,
      snapshot: { width: o.width, height: o.height, cells },
    };
  }
}
