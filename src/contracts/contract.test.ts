import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ContractDumpSchema,
  ensureZodJitless,
} from "./companionSchemas";
import fixtureDump from "./__fixtures__/companion_contract_dump.json";

describe("Contract Test Python <-> Zod (jitless)", () => {
  it("validates the checked-in companion_contract_dump.json snapshot", () => {
    ensureZodJitless();
    const parsed = ContractDumpSchema.parse(fixtureDump);

    expect(parsed.health.status).toBe("ok");
    expect(parsed.projects.projects.length).toBeGreaterThanOrEqual(2);
    expect(parsed.episode_detail.plans.length).toBe(2);

    const unicodePlan = parsed.episode_detail.plans[0];
    expect(unicodePlan?.flow_rush_rel_path).toContain("\u2026");
    expect(unicodePlan?.flow_rush_media_url).toContain("%E2%80%A6");

    const cutPlan = parsed.episode_detail.plans[1];
    expect(cutPlan?.statut_sync).toBe("COUPE");
    expect(cutPlan?.is_cut).toBe(true);
    expect(parsed.episode_detail.qc_lipsync_is_blocking).toBe(false);
    expect(parsed.bible.read_only).toBe(true);
  });

  it("executes live python -m companion.contract_dump when Hub companion is present locally", () => {
    ensureZodJitless();
    const hubRoot =
      process.env.STUDIO_COMPANION_HUB_ROOT ||
      path.resolve(process.cwd(), "..", "..", "Antigravity_Hub", "Pilotage_Videos");
    const scriptPath = path.join(hubRoot, "companion", "contract_dump.py");

    if (!fs.existsSync(scriptPath)) {
      return;
    }

    const stdout = execFileSync("python", ["-m", "companion.contract_dump"], {
      cwd: hubRoot,
      encoding: "utf-8",
    });
    const liveDump: unknown = JSON.parse(stdout);
    const parsedLive = ContractDumpSchema.parse(liveDump);

    expect(parsedLive).toEqual(ContractDumpSchema.parse(fixtureDump));
  });
});
