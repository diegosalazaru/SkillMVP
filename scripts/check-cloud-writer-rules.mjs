import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Input is the paginated, slurped JSON returned by the public active-branch
// rules endpoint. It does NOT prove that applicable rulesets have no bypass
// actors. The runbook requires a separate administrator verification.
function assertWriterRules(pages) {
  assert(Array.isArray(pages) && pages.length > 0 && pages.every(Array.isArray),
    "Expected paginated active main rules");
  const rules = pages.flat();
  assert(rules.every(rule => rule && typeof rule === "object" && typeof rule.type === "string"),
    "Malformed active main rule");

  assert(rules.some(rule => {
    const p = rule.parameters;
    return rule.type === "pull_request" && p &&
      Number.isInteger(p.required_approving_review_count) &&
      p.required_approving_review_count >= 1 &&
      p.dismiss_stale_reviews_on_push === true &&
      p.require_last_push_approval === true;
  }), "Main must require an independent approving review, dismiss stale approvals, and require last-push approval in an active PR rule");
  assert(rules.some(rule => rule.type === "non_fast_forward"), "Main must disallow force pushes");
  assert(rules.some(rule => rule.type === "deletion"), "Main must disallow deletion");

  const checks = rules.filter(rule => rule.type === "required_status_checks").flatMap(rule => {
    assert(Array.isArray(rule.parameters?.required_status_checks), "Malformed required main status checks");
    return rule.parameters.required_status_checks;
  });
  for (const [context, integrationId] of [["validate", 15368], ["classify-pr", 15368], ["Vercel", 8329]]) {
    assert(checks.some(check => check && check.context === context && check.integration_id === integrationId),
      "Missing required main status check: " + context);
  }
}

function selfTest() {
  const review = { type: "pull_request", parameters: {
    required_approving_review_count: 1, dismiss_stale_reviews_on_push: true, require_last_push_approval: true
  }};
  const protections = [{ type: "deletion" }, { type: "non_fast_forward" }, {
    type: "required_status_checks", parameters: { required_status_checks: [
      { context: "validate", integration_id: 15368 },
      { context: "classify-pr", integration_id: 15368 },
      { context: "Vercel", integration_id: 8329 }
    ]}
  }];
  assert.doesNotThrow(() => assertWriterRules([[review], protections]));
  assert.doesNotThrow(() => assertWriterRules([[{ ...review, parameters: {
    ...review.parameters, required_approving_review_count: 2
  } }, ...protections]]));
  for (const [key, badValues] of [
    ["required_approving_review_count", [undefined, null, 0, "1", 1.5]],
    ["dismiss_stale_reviews_on_push", [undefined, false, "true"]],
    ["require_last_push_approval", [undefined, false, "true"]]
  ]) {
    for (const value of badValues) {
      const bad = { ...review, parameters: { ...review.parameters, [key]: value } };
      assert.throws(() => assertWriterRules([[bad, ...protections]]), /approving review/);
    }
  }
  // Split rules never substitute for one complete active PR rule.
  assert.throws(() => assertWriterRules([[{ ...review, parameters: { ...review.parameters, require_last_push_approval: false } },
    { ...review, parameters: { ...review.parameters, dismiss_stale_reviews_on_push: false } }, ...protections]]), /approving review/);
  assert.throws(() => assertWriterRules([protections]), /approving review/);
  assert.throws(() => assertWriterRules([[review, ...protections.slice(1)]]), /deletion/);
  assert.throws(() => assertWriterRules([[review, protections[0], protections[2]]]), /force pushes/);
  assert.throws(() => assertWriterRules([[review, ...protections.slice(0, 2)]]), /Missing required main status check/);
  assert.throws(() => assertWriterRules([[review, protections[0], protections[1], {
    type: "required_status_checks", parameters: { required_status_checks: [
      { context: "validate", integration_id: 9999 },
      ...protections[2].parameters.required_status_checks.slice(1)
    ]}
  }]]), /Missing required main status check: validate/);
  for (const bad of [null, [], {}, [null], [review], [[null]]]) {
    assert.throws(() => assertWriterRules(bad));
  }
}

if (process.argv.length === 3 && process.argv[2] === "--self-test") {
  selfTest();
  console.log("Cloud writer main-rule gate: synthetic positive and negative checks PASS");
} else {
  assert.equal(process.argv.length, 2, "Unexpected rules checker argument");
  assertWriterRules(JSON.parse(readFileSync(0, "utf8")));
  console.log("Active main review and status rules verified (bypass separately checked by administrator)");
}
