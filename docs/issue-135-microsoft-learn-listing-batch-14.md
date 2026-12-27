# Microsoft Learn listing-only batch 14 (#135, #136)

This registers **one exact 22-path cohort** for isolated validation only. The existing pinned revision `78abb8f2a6376c3d3448acb24722bf3800a77420`, [listing-only rights and field scope](issue-135-microsoft-learn-github-pilot.md), restricted parser, four workers, timeout, retry and 22-path per-invocation ceiling remain unchanged. No accepted catalog/source-metadata, decision-grade, taxonomy, SEO, monetization, writer, schedule or deployment changes are included.

## Discovery and evidence (2026-12-27 UTC)

The complete, untruncated pinned `learn-pr/paths` Git tree has 446 path directories. 276 are already registered; only 169 were unreserved after screening a curated catalog path. This is a raw directory count, not the number of eligible courses. We sampled 97 plausible unreserved paths in bounded groups of at most 22, at four concurrent reads. 95 exact raw documents returned direct HTTP 200; two raw paths were 404. The unchanged parser passed 51; 44 had at least two modules. We inspected first-party learner objectives and current taxonomy, then tested 31 exact canonical learner pages. All 31 returned HTTP 200 with no redirect, exact canonical URL and matching page UID. Further exclusions leave the 22 below. No new taxonomy or parser expansion is implied.

Against current main `4536570655b923473565483aa9ae23fc9c336733` (288 normalized records, including two historical source-blocked records), exact normalized-title, registered slug, canonical URL and UID overlap is zero for these 22. 22 distinct paths/UIDs bring named registry totals to 298 paths (276 named UIDs outside the original canary). Discovery is not publication. The remaining candidates were rejected or withheld; the 169 unreserved directories do not justify a promise of 66 new eligible records.

We also inspected complete raw module lists of **65 targeted existing neighboring routes**, all direct pinned 200, and compared the new cohort internally. These are targeted closest-topic comparator checks, not a full scan of every registered route or a guarantee against semantic overlap. Strong near-duplicates were excluded: entitlement governance 4/4 modules; eDiscovery 5/5; Security Copilot 5/5; separate IaaS identity 2/2; IaaS security 5/5; application delivery 2/2; Purview audit/search 2/2; older Windows workload variant 5/6; Active Directory deployment shared its entire module union with compared accepted routes. Additional old SAP variants, generic Windows administration, single-modules, unsupported/mixed-level and non-current/out-of-taxonomy material were withheld.

A few broad or applied paths share modules with narrower accepted routes but retain a materially different learner objective/sequence. The 14-module source-control path consolidates GitHub history, collaboration, automation and CI/CD at a broader beginner scope (6/6 of lifecycle route and 5/7 of community route shared). The seven-module agentic DevOps path integrates governance and operational automation (3/3 of the planning path, 2/3 of operations shared). The seven-module Copilot/Purview governance path combines audit, information protection, data-loss prevention and insider-risk controls in a single secure-governance objective; it shares 3/3 of the narrower Copilot information-protection path and its modules already occur across neighboring routes. Defender XDR applied training shares 4/6 of its modules with the broader Defender for Endpoint route but ends with an explicit XDR lab module. The networking guided-project and Azure Files/Blob security guided-project paths share 5/7 and 3/4 modules with broader AZ-104 routes respectively, but their final practical configuration projects are distinct. Hybrid network and VM management paths combine on-premises and Azure operations; each shares 2/3 of the smaller IaaS networking route but has broader distinct modules. The app/data migration path shares 2/3 with a Windows-only migration route and adds relational-data migration. These are not claimed to be independent learning-credit units, unique modules, certification equivalents or recommendation rankings.

The source path `az-400-develop-instrumentation-strategy` is published as an official Microsoft Learn parent learning path, with MicrosoftDocs pinned metadata author recorded as `chcomley`, matching live canonical UID and a distinct logging/telemetry/monitoring objective. One linked module has a CMU identifier. **No linked CMU module content, title, asset, credential, license claim or third-party metadata is copied or published.** Only the existing license-scoped factual parent title, UID, level, canonical link and source provenance are eligible. The module count below documents discovery only; it is not a course duration/credit or linked content claim.

## Exact batch 14

