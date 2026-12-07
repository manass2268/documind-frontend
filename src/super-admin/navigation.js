export const SIDEBAR_SECTIONS = [
  {
    title: "OVERVIEW",
    items: [
      { id: "command-center", label: "Command Center", phase: 1 },
      { id: "website-overview", label: "Website Overview", phase: 7 },
      { id: "live-activity", label: "Live Activity", phase: 6 },
      { id: "analytics-reports", label: "Analytics & Reports", phase: 5 },
      { id: "system-health", label: "System Health", phase: 6 },
    ],
  },
  {
    title: "USER & ACCESS",
    items: [
      { id: "all-users", label: "All Users", phase: 2 },
      { id: "admins-roles", label: "Admins & Roles", phase: 4 },
      { id: "permissions", label: "Permissions", phase: 4 },
      { id: "sessions-devices", label: "Sessions & Devices", phase: 6 },
      { id: "invitations", label: "Invitations", phase: 4 },
      { id: "audit-logs", label: "Audit Logs", phase: 6 },
    ],
  },
  {
    title: "AI & PROCESSING",
    items: [
      { id: "ai-model-control", label: "AI Model Control", phase: 5 },
      { id: "ocr-document-engine", label: "OCR & Document Engine", phase: 5 },
      { id: "rag-knowledge-base", label: "RAG & Knowledge Base", phase: 5 },
      { id: "processing-queue", label: "Processing Queue", phase: 5 },
      { id: "ai-usage-performance", label: "AI Usage & Performance", phase: 5 },
    ],
  },
  {
    title: "DOCUMENTS & CONTENT",
    items: [
      { id: "document-monitoring", label: "Document Monitoring", phase: 5 },
      { id: "website-cms", label: "Website CMS", phase: 7 },
      { id: "feature-management", label: "Feature Management", phase: 7 },
      { id: "notifications", label: "Notifications", phase: 7 },
    ],
  },
  {
    title: "PLATFORM & SERVICES",
    items: [
      { id: "database-explorer", label: "Database Explorer", phase: 3 },
      { id: "api-management", label: "API Management", phase: 6 },
      { id: "storage-files", label: "Storage & Files", phase: 5 },
      { id: "backups-restore", label: "Backups & Restore", phase: 6 },
      { id: "deployments", label: "Deployments", phase: 6 },
    ],
  },
  {
    title: "BUSINESS",
    items: [
      { id: "subscriptions", label: "Subscriptions", phase: 7 },
      { id: "plans-pricing", label: "Plans & Pricing", phase: 7 },
      { id: "payments-revenue", label: "Payments & Revenue", phase: 7 },
      { id: "coupons", label: "Coupons", phase: 7 },
    ],
  },
  {
    title: "SECURITY",
    items: [
      { id: "threat-monitoring", label: "Threat Monitoring", phase: 6 },
      { id: "security-logs", label: "Security Logs", phase: 6 },
      { id: "access-control", label: "Access Control", phase: 4 },
      { id: "compliance", label: "Compliance", phase: 6 },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      { id: "global-configuration", label: "Global Configuration", phase: 7 },
      { id: "automation", label: "Automation", phase: 7 },
      { id: "maintenance-mode", label: "Maintenance Mode", phase: 7 },
      { id: "disaster-recovery", label: "Disaster Recovery", phase: 6 },
    ],
  },
];

export const QUICK_ACTIONS = [
  {
    id: "add-user",
    label: "Add User",
    targetModule: "all-users",
    critical: false,
  },
  {
    id: "create-admin",
    label: "Create Admin",
    targetModule: "admins-roles",
    critical: false,
  },
  {
    id: "manage-roles",
    label: "Manage Roles",
    targetModule: "permissions",
    critical: false,
  },
  {
    id: "view-database",
    label: "View Database",
    targetModule: "database-explorer",
    critical: false,
  },
  {
    id: "view-audit-logs",
    label: "View Audit Logs",
    targetModule: "audit-logs",
    critical: false,
  },
  {
    id: "maintenance-mode",
    label: "Enable Maintenance Mode",
    targetModule: "maintenance-mode",
    critical: true,
  },
  {
    id: "manage-features",
    label: "Manage Features",
    targetModule: "feature-management",
    critical: false,
  },
  {
    id: "system-health",
    label: "View System Health",
    targetModule: "system-health",
    critical: false,
  },
  {
    id: "backup-db",
    label: "Backup Database",
    targetModule: "backups-restore",
    critical: true,
  },
];
