# Microsoft Learn listing-only batch 7 (#135, #136)

This changes the bounded selector for isolated validation only. The accepted catalog, decision-grade manifest, sitemap, source permissions, schedules, publication and withdrawal policy stay unchanged. All 22 exact entries are required before a run may add any to an isolated copy. The per-invocation ceiling of 22, timeout, retries and single-level restricted parser remain unchanged.

On 2026-12-23, the public MicrosoftDocs/learn revision `78abb8f2a6376c3d3448acb24722bf3800a77420` and the current Microsoft Learn direct learner URLs were inspected. The exact unchanged restricted parser accepts the following 22 raw YAML documents. All URLs/UIDs and exact titles are unique against the current 156 audited catalog records; all 22 selected routes have at least two modules and no pair among them shares 60% or more of the smaller route's module IDs. This is a fixed listing cohort, not a claim that no topic overlap exists with any other course. Related accepted paths were checked where available; `intro-to-azure-application-delivery-services` was excluded because both of its modules are a subset of the existing AZ-104 virtual networks path. Four related existing-source reads timed out; no inferred retirement or claims about all-catalog module coverage. No source body or course material is redistributed.

| Exact slug | Exact source UID | Skill | Level | Modules |
| --- | --- | --- | --- | ---: |
| aaai-1-architect-production-grade-multi-agent-ai-solutions | learn.wwl.architect-production-grade-multi-agent-ai-solutions | ai | advanced | 4 |
| aaai-2-build-production-grade-multi-agent-capabilities-microsoft-foundry | learn.wwl.build-production-grade-multi-agent-capabilities-microsoft-foundry | ai | advanced | 4 |
| aaai-3-deploy-govern-agentic-ai-solutions-azure | learn.wwl.deploy-govern-agentic-ai-solutions-azure | ai | advanced | 4 |
| aaai-4-monitor-evaluate-operate-multi-agent-ai-solutions-azure | learn.wwl.monitor-evaluate-operate-multi-agent-ai-solutions-azure | ai | advanced | 5 |
| architect-agentic-ai-business-solutions | learn.wwl.architect-agentic-ai-business-solutions | ai | advanced | 11 |
| develop-ai-agents-azure | learn.wwl.develop-ai-agents-azure | ai | intermediate | 10 |
| develop-computer-vision-with-foundry | learn.wwl.develop-computer-vision-with-foundry | ai | intermediate | 4 |
| develop-generative-ai-apps | learn.wwl.develop-generative-ai-apps | ai | intermediate | 6 |
| develop-language-solutions-azure-ai | learn.wwl.develop-language-solutions-azure-ai | ai | intermediate | 7 |
| operationalize-gen-ai-apps | learn.wwl.operationalize-gen-ai-apps | ai | intermediate | 7 |
| ai-in-special-education | learn.wwl.ai-in-special-education | ai | beginner | 5 |
| introduction-to-ai-skills-for-nonprofits | learn.philanthropies.introduction-to-ai-skills-for-nonprofits | ai | beginner | 4 |
| introduction-machine-learn-operations | learn.wwl.introduction-machine-learn-operations | machine-learning | beginner | 4 |
| azure-well-architected-framework | learn.azure-well-architected-framework | cloud-computing | beginner | 6 |
| explore-foundations-of-iaas | learn.wwl.explore-foundations-of-iaas | cloud-computing | advanced | 5 |
| deploy-administer-linux-virtual-machines-azure | learn.wwl.deploy-administer-linux-virtual-machines-azure | cloud-computing | intermediate | 5 |
| deploy-manage-resource-manager-templates | learn.deploy-manage-resource-manager-templates | cloud-computing | beginner | 3 |
| deploy-manage-azure-arc-enabled-servers | learn.wwl.deploy-manage-azure-arc-enabled-servers | cloud-computing | intermediate | 6 |
| implement-azure-virtual-infrastructure | learn.wwl.implement-azure-virtual-infrastructure | cloud-computing | intermediate | 4 |
| intro-to-azure-hybrid-connectivity-services | learn.intro-to-azure-hybrid-connectivity-services | cloud-computing | advanced | 2 |
| azure-netapp-files | learn.azure-netapp-files | cloud-computing | beginner | 10 |
| integrate-backend-services-ai-solutions | learn.wwl.integrate-backend-services-ai-solutions | ai | intermediate | 5 |

The 13 AI routes focus on general/specialized AI application and solution development, one MLOps route on Machine Learning and eight Azure infrastructure routes on Cloud Computing. This uses the existing [listing-only license and scope](issue-135-microsoft-learn-github-pilot.md). No source body, third-party material, images, certificate guarantees, language/duration claims, exam prices, or separately billed lab/service prices are added. Free self-paced training only.

## Guarded validation

After independent review, use a fresh isolated workspace and explicitly authorized live ingress:

```bash
SKILLMVP_MS_LEARN_GITHUB_PILOT_AUTHORIZED=1 corepack pnpm run:authorized-ingestion -- \
  --source microsoft-learn-github --microsoft-batch batch-7 --live --limit 22 \
  --workspace data/staging/issue-135-microsoft-learn-batch-7
```

Record hashes of the three protected files before and after each run. Expect 22 eligible, 22 inserts on the first run, zero inserts or factual updates on replay, and zero production writes on both. Partial availability or any evidence mismatch must pause rather than promote. The existing ceiling is 88 attempts. A separate independent review and release are required before these can become public. The existing batch-6 cloud writer and staging workflows are not changed by this PR.
