import { ScenarioGenerator, VisualizationType, type Scenario } from "../../../jar";
import { mulberry32 } from "../../../util/Mulberry32";
import { JarTextFormat } from "../../../jar/JarTextFormat";

const generator = new ScenarioGenerator(mulberry32);

/**
 * Built-in, read-only starting states. Each is fully determined by its seed.
 * The app opens on the first one: big enough that both species normally survive
 * the first crash, which they rarely do in the 40x40 Town jar.
 */
export const PRESET_SCENARIOS: readonly Scenario[] = [
  generator.random({
    name: "Region jar (120x120)",
    width: 120,
    height: 120,
    seed: 42,
    rabbitDensity: 0.2,
    foxDensity: 0.04,
    foxEnergy: 6,
  }),
  generator.random({
    name: "Town jar (40x40, many foxes)",
    width: 40,
    height: 40,
    seed: 7,
    rabbitDensity: 0.3,
    foxDensity: 0.1,
    foxEnergy: 6,
  }),
  generator.random({
    name: "City jar (80x80)",
    width: 80,
    height: 80,
    seed: 42,
    rabbitDensity: 0.2,
    foxDensity: 0.04,
    foxEnergy: 6,
  }),
  generator.random({
    name: "State jar (180x180)",
    width: 180,
    height: 180,
    seed: 82,
    rabbitDensity: 0.2,
    foxDensity: 0.04,
    foxEnergy: 6,
  }),
  generator.random({
    name: "World jar (1000x1000)",
    width: 1000,
    height: 1000,
    seed: 42,
    rabbitDensity: 0.2,
    foxDensity: 0.04,
    foxEnergy: 6,
    visualizationType: VisualizationType.PIXELS,
  }),
  // The hand-worked example (docs/hand-worked-update.md): one row, forced moves.
  {
    name: "Hand-worked example (3x1)",
    seed: 0,
    snapshot: JarTextFormat.parse([".r3"]),
    visualizationType: VisualizationType.DRAWING,
  },
];
