/** What `measureUserAgentSpecificMemory()` resolves to. */
export interface MemoryMeasurement {
  bytes: number;
  breakdown: readonly {
    bytes: number;
    attribution: readonly { url?: string; scope?: string }[];
    types: readonly string[];
  }[];
}

export type MeasureMemory = () => Promise<MemoryMeasurement>;
