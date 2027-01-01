export type WorkspaceId = 'ws-tuan' | 'ws-binh-an' | 'ws-hung';
export type RoleId = 'tuan' | 'mai' | 'hung' | 'khanh' | 'lan';
export type PeriodKey = '2026-11' | '2026-12-02';
export type ProposalStatus = 'draft' | 'pending' | 'approved' | 'returned';
export type ExecutionStatus = 'not_started' | 'in_progress' | 'waiting_evidence' | 'completed';
export type QaFaultId =
  | 'shopee_disconnected'
  | 'missing_cogs'
  | 'session_expired'
  | 'revoked_permission'
  | 'settings_conflict_v5';

export interface RolePermissions {
  canViewFinance: boolean;
  canPropose: boolean;
  canApprove: boolean;
  canManageData: boolean;
  canManageShifts: boolean;
  canAdminWorkspace: boolean;
}

export interface InvitedSession {
  inviteId: string;
  name: string;
  roleLabel: string;
  maskedPhone: string;
  workspaceId: WorkspaceId;
  branchId: string | 'all';
  permissions: RolePermissions;
}

export interface UserPersona {
  id: RoleId;
  name: string;
  roleLabel: string;
  maskedPhone: string;
  workspaceId: WorkspaceId;
  defaultBranchId: string | 'all';
  permissions: RolePermissions;
}

export interface Workspace {
  id: WorkspaceId;
  name: string;
  legalTitle: string;
  industryLabel: string;
  branchCountLabel: string;
  supportsMultiBranchScope: boolean;
  supportsReportsLibrary: boolean;
  supportsActivityFeed: boolean;
}

export interface Branch {
  id: string;
  workspaceId: WorkspaceId;
  name: string;
  isPrimarySample?: boolean;
}

/** Profit fields are FORBIDDEN here; always derived via computeFinance(). All monetary fields are exact integer VND (₫). */
export interface FinanceChannelLine {
  channel: 'pos' | 'shopee' | 'tiktok' | 'combined';
  label: string;
  revenueVnd: number;
  orders: number;
  returns: number;
  cogsVnd: number;
  operatingVnd: number;
  platformFeeVnd: number;
  adsVnd: number;
}

export interface FinanceRecord {
  id: string;
  workspaceId: WorkspaceId;
  branchId: string;
  period: PeriodKey;
  channels: FinanceChannelLine[];
}

export interface ComputedFinance {
  revenueVnd: number;
  orders: number;
  returns: number;
  cogsVnd: number;
  operatingVnd: number;
  platformFeeVnd: number;
  adsVnd: number;
  grossProfitVnd: number;
  totalExpenseVnd: number;
  netProfitVnd: number;
}

export interface ProductSku {
  id: string;
  code: string;
  workspaceId: WorkspaceId;
  name: string;
  unit: 'cái' | 'hộp' | 'lon' | 'bịch' | 'chai' | 'tuýp' | 'thỏi';
  unitCostVnd: number | null;
  retailPriceVnd: number;
  tiedCapitalVnd: number;
  stockAgeDays?: number;
  dailyVelocity: number;
  isSlowMoving?: boolean;
  sourceLabel: string;
  syncedAt: string;
  branchStock: Record<string, number>;
}

export interface ProposalHistoryItem {
  id: string;
  time: string;
  actor: string;
  action: string;
  note?: string;
}

export interface Proposal {
  id: string;
  workspaceId: WorkspaceId;
  type: 'replenish' | 'transfer' | 'combo' | 'clearance';
  typeLabel: string;
  title: string;
  summary: string;
  impactSummary: string;
  branchLabel: string;
  skuCodes: string[];
  totalUnits: number;
  tiedCapitalVnd?: number;
  createdBy: RoleId;
  designatedApprover: RoleId | null;
  decidedBy: RoleId | null;
  dueLabel: string | null;
  status: ProposalStatus;
  executionStatus: ExecutionStatus;
  evidenceTarget:
    | { kind: 'drawer'; evidenceId: string }
    | { kind: 'route'; to: string; evidenceId: string };
  history: ProposalHistoryItem[];
}