| Slug | Exact source UID | Skill | Level | Modules | Source SHA-256 |
| --- | --- | --- | --- | ---: | --- |
| az-400-manage-source-control | learn.az-400-manage-source-control | source-control | beginner | 14 | `cb94f433e037002981c3ef07da291f2183191b44cc0e99c41f02c408836b7b07` |
| entra-ai-secure-workloads | learn.wwl.entra-ai-secure-workloads | cybersecurity | intermediate | 4 | `507337e22df409dd997d217600c0d4c07bc1a70ad24ae7ee2c65a88d88050572` |
| optimize-devops-ai-agents-azure | learn.wwl.optimize-devops-ai-agents-azure | ai | intermediate | 7 | `def9d5ff2a41a9614e9079bfbb02020e9c90fe9e2e43abd9187400ccb676e676` |
| configure-secure-workloads-using-azure-virtual-networking | learn.wwl.configure-secure-workloads-use-azure-virtual-networking | cybersecurity | intermediate | 7 | `ddadec655acbc9aa50e5b3856dbd106e7203273d798009738a4a7267ee196e8e` |
| purview-secure-govern-copilot-interactions | learn.wwl.purview-secure-govern-copilot-interactions | cybersecurity | intermediate | 7 | `facd16759e08076cf6af1860fc61ee3e6143a451a7d4ed637f70ebd88ff90496` |
| sc-5004-defend-against-cyberthreats-defender | learn.wwl.defend-against-cyberthreats-defender | cybersecurity | intermediate | 6 | `8baa1a452270bcfdaf9341608bd0d9e404fd9405920ee3fb73d1fa63cd36292c` |
| deploy-configure-windows-server-iaas-virtual-machine | learn.wwl.deploy-configure-windows-server-iaas-vm | cloud-computing | intermediate | 4 | `978f01308d4b372a618052ce4592c6907fbfb42d8609ff39db8190ca11869bfc` |
| implement-disaster-recovery-windows-server-premises | learn.wwl.implement-disaster-recovery-windows-server-premises | cloud-computing | intermediate | 4 | `7ef21d3f87c46ca5e7312a5c05098617ce48c3d9ca2b0d62b0161a8f91d2721d` |
| implement-operate-premises-hybrid | learn.wwl.implement-operate-premises-hybrid | cloud-computing | intermediate | 7 | `f888d7833df7188f5f6f432fa596e894141ef0a678c0fc5150819d2dbf90dce3` |
| implement-storage-azure-files-azure-blob-storage | learn.wwl.implement-storage-azure-files-azure-blob-storage | cybersecurity | intermediate | 4 | `90cb646d8723e130ffd589cff09b128637f4bcc574ad487da322e7240f40159c` |
| manage-storage-file-services | learn.wwl.manage-storage-file-services | cloud-computing | intermediate | 6 | `b44cbb74fb092cc5f5ffad3165d645af3ed76802228a89a8d9b8707789dd1e9e` |
| manage-virtual-machines | learn.wwl.manage-virtual-machines | cloud-computing | intermediate | 10 | `dbc63a7e00c2fb38f2893c88744183938f82bbee24a71bb9b17060d4e4836b8a` |
| microsoft-azure-architect-design-prerequisites | learn.wwl.microsoft-azure-architect-design-prerequisites | cloud-computing | intermediate | 6 | `bbbf18ed025473927a1382dbfdd4f75ad5a151b63c08958be9691008fac27de8` |
| migrate-application-workloads-data-azure | learn.wwl.migrate-application-workloads-data-azure | cloud-computing | intermediate | 3 | `af0b0fd1f89e98a711c6c03182805f75e501abafc31e111b2eeb4fd95f6f53da` |
| migrate-dotnet-apps-azure | learn.azure.migrate-dotnet-apps-azure | cloud-computing | beginner | 2 | `fb00a2b0f2d292d4b08e38191ed25cbea7d10d9108617e8baea24f95cfb5f0f4` |
| migrate-linux-postgres-azure | learn.migrate-linux-postgres-azure | cloud-computing | intermediate | 3 | `505ec36280aa5bad348c49efd94d69ff9a4ff2e90e613dcc9ea47bf46a359c12` |
| migrate-servers-workloads-premises-hybrid-environments | learn.wwl.migrate-servers-workloads-premises-hybrid-environments | cloud-computing | intermediate | 5 | `8f5053c69ec54824d8e68ddf340d02dd265ffd1f43beb1fb27f67ae2240ec886` |
| migrate-sql-workloads-azure | learn.wwl.migrate-sql-workloads-to-azure | cloud-computing | intermediate | 8 | `ad2cbbcc1bef912fecf3ce8d40e6ab3c0f2ba1f25f58f5009d49dd04e737949b` |
| monitor-troubleshoot-windows-server-environments | learn.wwl.monitor-troubleshoot-windows-server-environments | cloud-computing | intermediate | 9 | `affc2a7f54750bdfa8fe210139165975d7131264fc7cc31f2b10003b9c5942ca` |
| explore-microsoft-dev-box-improve-developer-productivity | learn.wwl.explore-microsoft-dev-box-improve-developer-productivity | cloud-computing | intermediate | 2 | `8fde04d1e32c22a740a5bc2015bd9e80e08e70d2c39f0469d79a52d1e60b8f6f` |
| devops-dojo-white-belt-foundation | learn.wwl.devops-dojo-white-belt-foundation | project-management | beginner | 6 | `580d61baa603a6b190618798844a6eed40e76f5ce382f1fccbbabf2205494154` |
| az-400-develop-instrumentation-strategy | learn.az-400-develop-instrumentation-strategy | cloud-computing | beginner | 4 | `6e5076c80eb22cecb9299ea23d2564c7639f6d2010bc2566d276aa5c0c0e7637` |

The cohort adds 14 cloud-computing, 5 cybersecurity, 1 AI, 1 source-control and 1 project-management paths. DevOps Dojo is management/process-oriented (multidisciplinary teams, planning, collaboration, improvement) rather than a new taxonomy. Cloud entries are explicitly Azure or hybrid storage/network/VM/migration/monitoring objectives, not general Windows or C# application training. Unknown duration, certificate, taught language and any exam/extra service costs remain unknown under the existing source policy.

## Guarded validation

After independent review, a separately authorized isolated run may use the existing bounded CLI:

```bash
SKILLMVP_MS_LEARN_GITHUB_PILOT_AUTHORIZED=1 corepack pnpm run:authorized-ingestion -- \
  --source microsoft-learn-github --microsoft-batch batch-14 --live --limit 22 \
  --workspace data/staging/issue-135-microsoft-learn-batch-14
```

Record before/after hashes of the accepted catalog, source metadata and decision-grade manifest. Require 22 eligible/inserted on first run; replay must find 22 refreshed/unchanged with zero new inserts or factual updates. Any partial/mismatched cohort pauses. Retain reports and exact evidence. The fixed connector workflow does not accept batch 14; this registry change does not add a trigger/permission or activate any writer. A separate reviewed staging/release path is required; no new visible course count is claimed.
