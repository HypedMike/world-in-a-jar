import { CompactEcosystem, CompactJar } from "../compact";
import type { Scenario } from "../jar";
import type { Random, RandomFactory } from "../util/Random";
import type { PopulationSample } from "./interfaces/populationHistory";
import type { SimulationSettings } from "./interfaces/simulationSettings";
import type { SimulationOptions } from "./interfaces/simulationOptions";

/**
 * The same use case as `Simulation`, run on the compact model (typed arrays,
 * no object per animal) instead of the object model. With the same scenario
 * and settings it records the same history as `Simulation`.
 */
export class CompactSimulation {
  readonly scenario: Scenario;
  readonly settings: SimulationSettings;
  private readonly randomFactory: RandomFactory;
  private readonly keepHistory: boolean;
  jar!: CompactJar;
  ticks = 0;
  history: PopulationSample[] = [];
  private random!: Random;
  private readonly ecosystem: CompactEcosystem;

  constructor(
    scenario: Scenario,
    settings: SimulationSettings,
    randomFactory: RandomFactory,
    options: SimulationOptions = {},
  ) {
    this.scenario = scenario;
    this.settings = settings;
    this.randomFactory = randomFactory;
    this.keepHistory = options.keepHistory ?? true;
    this.ecosystem = new CompactEcosystem(settings.order, settings.traits);
    this.replay();
  }

  /** Back to the scenario's starting state, with the RNG reseeded. */
  replay(): void {
    this.random = this.randomFactory(this.scenario.seed);
    this.jar = CompactJar.fromSnapshot(this.scenario.snapshot, this.settings.traits, this.random); // draws death ages
    this.ticks = 0;
    this.history = [{ tick: 0, ...this.jar.population() }];
  }

  tick(): void {
    this.ecosystem.advance(this.jar, this.random);
    this.ticks++;
    const sample = { tick: this.ticks, ...this.jar.population() };
    if (this.keepHistory) this.history.push(sample);
    else this.history[0] = sample;
  }

  runFor(ticks: number): this {
    for (let i = 0; i < ticks; i++) this.tick();
    return this;
  }
}
