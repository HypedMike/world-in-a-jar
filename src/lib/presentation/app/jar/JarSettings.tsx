import { SPECIES } from "../../../animal";
import { withAverageAge, withDeathRandomness, withRabbitBirthRate } from "../../../application";
import type { UpdateOrder } from "../../../ecosystem";
import { NumberField } from "../controls/NumberField";
import { OrderOptions } from "../controls/OrderOptions";
import { RangeField } from "../controls/RangeField";
import { StartSelect } from "./StartSelect";
import type { JarSettingsProps } from "./interfaces/jarSettings";
import { SIMULATION_THREADS, SIMULATION_THREAD_LABELS } from "../../simulation/constants/simulationThreads";
import type { SimulationThread } from "../../simulation/interfaces/simulationThread";
import { SIMULATION_MODELS, SIMULATION_MODEL_LABELS } from "../../simulation/constants/simulationModels";
import type { SimulationModel } from "../../simulation/interfaces/simulationModel";

/** The jar's starting state and rules. Holds no state: every change goes to the parent. */
export function JarSettings({
  scenarios,
  settings,
  onSettingsChange,
  thread,
  onThreadChange,
  model,
  onModelChange,
  onStartChange,
}: JarSettingsProps) {
  return (
    <div className="controls">
      <label>
        Starting state
        <StartSelect scenarios={scenarios} onChange={onStartChange} />
      </label>
      <RangeField
        label="Rabbit birth chance"
        value={settings.traits.rabbit.birthRate}
        min={0}
        max={1}
        step={0.01}
        digits={2}
        onCommit={(v) => onSettingsChange(withRabbitBirthRate(settings, v))}
        hint="Changing it replays the same start with the new rule."
      />

      <div className="row">
        {SPECIES.map((species) => (
          <NumberField
            key={species}
            label={`${capitalize(species)} average age (ticks)`}
            value={settings.traits[species].averageAge}
            min={1}
            step={1}
            whole
            onCommit={(v) => onSettingsChange(withAverageAge(settings, species, v))}
          />
        ))}
      </div>

      {/* One control for every species: they all share the same randomness. */}
      <NumberField
        label="Death randomness (± ticks, all animals)"
        value={settings.traits.rabbit.deathRandomness}
        min={0}
        step={1}
        whole
        onCommit={(v) => onSettingsChange(withDeathRandomness(settings, v))}
        hint="Each animal dies of old age at its average age, give or take up to this many ticks."
      />

      <label>
        Update order
        <select
          value={settings.order}
          onChange={(e) => onSettingsChange({ ...settings, order: e.target.value as UpdateOrder })}
        >
          <OrderOptions />
        </select>
      </label>

      <label>
        Run the simulation on
        <select value={thread} onChange={(e) => onThreadChange(e.target.value as SimulationThread)}>
          {SIMULATION_THREADS.map((t) => (
            <option key={t} value={t}>
              {SIMULATION_THREAD_LABELS[t]}
            </option>
          ))}
        </select>
        <small>
          Changing it replays the same start. On the page thread, slow ticks freeze the controls.
        </small>
      </label>

      <label>
        Model
        <select value={model} onChange={(e) => onModelChange(e.target.value as SimulationModel)}>
          {SIMULATION_MODELS.map((m) => (
            <option key={m} value={m}>
              {SIMULATION_MODEL_LABELS[m]}
            </option>
          ))}
        </select>
        <small>
          Both give exactly the same run. Compare their speed and memory in the Monitor tab.
        </small>
      </label>
    </div>
  );
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
