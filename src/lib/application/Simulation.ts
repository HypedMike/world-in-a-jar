import { Ecosystem } from "../ecosystem";
import type { Jar } from "../jar";
import { populateJar, type Scenario } from "../jar";
import type { Random, RandomFactory } from "../util/Random";
import type { PopulationSample } from "./interfaces/populationHistory";
import type { SimulationSettings } from "./interfaces/simulationSettings";
import type { SimulationOptions } from "./interfaces/simulationOptions";

/**
 * Use case: run a scenario tick by tick and record the population.
 * Same scenario + settings ⇒ identical run, every time.
 *
 * `jar` is changed in place on every tick (no copy per tick, which matters on
 * big jars): use `jar.clone()` or `jar.toSnapshot()` to keep a past state.
 */
export class Simulation {
  readonly scenario: Scenario;
  readonly settings: SimulationSettings;
  private readonly randomFactory: RandomFactory;
  private readonly keepHistory: boolean;
  jar!: Jar;
  ticks = 0;
  history: PopulationSample[] = [];
  private random!: Random;
  private readonly ecosystem: Ecosystem;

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
    this.ecosystem = new Ecosystem(settings.order);
    this.replay();
  }

  /** Back to the scenario's starting state, with the RNG reseeded. */
  replay(): void {
    this.random = this.randomFactory(this.scenario.seed);
    this.jar = populateJar(this.scenario, this.settings.traits, this.random); // draws death ages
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
