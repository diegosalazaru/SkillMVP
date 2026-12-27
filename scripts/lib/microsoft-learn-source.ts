import { createHash } from "node:crypto";

export const MICROSOFT_SOURCE_ID = "microsoft-learn-github";
export const MICROSOFT_REVISION = "78abb8f2a6376c3d3448acb24722bf3800a77420";
export const MICROSOFT_PRICING_VERIFIED_AT = "2026-12-03";
export const MICROSOFT_REQUEST_TIMEOUT_MS = 12_000;
export const MICROSOFT_MAX_ATTEMPTS = 2;
export const MICROSOFT_POLICY = {
  actor: "skillmvp:source-ready-policy",
  policyId: "microsoft-learn-github-listing",
  policyVersion: "1.0.0",
  sourceId: MICROSOFT_SOURCE_ID,
  allowedSourceType: "official_provider_repository",
  allowedSourceHosts: ["learn.microsoft.com"]
} as const;

const REPO = "https://github.com/MicrosoftDocs/learn";
const RAW = "https://raw.githubusercontent.com/MicrosoftDocs/learn";
const FAQ = "https://learn.microsoft.com/en-us/training/support/faq";
const LICENSE = "https://creativecommons.org/licenses/by/4.0/";
const MAX_DOCUMENT_BYTES = 64 * 1024;
const WORKERS = 4;
const CANARY_PATHS = {
  "accessibility-fundamental": "accessibility",
  "ai-center-excellence": "ai",
  "ai-fluency": "ai",
  "ai-security-fundamentals": "cybersecurity",
  "describe-azure-management-governance": "cloud-computing",
  "describe-basic-concepts-of-cybersecurity": "cybersecurity",
  "describe-capabilities-of-microsoft-compliance-solutions": "cybersecurity",
  "describe-capabilities-of-microsoft-identity-access": "cybersecurity",
  "describe-capabilities-of-microsoft-security-solutions": "cybersecurity",
  "describe-concepts-of-security-compliance-identity": "cybersecurity",
  "describe-governmental-cloud-strategy": "cloud-computing",
  "describe-purpose-use-source-control": "source-control",
  "get-know-microsoft-azure-cloud-platform-business-professionals": "cloud-computing",
  "get-started-with-python-design-quality-code-ai": "python",
  "get-started-with-python-fundamentals": "python",
  "get-started-with-python-programs": "python",
  "github-responsible-ai": "ai",
  "implement-data-science-machine-learning-fabric": "data-science",
  "intro-generative-ai-for-trainers": "ai",
  "introduction-cloud-infrastructure-apply-azure-skills-guided-projects": "cloud-computing",
  "microsoft-azure-fundamentals-describe-cloud-concepts": "cloud-computing",
  "transform-your-business-with-microsoft-ai": "ai"
} as const;
const BATCH_2_PATHS = {
  "manage-project-lifecycle-github": { skill: "source-control", uid: "learn.manage-project-lifecycle-github" },
  "build-community-driven-projects-github": { skill: "source-control", uid: "learn.build-community-driven-projects-github" },
  "az-400-facilitate-communication-collaboration": { skill: "project-management", uid: "learn.az-400-facilitate-communication-collaboration" },
  "collaborate-markdown-github-pages": { skill: "source-control", uid: "learn.collaborate-markdown-github-pages" },
  "introduction-to-inclusive-design-practice": { skill: "accessibility", uid: "learn.intro-to-inclusive-design-practice" },
  "gaming-accessibility-fundamentals": { skill: "accessibility", uid: "learn.gaming-accessibility-fundamentals" },
  "surface-inclusivity-accessibility-learning-path": { skill: "accessibility", uid: "learn.dpu.surface-inclusivity-accessibility-learning-path" },
  "work-smarter-with-ai": { skill: "ai", uid: "learn.wwl.work-smarter-with-ai" },
  "ai-success-build-ai-agents": { skill: "ai", uid: "learn.dpu.ai-success-build-ai-agents" },
  "ai-toolbox-for-trainers": { skill: "ai", uid: "learn.philanthropies.ai-toolbox-for-trainers" },
  "ai-job-coaches-supported-employment": { skill: "ai", uid: "learn.wwl.ai-job-coaches-supported-employment" },
  "understand-data-concepts": { skill: "data-analysis", uid: "learn.wwl.understand-data-concepts" },
  "design-manage-semantic-models-fabric": { skill: "data-analysis", uid: "learn.wwl.design-manage-semantic-models-fabric" },
  "explore-real-time-analytics-microsoft-fabric": { skill: "data-analysis", uid: "learn.wwl.explore-real-time-analytics-microsoft-fabric" },
  "secure-govern-analytics-data": { skill: "data-analysis", uid: "learn.wwl.secure-govern-analytics-data" },
  "design-transform-analytics-data": { skill: "data-analysis", uid: "learn.wwl.design-transform-analytics-data" },
  "get-started-data-engineering": { skill: "cloud-computing", uid: "learn.wwl.get-started-data-engineering" },
  "ingest-data-with-microsoft-fabric": { skill: "data-analysis", uid: "learn.wwl.ingest-data-with-microsoft-fabric" },
  "work-with-data-warehouses-using-microsoft-fabric": { skill: "data-analysis", uid: "learn-wwl.work-with-data-warehouses-using-microsoft-fabric" },
  "build-web-pages-html-css-for-beginners": { skill: "frontend", uid: "learn.wwl.build-web-pages-html-css-for-beginners" }
} as const;
const BATCH_3_PATHS = {
  "az-104-administrator-prerequisites": { skill: "cloud-computing", uid: "learn.az104-admin-prerequisites" },
  "az-104-manage-compute-resources": { skill: "cloud-computing", uid: "learn.az-104-manage-compute-resources" },
  "az-104-manage-identities-governance": { skill: "cloud-computing", uid: "learn.az-104-manage-identities-governance" },
  "az-104-manage-storage": { skill: "cloud-computing", uid: "learn.az-104-manage-storage" },
  "az-104-manage-virtual-networks": { skill: "cloud-computing", uid: "learn.az-104-manage-virtual-networks" },
  "az-104-monitor-backup-resources": { skill: "cloud-computing", uid: "learn.az-104-monitor-backup-resources" },
  "deploy-manage-containers-azure-kubernetes-service": { skill: "cloud-computing", uid: "learn.wwl.deploy-manage-containers-azure-kubernetes-service" },
  "design-business-continuity-solutions": { skill: "cloud-computing", uid: "learn.wwl.design-business-continuity-solutions" },
  "design-data-storage-solutions": { skill: "cloud-computing", uid: "learn.wwl.design-data-storage-solutions" },
  "design-identity-governance-monitor-solutions": { skill: "cloud-computing", uid: "learn.wwl.design-identity-governance-monitor-solutions" },
  "design-infranstructure-solutions": { skill: "cloud-computing", uid: "learn.wwl.design-infranstructure-solutions" },
  "sc-200-configure-azure-sentinel-environment": { skill: "cybersecurity", uid: "learn.wwl.sc-200-configure-your-azure-sentinel-environment" },
  "sc-200-connect-logs-to-azure-sentinel": { skill: "cybersecurity", uid: "learn.wwl.sc-200-connect-logs-to-azure-sentinel" },
  "sc-200-create-detections-perform-investigations-azure-sentinel": { skill: "cybersecurity", uid: "learn.wwl.sc-200-create-detections-perform-investigations-azure-sentinel" },
  "sc-200-mitigate-threats-using-microsoft-365-defender": { skill: "cybersecurity", uid: "learn.wwl.sc-200-mitigate-threats-using-microsoft-365-defender" },
  "sc-200-mitigate-threats-using-microsoft-purview": { skill: "cybersecurity", uid: "learn.wwl.sc-200-mitigate-threats-using-microsoft-purview" },
  "sc-200-perform-threat-hunting-azure-sentinel": { skill: "cybersecurity", uid: "learn.wwl.sc-200-perform-threat-hunting-azure-sentinel" },
  "sc-200-utilize-kql-for-azure-sentinel": { skill: "cybersecurity", uid: "learn.wwl.sc-200-utilize-kql-for-azure-sentinel" },
  "get-started-querying-with-transact-sql": { skill: "data-analysis", uid: "learn.wwl.get-started-querying-with-transact-sql" },
  "create-machine-learn-models": { skill: "machine-learning", uid: "learn.wwl.create-machine-learn-models" }
} as const;
const BATCH_4_PATHS = {
  "azure-data-fundamentals-explore-core-data-concepts": { skill: "data-analysis", uid: "learn.wwl.azure-data-fundamentals-explore-core-data-concepts" },
  "azure-data-fundamentals-explore-relational-data": { skill: "data-analysis", uid: "learn.wwl.azure-data-fundamentals-explore-relational-data" },
  "azure-data-fundamentals-explore-non-relational-data": { skill: "data-analysis", uid: "learn.wwl.azure-data-fundamentals-explore-non-relational-data" },
  "azure-data-fundamentals-explore-data-warehouse-analytics": { skill: "data-analysis", uid: "learn.wwl.azure-data-fundamentals-explore-data-warehouse-analytics" },
  "prepare-ai-ready-analytics-data": { skill: "data-analysis", uid: "learn.wwl.prepare-ai-ready-analytics-data" },
  "write-advanced-transact-sql-queries": { skill: "data-analysis", uid: "learn.wwl.write-advanced-transact-sql-queries" },
  "ai-concepts": { skill: "ai", uid: "learn.ai-technical-concepts" },
  "get-started-ai-apps-agents": { skill: "ai", uid: "learn.wwl.get-started-ai-apps-agents" },
  "operationalize-ai-responsibly": { skill: "ai", uid: "learn.azure.operationalize-ai-responsibly" },
  "responsible-use-of-artificial-intelligence-in-education": { skill: "ai", uid: "learn.philanthropies.responsible-use-of-artificial-intelligence-in-education" },
  "evaluate-generative-ai-apps": { skill: "ai", uid: "learn.azure-evaluate-generative-ai-apps" },
  "build-operate-machine-learning-solutions-azure-databricks": { skill: "machine-learning", uid: "learn.wwl.build-operate-machine-learning-solutions-azure-databricks" },
  "fundamentals-bicep": { skill: "cloud-computing", uid: "learn.bicep-deploy-manage" },
  "deploy-cloud-native-applications-to-azure-container-apps": { skill: "cloud-computing", uid: "learn.wwl.deploy-cloud-native-applications-to-azure-container-apps" },
  "deploy-configure-azure-monitor": { skill: "cloud-computing", uid: "learn.wwl.deploy-configure-azure-monitor" },
  "design-implement-microsoft-azure-networking-solutions-az-700": { skill: "cloud-computing", uid: "learn.wwl.designing-implementing-microsoft-azure-networking-solutions-az-700" },
  "microsoft-learn-azure-database-for-postgresql": { skill: "cloud-computing", uid: "learn.wwl.microsoft-learn-azure-database-for-postgresql" },
  "govern-ai-ready-infrastructure": { skill: "cloud-computing", uid: "learn.wwl.govern-ai-ready-infrastructure" },
  "manage-virtualization-containers-hybrid-environment": { skill: "cloud-computing", uid: "learn.wwl.manage-virtualization-containers-hybrid-environment" },
  "monitor-maintain-azure-virtual-desktop-infrastructure": { skill: "cloud-computing", uid: "learn.wwl.monitor-maintain-azure-virtual-desktop-infrastructure" }
} as const;
const BATCH_5_PATHS = {
  "secure-networking": { skill: "cybersecurity", uid: "learn.wwl.secure-networking" },
  "manage-access-security": { skill: "cybersecurity", uid: "learn.wwl.manage-access-security" },
  "secure-identity-access": { skill: "cybersecurity", uid: "learn.wwl.secure-identity-access" },
  "secure-compute-storage-databases": { skill: "cybersecurity", uid: "learn.wwl.secure-compute-storage-databases" },
  "secure-networking-infrastructure": { skill: "cybersecurity", uid: "learn.secure-networking-infrastructure" },
  "configure-key-vault-security": { skill: "cybersecurity", uid: "learn.wwl.configure-key-vault-security" },
  "server-vm-security": { skill: "cybersecurity", uid: "learn.wwl.server-vm-security" },
  "implement-ai-security": { skill: "cybersecurity", uid: "learn.wwl.implement-ai-security" },
  "implement-azure-storage-security": { skill: "cybersecurity", uid: "learn.wwl.implement-azure-storage-security" },
  "security-copilot-and-ai": { skill: "cybersecurity", uid: "learn.wwl.security-copilot-and-ai" },
  "perform-basic-identity-access-tasks": { skill: "cybersecurity", uid: "learn.wwl.perform-basic-identity-access-tasks" },
  "implement-identity-management-solution": { skill: "cybersecurity", uid: "learn.wwl.implement-identity-management-solution" },
  "deploy-operate-security-copilot": { skill: "cybersecurity", uid: "learn.wwl.deploy-operate-security-copilot" },
  "az-400-develop-security-compliance-plan": { skill: "cybersecurity", uid: "learn.az-400-develop-security-compliance-plan" },
  "plan-implement-identity-governance-strategy": { skill: "cybersecurity", uid: "learn.wwl.plan-implement-identity-governance-strategy" },
  "sc-100-design-security-solutions-infrastructure": { skill: "cybersecurity", uid: "learn.wwl.sc-100-design-security-solutions-infrastructure" },
  "implement-security-through-pipeline-using-devops": { skill: "cybersecurity", uid: "learn.wwl.implement-security-through-pipeline-using-devops" },
  "implement-network-security-controls-azure": { skill: "cybersecurity", uid: "learn.wwl.implement-network-security-controls-azure" },
  "sc-100-design-security-solutions-applications-data": { skill: "cybersecurity", uid: "learn.wwl.sc-100-design-security-solutions-applications-data" },
  "deploy-manage-identity-infrastructure": { skill: "cybersecurity", uid: "learn.wwl.deploy-manage-identity-infrastructure" }
} as const;
const BATCH_6_PATHS = {
  "architect-data-platform": { skill: "cloud-computing", uid: "learn.architect-data-platform" },
  "azure-databricks-data-engineer-deploy-maintain-data-pipelines-workloads": { skill: "cloud-computing", uid: "learn.wwl.azure-databricks-data-engineer-deploy-maintain-data-pipelines-workloads" },
  "azure-databricks-data-engineer-prepare-process-data": { skill: "cloud-computing", uid: "learn.wwl.azure-databricks-data-engineer-prepare-process-data" },
  "azure-databricks-data-engineer-set-up-configure-environment": { skill: "cloud-computing", uid: "learn.wwl.azure-databricks-data-engineer-setup-configure-environment" },
  "build-ship-data-driven-apps-fabric-apps": { skill: "cloud-computing", uid: "learn.wwl.build-ship-data-driven-apps-fabric-apps" },
  "data-integration-scale-azure-data-factory": { skill: "cloud-computing", uid: "learn.wwl.data-integration-scale-azure-data-factory" },
  "data-processing-with-azure-adls": { skill: "cloud-computing", uid: "learn.data-ai.data-processing-with-azure-adls" },
  "develop-data-driven-app-sql-db": { skill: "cloud-computing", uid: "learn-wwl.develop-data-driven-app-sql-db" },
  "explore-analytics-data-stores": { skill: "data-analysis", uid: "learn.wwl.explore-analytics-data-stores" },
  "get-started-fabric-iq": { skill: "data-analysis", uid: "learn.wwl.get-started-fabric-iq" },
  "get-started-fabric": { skill: "data-analysis", uid: "learn.wwl.get-started-fabric" },
  "implement-data-streaming-with-asa": { skill: "cloud-computing", uid: "learn.data-ai.implement-data-streaming-with-asa" },
  "implement-lakehouse-microsoft-fabric": { skill: "data-analysis", uid: "learn.wwl.implement-lakehouse-microsoft-fabric" },
  "implement-operational-databases-in-microsoft-fabric": { skill: "cloud-computing", uid: "learn-wwl.implement-operational-databases-in-microsoft-fabric" },
  "insight-visual-data": { skill: "data-analysis", uid: "learn.extract-insights-visual-data-azure" },
  "manage-microsoft-fabric-environment": { skill: "cloud-computing", uid: "learn.wwl.manage-microsoft-fabric-environment" },
  "optimize-query-performance-sql-server": { skill: "data-analysis", uid: "learn.wwl.optimize-query-performance-sql-server" },
  "plan-implement-data-platform-resources": { skill: "cloud-computing", uid: "learn.wwl.plan-implement-data-platform-resources" },
  "program-transact-sql": { skill: "data-analysis", uid: "learn.wwl.program-transact-sql" },
  "work-smarter-with-copilot-in-microsoft-fabric": { skill: "data-analysis", uid: "learn.wwl.work-smarter-with-copilot-in-microsoft-fabric" }
} as const;
const BATCH_7_PATHS = {
  "aaai-1-architect-production-grade-multi-agent-ai-solutions": { skill: "ai", uid: "learn.wwl.architect-production-grade-multi-agent-ai-solutions" },
  "aaai-2-build-production-grade-multi-agent-capabilities-microsoft-foundry": { skill: "ai", uid: "learn.wwl.build-production-grade-multi-agent-capabilities-microsoft-foundry" },
  "aaai-3-deploy-govern-agentic-ai-solutions-azure": { skill: "ai", uid: "learn.wwl.deploy-govern-agentic-ai-solutions-azure" },
  "aaai-4-monitor-evaluate-operate-multi-agent-ai-solutions-azure": { skill: "ai", uid: "learn.wwl.monitor-evaluate-operate-multi-agent-ai-solutions-azure" },
  "architect-agentic-ai-business-solutions": { skill: "ai", uid: "learn.wwl.architect-agentic-ai-business-solutions" },
  "develop-ai-agents-azure": { skill: "ai", uid: "learn.wwl.develop-ai-agents-azure" },
  "develop-computer-vision-with-foundry": { skill: "ai", uid: "learn.wwl.develop-computer-vision-with-foundry" },
  "develop-generative-ai-apps": { skill: "ai", uid: "learn.wwl.develop-generative-ai-apps" },
  "develop-language-solutions-azure-ai": { skill: "ai", uid: "learn.wwl.develop-language-solutions-azure-ai" },
  "operationalize-gen-ai-apps": { skill: "ai", uid: "learn.wwl.operationalize-gen-ai-apps" },
  "ai-in-special-education": { skill: "ai", uid: "learn.wwl.ai-in-special-education" },
  "introduction-to-ai-skills-for-nonprofits": { skill: "ai", uid: "learn.philanthropies.introduction-to-ai-skills-for-nonprofits" },
  "introduction-machine-learn-operations": { skill: "machine-learning", uid: "learn.wwl.introduction-machine-learn-operations" },
  "azure-well-architected-framework": { skill: "cloud-computing", uid: "learn.azure-well-architected-framework" },
  "explore-foundations-of-iaas": { skill: "cloud-computing", uid: "learn.wwl.explore-foundations-of-iaas" },
  "deploy-administer-linux-virtual-machines-azure": { skill: "cloud-computing", uid: "learn.wwl.deploy-administer-linux-virtual-machines-azure" },
  "deploy-manage-resource-manager-templates": { skill: "cloud-computing", uid: "learn.deploy-manage-resource-manager-templates" },
  "deploy-manage-azure-arc-enabled-servers": { skill: "cloud-computing", uid: "learn.wwl.deploy-manage-azure-arc-enabled-servers" },
  "implement-azure-virtual-infrastructure": { skill: "cloud-computing", uid: "learn.wwl.implement-azure-virtual-infrastructure" },
  "intro-to-azure-hybrid-connectivity-services": { skill: "cloud-computing", uid: "learn.intro-to-azure-hybrid-connectivity-services" },
  "azure-netapp-files": { skill: "cloud-computing", uid: "learn.azure-netapp-files" },
  "integrate-backend-services-ai-solutions": { skill: "ai", uid: "learn.wwl.integrate-backend-services-ai-solutions" }
} as const;
const BATCH_8_PATHS = {
  "azure-databricks-data-engineer-secure-govern-unity-catalog": { skill: "cloud-computing", uid: "learn.wwl.azure-databricks-data-engineer-secure-govern-unity-catalog" },
  "design-data-models-optimize-performance-azure-documentdb": { skill: "cloud-computing", uid: "learn.wwl.design-data-models-optimize-performance-azure-documentdb" },
  "build-ai-apps-azure-database-postgresql": { skill: "ai", uid: "learn.wwl.build-ai-apps-azure-database-postgresql" },
  "implement-ai-capabilities-database-solutions": { skill: "ai", uid: "learn.wwl.implement-ai-capabilities-database-solutions" },
  "design-develop-azure-cosmos-db-database-solutions": { skill: "cloud-computing", uid: "learn.wwl.design-develop-azure-cosmos-db-database-solutions" },
  "manage-ai-ready-infrastructure": { skill: "cloud-computing", uid: "learn.wwl.manage-ai-ready-infrastructure" },
  "deploy-manage-apps-azure-container-apps": { skill: "cloud-computing", uid: "learn.wwl.deploy-manage-apps-azure-container-apps" },
  "deploy-monitor-apps-azure-kubernetes-service": { skill: "cloud-computing", uid: "learn.wwl.deploy-monitor-apps-azure-kubernetes-service" },
  "az-400-work-git-for-enterprise-devops": { skill: "source-control", uid: "learn.wwl.az-400-work-git-for-enterprise-devops" },
  "develop-ai-solutions-azure-cosmos-db": { skill: "ai", uid: "learn.wwl.develop-ai-solutions-azure-cosmos-db" },
  "design-develop-database-solutions": { skill: "data-analysis", uid: "learn.wwl.design-develop-database-solutions" },
  "execute-queries-azure-cosmos-db-sql-api": { skill: "data-analysis", uid: "learn.wwl.execute-queries-azure-cosmos-db-sql-api" },
  "introduction-to-azure-database-for-mysql": { skill: "cloud-computing", uid: "learn.azure-database-for-mysql" },
  "build-first-machine-operations-workflow": { skill: "machine-learning", uid: "learn.wwl.build-first-machine-operations-workflow" },
  "defender-for-cloud-ai-foundry-protect": { skill: "cybersecurity", uid: "learn.wwl.defender-for-cloud-ai-foundry-protect" },
  "defender-iot-deploy-ot-monitoring": { skill: "cybersecurity", uid: "learn.defender-iot-deploy-ot-monitoring" },
  "implement-secure-environment-database-service": { skill: "cybersecurity", uid: "learn.wwl.implement-secure-environment-database-service" },
  "manage-security-posture-defender-cloud": { skill: "cybersecurity", uid: "learn.wwl.manage-security-posture-defender-cloud" },
  "purview-implement-insider-risk-management": { skill: "cybersecurity", uid: "learn.wwl.purview-implement-insider-risk-management" },
  "implement-azure-sql-database-security": { skill: "cybersecurity", uid: "learn.wwl.implement-azure-sql-database-security" },
  "purview-protect-ai": { skill: "cybersecurity", uid: "learn.wwl.purview-protect-ai" },
  "enhance-ai-solutions-azure-managed-redis": { skill: "ai", uid: "learn.wwl.enhance-ai-solutions-azure-managed-redis" }
} as const;
const BATCH_9_PATHS = {
  "develop-ai-solutions-azure-database-postgresql": { skill: "ai", uid: "learn.wwl.develop-ai-solutions-azure-database-postgresql" },
  "implement-modeling-partitioning-azure-cosmos-db-sql-api": { skill: "cloud-computing", uid: "learn.wwl.implement-modeling-partitioning-azure-cosmos-db-sql-api" },
  "secure-optimize-deploy-database-solutions": { skill: "cloud-computing", uid: "learn.wwl.secure-optimize-deploy-database-solutions" },
  "architect-secure-infrastructure": { skill: "cybersecurity", uid: "learn.architect-secure-infrastructure" },
  "explore-sql-server-capabilities": { skill: "data-analysis", uid: "learn.wwl.explore-sql-server-capabilities" },
  "az-401-deploy-safely-ai-automation": { skill: "ai", uid: "learn.wwl.az-401-deploy-safely-ai-automation" },
  "manage-iam-for-ai-workloads-on-azure": { skill: "cybersecurity", uid: "learn.manage-iam-for-ai-workloads-on-azure" },
  "secure-ai-ready-infrastructure": { skill: "cybersecurity", uid: "learn.wwl.secure-ai-ready-infrastructure" },
  "purview-implement-retention": { skill: "cybersecurity", uid: "learn.wwl.purview-implement-retention" },
  "purview-ninja-safeguard-data": { skill: "cybersecurity", uid: "learn.wwl.purview-ninja-safeguard-data" },
  "purview-protect-microsoft-365-copilot-environment": { skill: "cybersecurity", uid: "learn.wwl.purview-protect-microsoft-365-copilot-environment" },
  "configure-security-information-event-management-operations-using-microsoft-sentinel": { skill: "cybersecurity", uid: "learn.wwl.configure-siem-security-operations-using-microsoft-sentinel" },
  "enhance-endpoint-security-microsoft-intune-copilot": { skill: "cybersecurity", uid: "learn.wwl.enhance-endpoint-security-microsoft-intune-copilot" },
  "frontier-firms-learning-path-2026": { skill: "ai", uid: "learn.dpu.frontier-firms-learning-path-2026" },
  "implement-authentication-access-management-solution": { skill: "cybersecurity", uid: "learn.wwl.implement-authentication-access-management-solution" },
  "implement-activity-event-collection-sentinel": { skill: "cybersecurity", uid: "learn.wwl.implement-activity-event-collection-sentinel" },
  "implement-access-management-for-apps": { skill: "cybersecurity", uid: "learn.wwl.implement-access-management-for-apps" },
  "manage-app-secrets-configuration": { skill: "cybersecurity", uid: "learn.wwl.manage-app-secrets-configuration" },
  "purview-implement-retention-ediscovery-communication-compliance": { skill: "cybersecurity", uid: "learn.wwl.purview-implement-retention-ediscovery-communication-compliance" },
  "sc-100-design-solutions-best-practices-priorities": { skill: "cybersecurity", uid: "learn.wwl.sc-100-design-solutions-best-practices-priorities" },
  "sc-100-design-operations-identity-compliance-capabilities": { skill: "cybersecurity", uid: "learn.wwl.sc-100-design-operations-identity-compliance-capabilities" },
  "sc-200-mitigate-threats-using-azure-defender": { skill: "cybersecurity", uid: "learn.wwl.sc-200-mitigate-threats-using-azure-defender" }
} as const;
const BATCH_10_PATHS = {
  "access-manage-data-azure-cosmos-db-sql-api-sdks": { skill: "cloud-computing", uid: "learn.wwl.access-manage-data-azure-cosmos-db-sql-api-sdks" },
  "architect-migration-bcdr": { skill: "cloud-computing", uid: "learn.architect-migration-bcdr" },
  "automate-azure-load-testing-github": { skill: "cloud-computing", uid: "learn.wwl.automate-azure-load-testing-github" },
  "control-spending-manage-bills": { skill: "cloud-computing", uid: "learn.control-spending-manage-bills" },
  "connect-to-azure-cosmos-db-sql-api-sdk": { skill: "cloud-computing", uid: "learn.wwl.connect-to-azure-cosmos-db-sql-api-sdk" },
  "deploy-sap-azure": { skill: "cloud-computing", uid: "learn.wwl.deploy-sap-azure" },
  "design-implement-replication-strategy-cosmos-db-sql-api": { skill: "cloud-computing", uid: "learn.wwl.design-implement-replication-strategy-cosmos-db-sql-api" },
  "get-started-azure-cosmos-db-sql-api": { skill: "cloud-computing", uid: "learn.wwl.get-started-azure-cosmos-db-sql-api" },
  "implement-windows-server-iaas-virtual-machine-networking": { skill: "cloud-computing", uid: "learn.wwl.implement-windows-server-iaas-vm-networking" },
  "implement-windows-server-hybrid-cloud-management-monitoring-security": { skill: "cloud-computing", uid: "learn.wwl.implement-windows-server-hybrid-cloud-management-monitoring-security" },
  "manage-azure-netapp-files": { skill: "cloud-computing", uid: "learn.azure.managing-azure-netapp-files" },
  "manage-windows-server-instances-workloads-hybrid-environment": { skill: "cloud-computing", uid: "learn.wwl.manage-windows-server-instances-workloads-hybrid-environment" },
  "manage-user-environments-apps": { skill: "cloud-computing", uid: "learn.wwl.manage-user-environments-apps" },
  "migrate-windows-server-workloads-azure": { skill: "cloud-computing", uid: "learn.migrate-windows-server-workloads-azure" },
  "monitor-maintain-windows-server-iaas-virtual-machine": { skill: "cloud-computing", uid: "learn.wwl.monitor-maintain-windows-server-iaas-vm" },
  "monitor-hybrid-virtual-machines-containers-network": { skill: "cloud-computing", uid: "learn.monitor-hybrid-virtual-machines-containers-network" },
  "oracle-workloads-to-azure": { skill: "cloud-computing", uid: "learn.azure.oracle-workloads-to-azure" },
  "optimize-query-performance-azure-cosmos-db-sql-api": { skill: "data-analysis", uid: "learn.wwl.optimize-query-performance-azure-cosmos-db-sql-api" },
  "overview-of-azure-stack-hub": { skill: "cloud-computing", uid: "learn.wwl.overview-of-azure-stack-hub" },
  "perform-basic-azure-management-tasks": { skill: "cloud-computing", uid: "learn.wwl.perform-basic-azure-management-tasks" },
  "run-sap-microsoft-cloud": { skill: "cloud-computing", uid: "learn.wwl.run-sap-microsoft-cloud" },
  "run-vmware-workloads-azure-vmware-solution": { skill: "cloud-computing", uid: "learn.run-vmware-workloads-azure-vmware-solution" }
} as const;
const BATCH_11_PATHS = {
  "az-400-implement-secure-continuous-deployment": { skill: "cloud-computing", uid: "learn.wwl.az-400-implement-secure-continuous-deployment" },
  "administer-active-directory-domain-services": { skill: "cybersecurity", uid: "learn.wwl.administer-active-directory-domain-services" },
  "secure-application-platform-services": { skill: "cybersecurity", uid: "learn.wwl.secure-application-platform-services" },
  "secure-windows-server-premises-hybrid-infrastructures": { skill: "cybersecurity", uid: "learn.wwl.secure-windows-server-premises-hybrid-infrastructures" },
  "secure-windows-server-infrastructure": { skill: "cybersecurity", uid: "learn.wwl.secure-windows-server-infrastructure" },
  "secure-optimize-deploy-azure-cosmos-db-solutions": { skill: "cloud-computing", uid: "learn.wwl.secure-optimize-deploy-azure-cosmos-db-solutions" },
  "az-400-implement-security-validate-code-bases-compliance": { skill: "cybersecurity", uid: "learn.wwl.az-400-implement-security-validate-code-basescompliance" },
  "build-mission-critical-workloads": { skill: "cloud-computing", uid: "learn.build-mission-critical-workloads" },
  "ensure-business-continuity-implement-disaster-recovery": { skill: "cloud-computing", uid: "learn.wwl.ensure-business-continuity-implement-disaster-recovery" },
  "build-ai-copilot-vcore-based-azure-cosmos-db-mongodb-azure-openai": { skill: "ai", uid: "learn.wwl.build-ai-copilot-vcore-based-azure-cosmos-db-mongodb-azure-openai" },
  "implement-windows-server-hybrid-cloud-infrastructure": { skill: "cloud-computing", uid: "learn.wwl.implement-windows-server-hybrid-cloud-infrastructure" },
  "explore-azure-for-sap-workloads": { skill: "cloud-computing", uid: "learn.wwl.explore-azure-for-sap-workloads" },
  "implement-windows-365-cloud-pcs": { skill: "cloud-computing", uid: "learn.wwl.implement-windows-365-cloud-pcs" },
  "manage-hybrid-infrastructure-with-azure-arc": { skill: "cloud-computing", uid: "learn.manage-hybrid-infrastructure-with-azure-arc" },
  "integrate-azure-cosmos-db-sql-api-azure-services": { skill: "cloud-computing", uid: "learn.wwl.integrate-azure-cosmos-db-sql-api-azure-services" },
  "manage-cloud-resources-use-windows-powershell": { skill: "cloud-computing", uid: "learn.wwl.manage-cloud-resources-use-windows-powershell" },
  "perform-code-maintenance-tasks-github-copilot-agent": { skill: "ai", uid: "learn.wwl.perform-code-maintenance-tasks-github-copilot-agent" },
  "observe-troubleshoot-apps": { skill: "cloud-computing", uid: "learn.wwl.observe-troubleshoot-apps" },
  "plan-azure-virtual-desktop-implementation": { skill: "cloud-computing", uid: "learn.wwl.plan-azure-virtual-desktop-implementation" },
  "plan-implement-azure-cosmos-db-sql-api": { skill: "cloud-computing", uid: "learn.wwl.plan-implement-azure-cosmos-db-sql-api" },
  "sc-200-mitigate-threats-using-microsoft-defender-for-endpoint": { skill: "cybersecurity", uid: "learn.wwl.sc-200-mitigate-threats-using-microsoft-defender-for-endpoint" },
  "secure-access-resources-entra": { skill: "cybersecurity", uid: "learn.wwl.secure-access-resources-entra" }
} as const;
const BATCH_12_PATHS = {
  "ai-workloads-governance": { skill: "cybersecurity", uid: "learn.wwl.ai-workloads-governance" },
  "az-400-implement-continuous-feedback": { skill: "project-management", uid: "learn.wwl.az-400-implement-continuous-feedback" },
  "az-401-build-validate-governed-ai": { skill: "ai", uid: "learn.wwl.az-401-build-validate-governed-ai" },
  "create-embed-custom-code-agents": { skill: "ai", uid: "learn.wwl.create-embed-custom-code-agents" },
  "introduction-to-artificial-intelligence-for-trainers": { skill: "ai", uid: "learn.philanthropies.intro-to-ai-for-trainers" },
  "microsoft-ai": { skill: "ai", uid: "learn.wwl.microsoft-ai" },
  "monitor-ai-workloads-on-azure": { skill: "ai", uid: "learn.monitor-ai-workloads-on-azure" },
  "monitor-optimize-operational-resources-sql-server": { skill: "cloud-computing", uid: "learn.wwl.monitor-optimize-operational-resources-sql-server" },
  "purview-data-security-posture-management": { skill: "cybersecurity", uid: "learn.wwl.purview-data-security-posture-management" },
  "purview-implement-information-protection": { skill: "cybersecurity", uid: "learn.wwl.purview-implement-information-protection" },
  "purview-implement-manage-dlp": { skill: "cybersecurity", uid: "learn.wwl.purview-implement-manage-dlp" },
  "secure-azure-services-workloads-defender-cloud": { skill: "cybersecurity", uid: "learn.wwl.secure-azure-services-workloads-defender-cloud" },
  "secure-azure-using-microsoft-defender-cloud-sentinel": { skill: "cybersecurity", uid: "learn.wwl.secure-azure-using-microsoft-defender-cloud-sentinel" },
  "automate-tasks-sql-server": { skill: "cloud-computing", uid: "learn.wwl.automate-tasks-sql-server" },
  "az-400-implement-ci-azure-pipelines-github-actions": { skill: "cloud-computing", uid: "learn.wwl.az-400-implement-ci-azure-pipelines-github-actions" },
  "az-401-operate-evolve-agentic-devops": { skill: "ai", uid: "learn.wwl.az-401-operate-evolve-agentic-devops" },
  "az-401-plan-govern-agentic-devops": { skill: "ai", uid: "learn.wwl.az-401-plan-govern-agentic-devops" },
  "devops-foundations-core-principles-practices": { skill: "cloud-computing", uid: "learn.wwl.devops-foundations-core-principles-practices" },
  "github-administration-products": { skill: "source-control", uid: "learn.github.github-administration-products-1" },
  "accelerate-app-development-using-github-copilot": { skill: "ai", uid: "learn.wwl.accelerate-app-development-using-github-copilot" },
  "ai-people-intellectual-developmental-disabilities": { skill: "ai", uid: "learn.wwl.ai-people-intellectual-developmental-disabilities" },
  "az-400-develop-sre-strategy": { skill: "cloud-computing", uid: "learn.az-400-develop-sre-strategy" }
} as const;
const BATCH_13_PATHS = {
  "az-400-manage-infrastructure-as-code-using-azure": { skill: "cloud-computing", uid: "learn.wwl.az-400-manage-infrastructure-as-code-using-azure" },
  "azure-cosmos-db-api-for-mongodb": { skill: "cloud-computing", uid: "learn.wwl.azure-cosmos-db-api-for-mongodb" },
  "azure-support-engineer-for-connectivity-specialty": { skill: "cloud-computing", uid: "learn.wwl.azure-support-engineer-for-connectivity-specialty" },
  "create-server-side-programming-azure-cosmos-db-sql-api": { skill: "cloud-computing", uid: "learn.wwl.create-server-side-programming-azure-cosmos-db-sql-api" },
  "define-implement-indexing-strategy-cosmos-db-sql-api": { skill: "cloud-computing", uid: "learn.wwl.define-implement-indexing-strategy-cosmos-db-sql-api" },
  "designing-implementing-platform-engineering": { skill: "cloud-computing", uid: "learn.wwl.designing-implementing-platform-engineering" },
  "endpoint-manager-fundamentals": { skill: "cybersecurity", uid: "learn.endpoint-manager-fundamentals" },
  "explore-foundations-of-identity-governance": { skill: "cybersecurity", uid: "learn.wwl.explore-foundations-of-identity-governance" },
  "implement-container-app-hosting-azure": { skill: "cloud-computing", uid: "learn.wwl.implement-container-app-hosting-azure" },
  "implement-windows-server-high-availability": { skill: "cloud-computing", uid: "learn.wwl.implement-windows-server-high-availability" },
  "improve-reliability-modern-operations": { skill: "cloud-computing", uid: "learn.improve-reliability-modern-operations" },
  "intro-to-azure-network-foundation-services": { skill: "cloud-computing", uid: "learn.intro-to-azure-network-foundation-services" },
  "introduction-microsoft-azure-management-tasks": { skill: "cloud-computing", uid: "learn.wwl.introduction-microsoft-azure-management-tasks" },
  "manage-cosmos-db-sql-api-solution-using-devops-practices": { skill: "cloud-computing", uid: "learn.wwl.manage-cosmos-db-sql-api-solution-using-devops-practices" },
  "migrate-cassandra-mongo-db-workloads-to-cosmos-db": { skill: "cloud-computing", uid: "learn.wwl.migrating-cassandra-mongo-db-workloads-cosmos-db" },
  "migrate-sap-workloads-to-azure": { skill: "cloud-computing", uid: "learn.wwl.migrate-sap-workloads-to-azure" },
  "monitor-troubleshoot-azure-cosmos-db-sql-api-solution": { skill: "cloud-computing", uid: "learn.wwl.monitor-troubleshoot-azure-cosmos-db-sql-api-solution" },
  "monitor-troubleshoot-azure-for-sap-workloads": { skill: "cloud-computing", uid: "learn.wwl.monitor-troubleshoot-azure-for-sap-workloads" },
  "az-400-design-implement-dependency-management-strategy": { skill: "cloud-computing", uid: "learn.wwl.az-400-design-implement-dependency-management-strategy" },
  "az-400-design-implement-release-strategy": { skill: "cloud-computing", uid: "learn.wwl.az-400-design-implement-release-strategy" },
  "introduction-to-datacenter": { skill: "cloud-computing", uid: "learn.introduction-to-datacenter" },
  "plan-implement-high-availability-disaster-recovery-environment": { skill: "cloud-computing", uid: "learn.wwl.plan-implement-ha-dr-environment" }
} as const;
const BATCH_14_PATHS = {
  "az-400-manage-source-control": { skill: "source-control", uid: "learn.az-400-manage-source-control" },
  "entra-ai-secure-workloads": { skill: "cybersecurity", uid: "learn.wwl.entra-ai-secure-workloads" },
  "optimize-devops-ai-agents-azure": { skill: "ai", uid: "learn.wwl.optimize-devops-ai-agents-azure" },
  "configure-secure-workloads-using-azure-virtual-networking": { skill: "cybersecurity", uid: "learn.wwl.configure-secure-workloads-use-azure-virtual-networking" },
  "purview-secure-govern-copilot-interactions": { skill: "cybersecurity", uid: "learn.wwl.purview-secure-govern-copilot-interactions" },
  "sc-5004-defend-against-cyberthreats-defender": { skill: "cybersecurity", uid: "learn.wwl.defend-against-cyberthreats-defender" },
  "deploy-configure-windows-server-iaas-virtual-machine": { skill: "cloud-computing", uid: "learn.wwl.deploy-configure-windows-server-iaas-vm" },
  "implement-disaster-recovery-windows-server-premises": { skill: "cloud-computing", uid: "learn.wwl.implement-disaster-recovery-windows-server-premises" },
  "implement-operate-premises-hybrid": { skill: "cloud-computing", uid: "learn.wwl.implement-operate-premises-hybrid" },
  "implement-storage-azure-files-azure-blob-storage": { skill: "cybersecurity", uid: "learn.wwl.implement-storage-azure-files-azure-blob-storage" },
  "manage-storage-file-services": { skill: "cloud-computing", uid: "learn.wwl.manage-storage-file-services" },
  "manage-virtual-machines": { skill: "cloud-computing", uid: "learn.wwl.manage-virtual-machines" },
  "microsoft-azure-architect-design-prerequisites": { skill: "cloud-computing", uid: "learn.wwl.microsoft-azure-architect-design-prerequisites" },
  "migrate-application-workloads-data-azure": { skill: "cloud-computing", uid: "learn.wwl.migrate-application-workloads-data-azure" },
  "migrate-dotnet-apps-azure": { skill: "cloud-computing", uid: "learn.azure.migrate-dotnet-apps-azure" },
  "migrate-linux-postgres-azure": { skill: "cloud-computing", uid: "learn.migrate-linux-postgres-azure" },
  "migrate-servers-workloads-premises-hybrid-environments": { skill: "cloud-computing", uid: "learn.wwl.migrate-servers-workloads-premises-hybrid-environments" },
  "migrate-sql-workloads-azure": { skill: "cloud-computing", uid: "learn.wwl.migrate-sql-workloads-to-azure" },
  "monitor-troubleshoot-windows-server-environments": { skill: "cloud-computing", uid: "learn.wwl.monitor-troubleshoot-windows-server-environments" },
  "explore-microsoft-dev-box-improve-developer-productivity": { skill: "cloud-computing", uid: "learn.wwl.explore-microsoft-dev-box-improve-developer-productivity" },
  "devops-dojo-white-belt-foundation": { skill: "project-management", uid: "learn.wwl.devops-dojo-white-belt-foundation" },
  "az-400-develop-instrumentation-strategy": { skill: "cloud-computing", uid: "learn.az-400-develop-instrumentation-strategy" }
} as const;
const EXACT_BATCH_PATHS = {
  "batch-2": BATCH_2_PATHS,
  "batch-3": BATCH_3_PATHS,
  "batch-4": BATCH_4_PATHS,
  "batch-5": BATCH_5_PATHS,
  "batch-6": BATCH_6_PATHS,
  "batch-7": BATCH_7_PATHS,
  "batch-8": BATCH_8_PATHS,
  "batch-9": BATCH_9_PATHS,
  "batch-10": BATCH_10_PATHS,
  "batch-11": BATCH_11_PATHS,
  "batch-12": BATCH_12_PATHS,
  "batch-13": BATCH_13_PATHS,
  "batch-14": BATCH_14_PATHS
} as const;
export type MicrosoftBatch = "canary" | keyof typeof EXACT_BATCH_PATHS;
export type MicrosoftPathSlug = keyof typeof CANARY_PATHS | keyof typeof BATCH_2_PATHS | keyof typeof BATCH_3_PATHS | keyof typeof BATCH_4_PATHS | keyof typeof BATCH_5_PATHS | keyof typeof BATCH_6_PATHS | keyof typeof BATCH_7_PATHS | keyof typeof BATCH_8_PATHS | keyof typeof BATCH_9_PATHS | keyof typeof BATCH_10_PATHS | keyof typeof BATCH_11_PATHS | keyof typeof BATCH_12_PATHS | keyof typeof BATCH_13_PATHS | keyof typeof BATCH_14_PATHS;
type Slug = MicrosoftPathSlug;
export const readMicrosoftBatch = (value: string = "canary"): MicrosoftBatch => {
  if (value !== "canary" && value !== "batch-2" && value !== "batch-3" && value !== "batch-4" && value !== "batch-5" && value !== "batch-6" && value !== "batch-7" && value !== "batch-8" && value !== "batch-9" && value !== "batch-10" && value !== "batch-11" && value !== "batch-12" && value !== "batch-13" && value !== "batch-14") {
    throw new Error("Unknown Microsoft batch.");
  }
  return value;
};
export const isMicrosoftPathSlug = (slug: string): slug is Slug =>
  Object.hasOwn(CANARY_PATHS, slug) || Object.hasOwn(BATCH_2_PATHS, slug) || Object.hasOwn(BATCH_3_PATHS, slug) || Object.hasOwn(BATCH_4_PATHS, slug) || Object.hasOwn(BATCH_5_PATHS, slug) || Object.hasOwn(BATCH_6_PATHS, slug) || Object.hasOwn(BATCH_7_PATHS, slug) || Object.hasOwn(BATCH_8_PATHS, slug) || Object.hasOwn(BATCH_9_PATHS, slug) || Object.hasOwn(BATCH_10_PATHS, slug) || Object.hasOwn(BATCH_11_PATHS, slug) || Object.hasOwn(BATCH_12_PATHS, slug) || Object.hasOwn(BATCH_13_PATHS, slug) || Object.hasOwn(BATCH_14_PATHS, slug);