export interface ActionTaskHistoryItem {
  id: string;
  time: string;
  actor: string;
  action: string;
}

export interface ActionTask {
  id: string;
  code: string;
  workspaceId: WorkspaceId;
  title: string;
  branchLabel: string;
  skuCode: string;
  expectedQty: number;
  countedQty: number | null;
  unit: string;
  assignedByLabel: string;
  assigneeId: RoleId;
  status: 'ready' | 'waiting_evidence' | 'completed';
  acknowledgedAt?: string | null;
  acknowledgedBy?: string | null;
  restrictedToRoles?: RoleId[];
  evidenceId: string;
  history: ActionTaskHistoryItem[];
}

export interface DataSource {
  id: string;
  workspaceId: WorkspaceId;
  key: 'kiotviet' | 'shopee' | 'tiktok' | 'sapo';
  name: string;
  description: string;
  status: 'connected' | 'degraded' | 'syncing' | 'disconnected' | 'unused';
  lastSyncAt: string | null;
  recordCountLabel: string;
  statusDetail: string;
  missingOrdersCount?: number;
  recoveredOrdersCount?: number;
}

export interface SkuCandidate {
  code: string;
  name: string;
  priceVnd: number;
}

export interface SkuPair {
  id: string;
  workspaceId: WorkspaceId;
  sourceSystem: string;
  sourceName: string;
  sourceCode: string;
  targetSystem: string;
  targetName: string | null;
  targetCode: string | null;
  matchReason: string;
  confidence: 'high' | 'review' | 'low';
  status: 'suggested' | 'conflict' | 'merged' | 'undone';
  candidates?: SkuCandidate[];
  conflictDetail?: string;
  affectedOrders?: number;
  affectedValueVnd?: number;
}

export interface ShiftHandoverItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface ShiftReport {
  id: string;
  workspaceId: WorkspaceId;
  branchId: string;
  shiftName: string;
  dateLabel: string;
  timeRange: string;
  managerName: string;
  revenueVnd: number;
  orders: number;
  returns: number;
  syncedAt: string;
  status: 'draft' | 'sent' | 'handover_pending' | 'handover_accepted';
  notes: string;
  priorityItems: string[];
  handoverItems: ShiftHandoverItem[];
  handoverAcceptedBy?: string;
  handoverFromLabel?: string;
}

export interface ReportSnapshot {
  id: string;
  workspaceId: WorkspaceId;
  version: 'v1' | 'v2' | 'v3';
  title: string;
  periodLabel: string;
  scopeLabel: string;
  createdAt: string;
  createdBy: string;
  revenueLabel: string;
  netProfitLabel: string;
  pageCount: number;
  status: 'ready' | 'generating' | 'expired_pdf' | 'restricted';
  progressPct: number;
  restricted?: boolean;
  pdfExpired?: boolean;
}

export interface ActivityItem {
  id: string;
  workspaceId: WorkspaceId;
  category: 'sync' | 'sku' | 'proposal' | 'shift' | 'task';
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  restricted?: boolean;
  severity?: 'danger' | 'warning' | 'brand' | 'neutral';
  actionLabel?: string;
  actionTo?: string;
  secondaryLabel?: string;
  secondaryTo?: string;
  overlayAction?: OverlayState;
  requiresShopeeConnected?: boolean;
}

export interface WorkspaceMember {
  id: string;
  workspaceId: WorkspaceId;
  name: string;
  phone: string;
  roleLabel: string;
  branchLabel: string;
  canViewFinance: boolean;
  status: 'active' | 'pending' | 'revoked';
  expiresLabel?: string;
  inviteId?: string;
}

