import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Only reviewed literal commands are accepted. Extending cohorts requires a
// separate code review of the registry, selector, workflow guards and tests.
// No event-controlled string is ever interpreted as a shell argument.
const plans = new Map([
  ["skillmvp:write-registered-microsoft-batch14", "batch-14"],
]);

export function selectRegisteredWriterCohort(event, env) {
  assert.equal(env.GITHUB_EVENT_NAME, "issue_comment");
  assert.equal(env.GITHUB_REPOSITORY, "diegosalazaru/SkillMVP");
  assert.equal(env.GITHUB_REPOSITORY_ID, "1140024159");
  assert.equal(env.GITHUB_REF, "refs/heads/main");
  assert.equal(env.GITHUB_ACTOR_ID, "67016611");
  assert(env.GITHUB_ACTOR && env.GITHUB_TRIGGERING_ACTOR === env.GITHUB_ACTOR);
  assert.equal(env.GITHUB_RUN_ATTEMPT, "1");
  assert.match(env.GITHUB_RUN_ID ?? "", /^[0-9]+$/);
  assert.match(env.GITHUB_SHA ?? "", /^[a-f0-9]{40}$/);
  assert.equal(event.action, "created");
  assert.equal(event.repository.id, 1140024159);
  assert.equal(event.repository.full_name, "diegosalazaru/SkillMVP");
  assert.equal(event.repository.default_branch, "main");
  assert.equal(event.issue.number, 135);
  assert.equal(event.issue.id, 5525909266);
  assert.equal(event.issue.state, "open");
  assert(!Object.hasOwn(event.issue, "pull_request"));
  assert.equal(event.sender.type, "User");
  assert.equal(event.sender.id, 67016611);
  assert.equal(event.comment.user.type, "User");
  assert.equal(event.comment.user.id, 67016611);
  const cohort = plans.get(event.comment.body);
  assert(cohort, "Unauthorized registered writer command");
  return cohort;
}

assert.equal(process.argv.length, 2, "No command-line parameters allowed");
const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
console.log(selectRegisteredWriterCohort(event, process.env));