export const microsoftBatchForSlug = (slug: Slug): MicrosoftBatch => {
  if (Object.hasOwn(CANARY_PATHS, slug)) return "canary";
  if (Object.hasOwn(BATCH_2_PATHS, slug)) return "batch-2";
  if (Object.hasOwn(BATCH_3_PATHS, slug)) return "batch-3";
  if (Object.hasOwn(BATCH_4_PATHS, slug)) return "batch-4";
  if (Object.hasOwn(BATCH_5_PATHS, slug)) return "batch-5";
  if (Object.hasOwn(BATCH_6_PATHS, slug)) return "batch-6";
  if (Object.hasOwn(BATCH_7_PATHS, slug)) return "batch-7";
  if (Object.hasOwn(BATCH_8_PATHS, slug)) return "batch-8";
  if (Object.hasOwn(BATCH_9_PATHS, slug)) return "batch-9";
  if (Object.hasOwn(BATCH_10_PATHS, slug)) return "batch-10";
  if (Object.hasOwn(BATCH_11_PATHS, slug)) return "batch-11";
  if (Object.hasOwn(BATCH_12_PATHS, slug)) return "batch-12";
  if (Object.hasOwn(BATCH_13_PATHS, slug)) return "batch-13";
  if (Object.hasOwn(BATCH_14_PATHS, slug)) return "batch-14";
  throw new Error("Unknown Microsoft learning path.");
};
type ExactPath = { uid: string; skill: string };
const exactPathForSlug = (slug: Slug) => {
  const batch = microsoftBatchForSlug(slug);
  return batch === "canary" ? undefined : (EXACT_BATCH_PATHS[batch] as Partial<Record<Slug, ExactPath>>)[slug]!;
};
export const microsoftExpectedUid = (slug: Slug) => exactPathForSlug(slug)?.uid;
const skillForSlug = (slug: Slug) =>
  (CANARY_PATHS as Partial<Record<Slug, string>>)[slug] ?? exactPathForSlug(slug)!.skill;
