// scripts/open-refresh-pr.sh with a fake `gh` on PATH. The first scheduled refresh (23.11.2026) fetched new data, passed
// every check, pushed the branch, then died on "GitHub Actions is not permitted to create or approve pull requests":
// the checked data sat on an unknown branch behind a red run. Now the summary carries the way to open the PR.
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const SCRIPT = path.resolve(__dirname, "../../scripts/open-refresh-pr.sh");
const DENIED = "pull request create failed: GraphQL: GitHub Actions is not permitted to create or approve pull requests (createPullRequest)";

function run(gh: { out: string; code: number }) {
  const dir = mkdtempSync(path.join(tmpdir(), "sm-refresh-"));
  const fake = path.join(dir, "gh");
  writeFileSync(fake, `#!/usr/bin/env bash\necho "$*" > "${dir}/args"\necho ${JSON.stringify(gh.out)} >&2\nexit ${gh.code}\n`);
  chmodSync(fake, 0o755);
  writeFileSync(path.join(dir, "body.md"), "Fødevarestyrelsen published a new Smileydata.xml.\n");
  writeFileSync(path.join(dir, "summary.md"), "");
  const branch = "data-refresh/2026-11-23-45118104058";
  const r = spawnSync("bash", [SCRIPT], {
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${dir}:${process.env.PATH}`,
      BRANCH: branch,
      TITLE: "Update smiley data (2026-11-23)",
      BODY_FILE: path.join(dir, "body.md"),
      COMPARE_URL: `https://github.com/o/r/compare/main...${branch}?expand=1`,
      GITHUB_STEP_SUMMARY: path.join(dir, "summary.md"),
    },
  });
  return { ...r, summary: readFileSync(path.join(dir, "summary.md"), "utf8"), args: readFileSync(path.join(dir, "args"), "utf8") };
}

describe("open-refresh-pr.sh", () => {
  it("opens the PR against main from the refresh branch and succeeds", () => {
    const r = run({ out: "https://github.com/o/r/pull/30", code: 0 });
    expect(r.status).toBe(0);
    expect(r.args).toContain("pr create --base main --head data-refresh/2026-11-23-45118104058 --title Update smiley data (2026-11-23)");
    expect(r.summary).toContain("Opened the data PR");
  });

  it("when Actions may not open PRs: compare link, the setting to tick, the body, an error annotation, and a red run", () => {
    const r = run({ out: DENIED, code: 1 });
    expect(r.status).toBe(1);
    expect(r.summary).toContain("## The data PR was not opened");
    expect(r.summary).toContain("(https://github.com/o/r/compare/main...data-refresh/2026-11-23-45118104058?expand=1)");
    expect(r.summary).toContain('"Allow GitHub Actions to create and approve pull requests"');
    expect(r.summary).toContain("Fødevarestyrelsen published a new Smileydata.xml.");
    expect(r.summary).toContain(DENIED);
    expect(r.stdout).toMatch(/^::error title=Data PR not opened::New data is on data-refresh\/2026-11-23-45118104058 .*compare\/main\.\.\./m);
  });

  it("any other refusal still gives the compare link, without a wrong settings hint", () => {
    const r = run({ out: "HTTP 502: Bad Gateway", code: 1 });
    expect(r.status).toBe(1);
    expect(r.summary).toContain("compare/main...data-refresh/2026-11-23-45118104058");
    expect(r.summary).not.toContain("Workflow permissions");
  });
});
