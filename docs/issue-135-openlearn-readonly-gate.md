# OpenLearn read-only pilot contract (#135)

Only the three learner paths reviewed in the [discovery fixture](issue-135-openlearn-graph-discovery.md)
can obtain discovery-ready metadata: 30117, 326785, 354151. Lesson/unit expansion,
credentials, source activation, scheduling, and publication are explicitly
excluded. The named graph is CC BY 3.0 metadata; no license is inferred for
course-page material. Output is only exact title, identity, canonical learner
link and attribution (no price, duration, level, credential, page prose or media).

**Current blocker:** on 2026-12-19, the three exact HTTPS learner requests
returned HTTP 403 with redirects forbidden. The public named graph is reachable.
Do not retry or bypass blocked learner access, use mirrors, or infer route
freshness from cached human review. Keep this as an offline, no-I/O gate.

A separately reviewed transport may make one exact named-graph request and
at most three exact learner requests, sequentially, with 7 s per request, no
redirects and zero retries. The bounds in the module are requirements for a
future transport, not evidence that a network client is active. Cap response
bytes before parsing; check exact final URL, HTML type and independently
observed exact course title. Normalize nothing that could mask a changed
canonical identity. Treat empty, stale, ambiguous, inaccessible or changed
evidence as a pause for the entire cohort. Upon a 401/403/429, stop the
transport without consulting a different endpoint.

The standalone offline gate accepts fresh structured observations from a
future approved transport and never issues HTTP requests, touches any output
file, or claims publication permission. Simulated successes do not imply
live learner verification. Run:
`node scripts/check-openlearn-readonly-gate.mjs`.
