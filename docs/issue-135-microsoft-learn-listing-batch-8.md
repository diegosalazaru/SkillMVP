# Microsoft Learn listing-only batch 8 (#135, #136)

This changes the bounded selector for isolated validation only. The accepted catalog, decision-grade manifest, sitemap, source permissions, schedules, publication and withdrawal policy stay unchanged. All 22 exact entries are required before an isolated run may add any of them. The 22-path ceiling, timeout, retries and single-level restricted parser remain unchanged.

On 2026-12-23, the public MicrosoftDocs/learn revision `78abb8f2a6376c3d3448acb24722bf3800a77420` and direct Microsoft Learn learner URLs were inspected. The unchanged restricted parser accepts the following 22 raw YAML documents; all 22 direct public URLs returned HTTP 200 and matching metadata UIDs. Their exact titles, UIDs and URLs are distinct against the 178 audited catalog records at main `f76aacd3`; the subsequent documentation-only Saylor staging change did not alter the accepted data or registry. All have at least two modules. Of 144 accepted Microsoft Learn path URLs, module IDs could be recovered at the pinned revision for 109 (including batch 7 and previous validation evidence); the remaining 35 reads failed, mainly timeouts, and are not treated as absent or retired. No selected route shares 60% or more of the smaller route's module IDs with another selected route or these 109 existing routes. Near title matches were considered; this is not a guarantee of zero overlap across all 144 routes.

In the candidate screen, `configure-secure-workloads-using-azure-virtual-networking` shared five of seven modules with existing AZ-104 virtual networks; `purview-audit-search` shared two of two modules with the existing SC-200 Purview path. The AZ-401 deployment and Optimize DevOps AI routes shared two of the smaller route's three modules. These ambiguous choices are not included. Other unresolved inputs, mixed levels, and insufficiently distinct candidates remain outside the cohort. There is no batch-9 registration.

| Exact slug | Exact source UID | Skill | Level | Modules |
| --- | --- | --- | --- | ---: |
| azure-databricks-data-engineer-secure-govern-unity-catalog | learn.wwl.azure-databricks-data-engineer-secure-govern-unity-catalog | cloud-computing | intermediate | 2 |
| design-data-models-optimize-performance-azure-documentdb | learn.wwl.design-data-models-optimize-performance-azure-documentdb | cloud-computing | intermediate | 8 |
| build-ai-apps-azure-database-postgresql | learn.wwl.build-ai-apps-azure-database-postgresql | ai | intermediate | 6 |
| implement-ai-capabilities-database-solutions | learn.wwl.implement-ai-capabilities-database-solutions | ai | intermediate | 3 |
| design-develop-azure-cosmos-db-database-solutions | learn.wwl.design-develop-azure-cosmos-db-database-solutions | cloud-computing | intermediate | 8 |
| manage-ai-ready-infrastructure | learn.wwl.manage-ai-ready-infrastructure | cloud-computing | intermediate | 4 |
| deploy-manage-apps-azure-container-apps | learn.wwl.deploy-manage-apps-azure-container-apps | cloud-computing | intermediate | 4 |
| deploy-monitor-apps-azure-kubernetes-service | learn.wwl.deploy-monitor-apps-azure-kubernetes-service | cloud-computing | intermediate | 3 |
| az-400-work-git-for-enterprise-devops | learn.wwl.az-400-work-git-for-enterprise-devops | source-control | advanced | 8 |
| develop-ai-solutions-azure-cosmos-db | learn.wwl.develop-ai-solutions-azure-cosmos-db | ai | intermediate | 3 |
| design-develop-database-solutions | learn.wwl.design-develop-database-solutions | data-analysis | intermediate | 4 |
| execute-queries-azure-cosmos-db-sql-api | learn.wwl.execute-queries-azure-cosmos-db-sql-api | data-analysis | intermediate | 3 |
| introduction-to-azure-database-for-mysql | learn.azure-database-for-mysql | cloud-computing | beginner | 4 |
| build-first-machine-operations-workflow | learn.wwl.build-first-machine-operations-workflow | machine-learning | intermediate | 7 |
| defender-for-cloud-ai-foundry-protect | learn.wwl.defender-for-cloud-ai-foundry-protect | cybersecurity | intermediate | 4 |
| defender-iot-deploy-ot-monitoring | learn.defender-iot-deploy-ot-monitoring | cybersecurity | intermediate | 5 |
| implement-secure-environment-database-service | learn.wwl.implement-secure-environment-database-service | cybersecurity | intermediate | 3 |
| manage-security-posture-defender-cloud | learn.wwl.manage-security-posture-defender-cloud | cybersecurity | intermediate | 6 |
| purview-implement-insider-risk-management | learn.wwl.purview-implement-insider-risk-management | cybersecurity | intermediate | 5 |
| implement-azure-sql-database-security | learn.wwl.implement-azure-sql-database-security | cybersecurity | intermediate | 3 |
| purview-protect-ai | learn.wwl.purview-protect-ai | cybersecurity | intermediate | 4 |
| enhance-ai-solutions-azure-managed-redis | learn.wwl.enhance-ai-solutions-azure-managed-redis | ai | intermediate | 3 |

Seven Cloud Computing paths focus on infrastructure and database platform operations; seven Cybersecurity paths target specific controls, workloads and tools. Four AI paths focus on AI application development, two Data Analysis paths cover practical database query and design skills, one Machine Learning path covers MLOps, and one Source Control path focuses on enterprise Git. No new taxonomy, decision-grade eligibility, ranking, or provider endorsement is introduced. This uses the existing [listing-only license and scope](issue-135-microsoft-learn-github-pilot.md). No source body, third-party material, images, certificate guarantees, language/duration claims, exam prices, or separately billed lab/service prices are added. Free self-paced training only.

## Guarded validation

After independent review, use a fresh isolated workspace and explicitly authorized live ingress:

```bash
SKILLMVP_MS_LEARN_GITHUB_PILOT_AUTHORIZED=1 corepack pnpm run:authorized-ingestion -- \
  --source microsoft-learn-github --microsoft-batch batch-8 --live --limit 22 \
  --workspace data/staging/issue-135-microsoft-learn-batch-8
```

Record hashes of the three protected files before and after each run. Expect 22 eligible, 22 inserts on the first run, zero inserts or factual updates on replay, and zero production writes on both. Partial availability or any evidence mismatch must pause rather than promote. The existing ceiling is 88 attempts. A separate independent review and release are required before these can become public. Existing staging and batch-6 cloud writer workflows are unchanged.
