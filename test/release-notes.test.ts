import { describe, expect, it } from "vitest";
import { changelogSection } from "../scripts/release-notes.mjs";

const sample = `# Changelog

## [v0.2.0] - 2026-12-18

Second.

## [v0.1.0] - 2026-12-17

First.

### Added

- Habits
`;

describe("changelog section for a release tag", () => {
  it("returns only the matching version", () => {
    expect(changelogSection(sample, "v0.1.0")).toBe(
      ["## [v0.1.0] - 2026-12-17", "", "First.", "", "### Added", "", "- Habits"].join("\n") + "\n",
    );
  });

  it("fails when the tag has no section", () => {
    expect(() => changelogSection(sample, "v9.9.9")).toThrow("CHANGELOG.md has no section ## [v9.9.9]");
  });
});