export interface Invitation {
  id: string;
  workspaceId: WorkspaceId;
  workspaceName: string;
  branchLabel: string;
  roleLabel: string;
  inviterName: string;
  inviterPhone: string;
  expiresAt: string;
  status: 'valid' | 'expired' | 'revoked';
  targetRoleId: RoleId;
  permissions?: RolePermissions;
  recipientName?: string;
  recipientPhone?: string;
}

export interface BusinessSettings {
  workspaceId: WorkspaceId;
  lowStockThresholdDays: number;
  slowStockThresholdDays: number;
  minProfitMarginPct: number;
  policyVersion: number;
  updatedAt: string;
  updatedBy: string;
  slowMovingCount: number;
}

export interface UserPreferences {
  language: 'vi' | 'en';
  fontSize: 'default' | 'large' | 'xlarge';
  highContrast: boolean;
  notifications: {
    zaloShiftClosing: boolean;
    assignedTasks: boolean;
    storeLowStock: boolean;
  };
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  time: string;
  metrics?: {
    label: string;
    value: string;
    tone?: 'brand' | 'warning' | 'danger' | 'neutral';
  }[];
  ctaLabel?: string;
  ctaAction?:
    | { kind: 'overlay'; overlay: OverlayState }
    | { kind: 'route'; to: string };
  verifiedBadge?: string;
  insightId?: string;
}

export interface CopilotThread {
  id: string;
  workspaceId: WorkspaceId;
  title: string;
  preview: string;
  updatedAt: string;
  messages: CopilotMessage[];
}

export interface SavedInsight {
  id: string;
  workspaceId: WorkspaceId;
  title: string;
  summary: string;
  valueLabel: string;
  sourceLabel: string;
  savedAt: string;
  originTo: string;
}

export interface EvidenceItem {
  id: string;
  workspaceId: WorkspaceId;
  kind: 'revenue' | 'stock';
  title: string;
  subtitle: string;
  sourceSystem: string;
  syncedAt: string;
  periodLabel?: string;
  branchLabel?: string;
  rows: {
    label: string;
    value: string;
    tone?: 'brand' | 'warning' | 'danger' | 'neutral';
  }[];
  totalLabel?: string;
  totalValue?: string;
  skuCode?: string;
  shareText?: string;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'brand' | 'success' | 'warning' | 'danger' | 'neutral';
  workspaceId?: WorkspaceId;
}

export interface ProposalDraftPatch {
  title?: string;
  totalUnits?: number;
  branchLabel?: string;
  summary?: string;
  impactSummary?: string;
  tiedCapitalVnd?: number;
}

export type InfoModalPreset =
  | 'no-sample-generic'
  | 'no-sample-tuan'
  | 'defer-task'
  | 'request-invite-annhien'
  | 'duplicate-workspace'
  | 'export-v2-done'
  | 'archived-v2-preview';

export type OverlayState =
  | { type: 'scope-switcher' }
  | { type: 'evidence'; evidenceId: string }
  | {
      type: 'proposal-preview';
      proposalId: string;
      step: 'preview' | 'recorded';
      draftPatch?: ProposalDraftPatch;
    }
  | { type: 'handover-readonly'; shiftId: string }
  | { type: 'info-modal'; preset: InfoModalPreset };

export interface SeedData {
  workspaces: Workspace[];
  branches: Branch[];
  personas: UserPersona[];
  financeRecords: FinanceRecord[];
  skus: ProductSku[];
  proposals: Proposal[];
  tasks: ActionTask[];
  sources: DataSource[];
  skuPairs: SkuPair[];
  shifts: ShiftReport[];
  reports: ReportSnapshot[];
  activities: ActivityItem[];
  members: WorkspaceMember[];
  invitations: Invitation[];
  businessSettings: BusinessSettings[];
  copilotThreads: CopilotThread[];
  savedInsights: SavedInsight[];
  evidences: EvidenceItem[];
}

export type SeedFragment = Partial<SeedData>;