export const microsoftBatchPaths = (batch: MicrosoftBatch) =>
  Object.keys(batch === "canary" ? CANARY_PATHS : EXACT_BATCH_PATHS[batch]) as Slug[];
type Level = "beginner" | "intermediate" | "advanced";
// Per invocation ceiling, not the combined mapper size.
export const MICROSOFT_AVAILABLE_PILOT_PATHS = Object.keys(CANARY_PATHS).length;
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const microsoftCourseId = (uid: string) => "microsoft-learn-" + sha256(uid).slice(0, 24);
export const microsoftCanonicalCourseUrl = (slug: Slug) => "https://learn.microsoft.com/en-us/training/paths/" + slug + "/";
const sourcePath = (slug: Slug) => "learn-pr/paths/" + slug + "/index.yml";
const evidenceUrl = (slug: Slug) => REPO + "/blob/" + MICROSOFT_REVISION + "/" + sourcePath(slug);

const scalar = (raw: string) => {
  const value = raw.trim();
  if (value.startsWith('"')) {
    try {
      const parsed: unknown = JSON.parse(value);
      return typeof parsed === "string" ? parsed : null;
    } catch { return null; }
  }
  if (/^'(?:[^']|'')*'$/.test(value)) return value.slice(1, -1).replace(/''/g, "'");
  if (/^[!&*#|>{"'\[\]?,%@]/.test(value) || /\s#|:\s/.test(value)) return null;
  return value;
};

// A deliberately restricted projection of the pinned provider's LearningPath
// format. Reject unsupported representations, duplicates and YAML directives.
export const parseMicrosoftLearningPath = (body: string) => {
  const lines = body.replace(/^\uFEFF/, "").split(/\r?\n/);
  if (lines[0] !== "### YamlMime:LearningPath") return null;
  // Do not accept root quoted/explicit keys, document boundaries or merge keys:
  // these could otherwise express a hidden flag the projection does not see.
  if (lines.some((line) => /^(?:["'?%]|:\s|---(?:\s|$)|\.\.\.(?:\s|$))|^\s*<<\s*:/.test(line))) return null;
  const section = (key: string) => lines.flatMap((line, i) => new RegExp("^" + key + "\\s*:").test(line) ? [i] : []);
  const uidLines = section("uid");
  const titleLines = section("title");
  const levels = section("levels");
  if (uidLines.length !== 1 || titleLines.length !== 1 || levels.length !== 1) return null;
  const valueAfterKey = (line: string) => line.slice(line.indexOf(":") + 1);
  const uid = scalar(valueAfterKey(lines[uidLines[0]]));
  const title = scalar(valueAfterKey(lines[titleLines[0]]));
  const levelItems: string[] = [];
  for (const line of lines.slice(levels[0] + 1)) {
    if (/^\s*(?:#.*)?$/.test(line)) continue;
    if (/^[A-Za-z][A-Za-z0-9._-]*\s*:/.test(line)) break;
    levelItems.push(line);
  }
  const level = levelItems.length === 1
    ? /^(?: {2})?- (beginner|intermediate|advanced)\s*$/.exec(levelItems[0])?.[1] as Level | undefined
    : undefined;
  if (!uid || !/^learn(?:-wwl)?(?:\.[a-z0-9][a-z0-9-]*){1,12}$/.test(uid) ||
      !title || title.length > 200 || /[\x00-\x1f]/.test(title) ||
      !/^levels:\s*$/.test(lines[levels[0]]) || !level) return null;
  const hidden = section("hidden");
  if (hidden.length > 1 || hidden.some((i) => !/^hidden: false\s*$/.test(lines[i]))) return null;
  const retired = lines.filter((line) => /^\s*(?:gs-retired\.data|'gs-retired\.data'|"gs-retired\.data")\s*:/.test(line));
  if (retired.length > 1 || retired.some((line) => !/^  gs-retired\.data: null\s*$/.test(line))) return null;
  return { uid, title, level };
};

// A date-valued upstream retirement marker is distinct from hidden or absent.
// Reuse the same restricted identity projection, excluding all ambiguous YAML.
const parseExplicitRetirement = (body: string) => {
  const lines = body.replace(/^\uFEFF/, "").split(/\r?\n/);
  const hits = (pattern: RegExp) => lines.flatMap((line, i) => pattern.test(line) ? [i] : []);
  const metadata = hits(/^metadata:\s*$/);
  const retirement = hits(/^\s*(?:gs-retired\.data|'gs-retired\.data'|"gs-retired\.data")\s*:/);
  const hidden = hits(/^hidden\s*:/);
  if (metadata.length !== 1 || retirement.length !== 1 || hidden.length > 1) return null;
  const ix = retirement[0];
  if (ix <= metadata[0] || lines.slice(metadata[0] + 1, ix).some((line) => /^(?:\S[^:]*:|- )/.test(line))) return null;
  const day = /^  gs-retired\.data: (\d{4}-\d{2}-\d{2})\s*$/.exec(lines[ix])?.[1];
  if (!day) return null;
  const value = new Date(day);
  if (!Number.isFinite(value.getTime()) || value.toISOString().slice(0, 10) !== day) return null;
  lines[ix] = "  gs-retired.data: null";
  if (hidden.length === 1 && /^hidden: true\s*$/.test(lines[hidden[0]])) lines[hidden[0]] = "";
  const parsed = parseMicrosoftLearningPath(lines.join("\n"));
  return parsed ? { uid: parsed.uid, day } : null;
};

export type MicrosoftPathObservation = {
  slug: Slug;
  parsed: ReturnType<typeof parseMicrosoftLearningPath>;
  directAvailable: boolean;
  sourceRecordDigest: string | null;
  canonicalStatus?: number;
  retired?: { uid: string; day: string };
  reason?: "repository_unavailable" | "unsupported_source_yaml" | "canonical_not_direct" | "request_failed";
};

export const readMicrosoftSourceDocument = async (response: Response) => {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Missing GitHub response body.");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let result = "";
  try {
    for (;;) {
      const item = await reader.read();
      if (item.done) return result + decoder.decode();
      bytes += item.value.byteLength;
      if (bytes > MAX_DOCUMENT_BYTES) throw new Error("Learning path YAML exceeds byte budget.");
      result += decoder.decode(item.value, { stream: true });
    }
  } finally { await reader.cancel(); }
};

// Refresh may select only already accepted slugs and pins a single validated
// upstream revision. The first isolated pilot keeps its original fixed pin.
export const fetchMicrosoftLearnPaths = async ({
  limit, fetchImpl = fetch, revision = MICROSOFT_REVISION, acceptedSlugs, batch = "canary"
}: {
  limit: number;
  fetchImpl?: typeof fetch;
  revision?: string;
  acceptedSlugs?: ReadonlyArray<Slug>;
  batch?: MicrosoftBatch;
}) => {
  if (!Number.isInteger(limit) || limit < 20 || limit > 50) throw new Error("Invalid pilot limit.");
  if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error("A full Microsoft source commit is required.");
  const slugs = acceptedSlugs
    ? [...acceptedSlugs]
    : batch === "canary" ? microsoftBatchPaths(batch).slice(0, limit) : microsoftBatchPaths(batch);
  // For a named exact cohort, cardinality + membership + uniqueness imply the exact set.
  if (!slugs.length || slugs.length > limit || slugs.length > MICROSOFT_AVAILABLE_PILOT_PATHS ||
      (batch !== "canary" && slugs.length !== microsoftBatchPaths(batch).length) ||
      new Set(slugs).size !== slugs.length || slugs.some((slug) => !isMicrosoftPathSlug(slug) || microsoftBatchForSlug(slug) !== batch)) {
    throw new Error("Invalid bounded Microsoft source paths.");
  }
  const results: MicrosoftPathObservation[] = [];
  let requests = 0;
  const observe = async (slug: Slug): Promise<MicrosoftPathObservation> => {
    const blocked = { slug, parsed: null, directAvailable: false, sourceRecordDigest: null };
    const get = async (url: string, method: "HEAD" | "GET") => {
      for (let attempt = 1; attempt <= MICROSOFT_MAX_ATTEMPTS; attempt++) {
        requests++;
        try {
          const reply = await fetchImpl(url, {
            method, redirect: "manual", signal: AbortSignal.timeout(MICROSOFT_REQUEST_TIMEOUT_MS)
          });
          if (attempt === MICROSOFT_MAX_ATTEMPTS || (reply.status !== 429 && reply.status < 500)) return reply;
          await reply.body?.cancel();
        } catch (error) {
          if (attempt === MICROSOFT_MAX_ATTEMPTS) throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      throw new Error("Unreachable request state.");
    };
    try {
      const rawUrl = RAW + "/" + revision + "/" + sourcePath(slug);
      const response = await get(rawUrl, "GET");
      if (response.status !== 200 || (response.url && response.url !== rawUrl)) {
        await response.body?.cancel();
        return { ...blocked, reason: "repository_unavailable" };
      }
      const body = await readMicrosoftSourceDocument(response);
      const sourceRecordDigest = sha256(body);
      const parsed = parseMicrosoftLearningPath(body);
      // Only the accepted-ID refresh asks for corroborating HTTP retirement.
      const retired = !parsed && acceptedSlugs ? parseExplicitRetirement(body) : null;
      const expectedUid = microsoftExpectedUid(slug);
      if (expectedUid && ((parsed && parsed.uid !== expectedUid) || (retired && retired.uid !== expectedUid))) {
        return { ...blocked, sourceRecordDigest, reason: "unsupported_source_yaml" };
      }
      if (!parsed && !retired) return { ...blocked, sourceRecordDigest, reason: "unsupported_source_yaml" };
      const directUrl = microsoftCanonicalCourseUrl(slug);
      try {
        const canonical = await get(directUrl, "HEAD");
        const directResponse = !canonical.url || canonical.url === directUrl;
        const directAvailable = parsed !== null && canonical.status === 200 && directResponse;
        return {
          slug, parsed, directAvailable, sourceRecordDigest,
          ...(directResponse ? { canonicalStatus: canonical.status } : {}),
          ...(retired ? { retired } : {}),
          ...(directAvailable ? {} : { reason: "canonical_not_direct" as const })
        };
      } catch {
        return { slug, parsed, directAvailable: false, sourceRecordDigest, reason: "request_failed" };
      }
    } catch { return { ...blocked, reason: "request_failed" }; }
  };
  for (let i = 0; i < slugs.length; i += WORKERS) {
    results.push(...await Promise.all(slugs.slice(i, i + WORKERS).map(observe)));
  }
  return {
    response: { count: results.filter((r) => r.parsed && r.directAvailable).length, results },
    attempts: requests,
    requestUrl: REPO + "/tree/" + revision + "/learn-pr/paths",
    revision,
    mode: "live" as const
  };
};

export const buildMicrosoftLearnCandidateInput = (
  resources: MicrosoftPathObservation[],
  { asOf, receivedAt, batchId }: { asOf: string; receivedAt: string; batchId: string }
) => ({
  batchId,
  receivedAt,
  candidates: resources.map(({ slug, parsed, directAvailable, sourceRecordDigest, reason }) => {
    const uid = parsed?.uid ?? null;
    const valid = parsed !== null && directAvailable;
    const url = microsoftCanonicalCourseUrl(slug);
    const origin = evidenceUrl(slug);
    const id = uid ? microsoftCourseId(uid) : "microsoft-learn-quarantine-" + slug;
    return {
      candidateId: MICROSOFT_SOURCE_ID + ":" + slug,
      proposedCourseId: id,
      sourceIdentity: { sourceId: MICROSOFT_SOURCE_ID, providerCourseId: uid },
      platform: "Microsoft Learn",
      provider: "Microsoft",
      canonicalSourceUrl: url,
      observedAt: asOf,
      discoveredAt: asOf,
      course: {
        id, platform: "Microsoft Learn", title: parsed?.title ?? "", url,
        skillSlug: skillForSlug(slug), level: parsed?.level ?? "unknown",
        durationHours: null, language: "unknown", priceModel: valid ? "free" : "unknown",
        priceAmount: valid ? 0 : null, currency: valid ? "USD" : null, priceInterval: null,
        rating: null, reviewCount: null, certificate: null, lastUpdatedAt: null,
        shortDescription: null, syllabusBullets: [], prerequisitesBullets: [], source: "other"
      },
      fieldEvidence: [
        { field: "title", sourceUrl: origin, observedAt: asOf },
        { field: "level", sourceUrl: origin, observedAt: asOf },
        { field: "platform", sourceUrl: url, observedAt: asOf },
        { field: "sourceUrl", sourceUrl: url, observedAt: asOf },
        { field: "availability", sourceUrl: url, observedAt: asOf },
        { field: "pricingOptions", sourceUrl: FAQ, observedAt: MICROSOFT_PRICING_VERIFIED_AT }
      ],
      pricingEvidence: valid ? [{
        id: id + "-free-training", model: "free", amount: 0, currency: "USD",
        normalizedUsdAmount: 0, qualifier: "exact", cadence: "other",
        scope: "Microsoft Learn self-paced training only",
        normalizationBasis: "provider_published_usd", actionUrl: url,
        evidenceUrls: [FAQ, url], observedAt: MICROSOFT_PRICING_VERIFIED_AT, referenceMarket: null,
        accessContext: "public_provider_page",
        conditions: "Free self-paced training. This does not include certification exams or separately billed services."
      }] : [],
      availability: { status: valid ? "current" as const : "unknown" as const, evidenceUrls: [url, origin], observedAt: asOf },
      sourceMetadata: {
        courseId: id, sourceUrl: url, sourceType: "official_provider_repository",
        verificationStatus: valid ? "partially_verified" : "pending",
        publicationStatus: "published", lastVerifiedAt: asOf,
        verifiedFields: { title: valid, platform: valid, sourceUrl: valid, availability: valid,
          price: valid, pricingOptions: valid, level: valid, certificate: false, duration: false,
          language: false },
        sourceCategory: skillForSlug(slug), sourceRevision: MICROSOFT_REVISION, sourceRecordDigest,
        ...(reason ? { discoveryIssue: reason } : {}),
        attribution: { creator: "Microsoft", sourceUrl: origin, license: "CC BY 4.0", licenseUrl: LICENSE,
          changes: "Selected and normalized factual learning path fields." },
        notes: "Microsoft Learn repository listing metadata, CC BY 4.0. Isolated pilot only. No Microsoft endorsement or asset reuse."
      }
    };
  })
});
