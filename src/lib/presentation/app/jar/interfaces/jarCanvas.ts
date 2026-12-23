import type { VisualizationType } from "../../../../jar";
import type { JarView } from "../../../simulation/interfaces/jarCells";

export interface JarCanvasProps {
  /** Null until the simulation has sent its first frame. */
  view: JarView | null;
  visualization: VisualizationType;
}
