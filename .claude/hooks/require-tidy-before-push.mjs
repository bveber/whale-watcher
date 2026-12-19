#!/usr/bin/env node
// PreToolUse hook (Bash): before Claude runs `git push`, require a tidy review
// of the commits being pushed. The tidy skill records the reviewed HEAD in
// .git/claude-tidy-reviewed; a push of any other HEAD is stopped with
// instructions to run the skill first.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8"));
const command = input.tool_input?.command ?? "";

// `git push`, also inside a chain (`git commit … && git push`) or as `git -C dir push`.
if (!/(^|[;&|(]\s*)git\s+(-C\s+\S+\s+)?push\b/.test(command)) process.exit(0);

const git = (...args) => execFileSync("git", args, { cwd: input.cwd, encoding: "utf8" }).trim();

let head;
let reviewed = "";
try {
  head = git("rev-parse", "HEAD");
  reviewed = readFileSync(git("rev-parse", "--git-path", "claude-tidy-reviewed"), "utf8").trim();
} catch {
  // No repo or no marker yet: fall through to the check.
}
if (head && reviewed === head) process.exit(0);

console.log(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason:
        "This project tidies code before every push. Run the `tidy` skill on the commits being pushed " +
        "(it commits any fixes and records the reviewed HEAD), then run the same push again.",
    },
  }),
);
