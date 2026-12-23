import { describe, expect, it } from "vitest";

/** Every source file under src/lib (tests and util/ excluded), as text. */
const sources = import.meta.glob<string>(["../lib/**/*.{ts,tsx}", "!../lib/**/test/**", "!../lib/util/**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Files outside `folder` with a line matching `declaration`. */
function misplaced(folder: string, declaration: RegExp): string[] {
  return Object.entries(sources)
    .filter(([path, text]) => !path.includes(`/${folder}/`) && declaration.test(text))
    .map(([path]) => path);
}

// The folder rules in AGENTS.md.
describe("project conventions", () => {
  it("finds the sources", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(20);
  });

  it("declares interfaces and types only in interfaces/ folders", () => {
    expect(misplaced("interfaces", /^\s*(export )?(declare )?(interface \w|type \w+(<.*>)? =)/m)).toEqual([]);
  });

  it("declares constants and enums only in constants/ folders", () => {
    expect(misplaced("constants", /^(export )?(declare )?((const )?enum \w|const [A-Z][A-Z0-9_]+\b)/m)).toEqual([]);
  });
});
