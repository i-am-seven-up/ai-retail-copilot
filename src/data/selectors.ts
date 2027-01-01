import type {
  ActionTask,
  ActivityItem,
  Branch,
  BusinessSettings,
  ComputedFinance,
  CopilotThread,
  DataSource,
  EvidenceItem,
  FinanceRecord,
  InvitedSession,
  PeriodKey,
  ProductSku,
  Proposal,
  QaFaultId,
  ReportSnapshot,
  RoleId,
  SavedInsight,
  ShiftReport,
  SkuPair,
  UserPersona,
  Workspace,
  WorkspaceId,
  WorkspaceMember,
} from './types';

export interface DemoReadableState {
  activeRoleId: RoleId;
  activeWorkspaceId: WorkspaceId;
  selectedBranchId: string | 'all';
  invitedSession?: InvitedSession | null;
  activeQaFaults: QaFaultId[];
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
  businessSettings: BusinessSettings[];
  copilotThreads: CopilotThread[];
  savedInsights: SavedInsight[];
  evidences: EvidenceItem[];
}

export function formatVnd(vnd: number): string {
  const sign = vnd < 0 ? '−' : '';
  const abs = Math.abs(Math.round(vnd));
  return `${sign}${abs.toLocaleString('vi-VN')} ₫`;
}

export function formatTr(vnd: number, opts?: { signed?: boolean }): string {
  const tenths = Math.round(Math.abs(vnd) / 100_000);
  const sign = vnd < 0 ? '−' : opts?.signed && tenths > 0 ? '+' : '';
  if (tenths % 10 === 0) {
    return `${sign}${Math.floor(tenths / 10).toLocaleString('vi-VN')} tr ₫`;
  }
  return `${sign}${(tenths / 10).toLocaleString('vi-VN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} tr ₫`;
}

export function formatTy(vnd: number): string {
  const hundredths = Math.round(Math.abs(vnd) / 10_000_000);
  const sign = vnd < 0 ? '−' : '';
  return `${sign}${(hundredths / 100).toFixed(2).replace('.', ',')} tỷ ₫`;
}

export function computeFinance(records: FinanceRecord[]): ComputedFinance {
  let revenueVnd = 0;
  let orders = 0;
  let returns = 0;
  let cogsVnd = 0;
  let operatingVnd = 0;
  let platformFeeVnd = 0;
  let adsVnd = 0;

  for (const rec of records) {
    for (const ch of rec.channels) {
      revenueVnd += ch.revenueVnd;
      orders += ch.orders;
      returns += ch.returns;
      cogsVnd += ch.cogsVnd;
      operatingVnd += ch.operatingVnd;
      platformFeeVnd += ch.platformFeeVnd;
      adsVnd += ch.adsVnd;
    }
  }

  const grossProfitVnd = revenueVnd - cogsVnd;
  const totalExpenseVnd = cogsVnd + operatingVnd + platformFeeVnd + adsVnd;
  const netProfitVnd = revenueVnd - totalExpenseVnd;

  return {
    revenueVnd,
    orders,
    returns,
    cogsVnd,
    operatingVnd,
    platformFeeVnd,
    adsVnd,
    grossProfitVnd,
    totalExpenseVnd,
    netProfitVnd,
  };
}

export function computeChannelFinance(
  records: FinanceRecord[],
  channel: 'pos' | 'shopee' | 'tiktok' | 'combined'
): ComputedFinance {
  const filtered: FinanceRecord[] = records.map((rec) => ({
    ...rec,
    channels: rec.channels.filter((ch) => ch.channel === channel),
  }));
  return computeFinance(filtered);
}

export function selectLockedBranchId(state: DemoReadableState): string | null {
  if (
    state.invitedSession &&
    state.invitedSession.workspaceId === state.activeWorkspaceId &&
    state.invitedSession.branchId !== 'all'
  ) {
    return state.invitedSession.branchId;
  }
  return null;
}

export function selectActiveUser(state: DemoReadableState): UserPersona {
  const base =
    state.personas.find((p) => p.id === state.activeRoleId) ?? state.personas[0];
  if (
    state.invitedSession &&
    state.invitedSession.workspaceId === state.activeWorkspaceId
  ) {
    return {
      ...base,
      name: state.invitedSession.name,
      roleLabel: state.invitedSession.roleLabel,
      maskedPhone: state.invitedSession.maskedPhone,
      workspaceId: state.invitedSession.workspaceId,
      defaultBranchId: state.invitedSession.branchId,
      permissions: state.invitedSession.permissions,
    };
  }
  return base;
}

export function selectActiveWorkspace(state: DemoReadableState): Workspace {
  return (
    state.workspaces.find((w) => w.id === state.activeWorkspaceId) ??
    state.workspaces[0]
  );
}

export function selectScopedBranches(state: DemoReadableState): Branch[] {
  const lockedBranchId = selectLockedBranchId(state);
  return state.branches.filter(
    (b) =>
      b.workspaceId === state.activeWorkspaceId &&
      (!lockedBranchId || b.id === lockedBranchId)
  );
}

export function selectActiveBranchLabel(state: DemoReadableState): string {
  const ws = selectActiveWorkspace(state);
  const effectiveBranchId = selectLockedBranchId(state) ?? state.selectedBranchId;
  if (effectiveBranchId === 'all') {
    return ws.branchCountLabel;
  }
  const branch = state.branches.find(
    (b) => b.id === effectiveBranchId && b.workspaceId === state.activeWorkspaceId
  );
  return branch ? branch.name : ws.branchCountLabel;
}

export function selectScopedFinance(
  state: DemoReadableState,
  period?: PeriodKey,
  branchOverride?: string | 'all'
): FinanceRecord[] {
  const lockedBranchId = selectLockedBranchId(state);
  if (
    lockedBranchId &&
    branchOverride &&
    branchOverride !== 'all' &&
    branchOverride !== lockedBranchId
  ) {
    return [];
  }
  const branchFilter = lockedBranchId ?? branchOverride ?? state.selectedBranchId;
  return state.financeRecords.filter((rec) => {
    if (rec.workspaceId !== state.activeWorkspaceId) return false;
    if (period && rec.period !== period) return false;
    if (branchFilter !== 'all' && rec.branchId !== branchFilter) return false;
    return true;
  });
}

export function selectScopedSkus(state: DemoReadableState): ProductSku[] {
  const missingCogs = state.activeQaFaults.includes('missing_cogs');
  const lockedBranchId = selectLockedBranchId(state);
  return state.skus
    .filter((s) => s.workspaceId === state.activeWorkspaceId)
    .map((sku, idx) => {
      const scopedStock = lockedBranchId
        ? { [lockedBranchId]: sku.branchStock[lockedBranchId] ?? 0 }
        : sku.branchStock;
      if (missingCogs && idx === 0) {
        return { ...sku, branchStock: scopedStock, unitCostVnd: null };
      }
      return lockedBranchId ? { ...sku, branchStock: scopedStock } : sku;
    });
}

export function selectSkuStockCount(
  sku: ProductSku,
  branchId: string | 'all'
): number {
  if (branchId === 'all') {
    return Object.values(sku.branchStock).reduce((sum, n) => sum + n, 0);
  }
  return sku.branchStock[branchId] ?? 0;
}

export function selectSkuByParam(
  state: DemoReadableState,
  idOrCode: string
): ProductSku | undefined {
  const skus = selectScopedSkus(state);
  return skus.find((s) => s.id === idOrCode || s.code === idOrCode);
}

function getLockedBranchName(state: DemoReadableState): string | null {
  const lockedBranchId = selectLockedBranchId(state);
  if (!lockedBranchId) return null;
  const branch = state.branches.find(
    (b) => b.id === lockedBranchId && b.workspaceId === state.activeWorkspaceId
  );
  return branch?.name ?? null;
}

export function selectScopedProposals(state: DemoReadableState): Proposal[] {
  const lockedBranchName = getLockedBranchName(state);
  return state.proposals.filter((p) => {
    if (p.workspaceId !== state.activeWorkspaceId) return false;
    if (lockedBranchName) {
      return p.branchLabel === lockedBranchName;
    }
    return true;
  });
}

export function selectProposalById(
  state: DemoReadableState,
  id: string
): Proposal | undefined {
  return selectScopedProposals(state).find((p) => p.id === id);
}

export function selectScopedTasks(state: DemoReadableState): ActionTask[] {
  const lockedBranchName = getLockedBranchName(state);
  return state.tasks.filter((t) => {
    if (t.workspaceId !== state.activeWorkspaceId) return false;
    if (lockedBranchName) {
      return (
        t.branchLabel === lockedBranchName ||
        t.branchLabel === selectActiveWorkspace(state).name
      );
    }
    return true;
  });
}

export function selectActionByParam(
  state: DemoReadableState,
  idOrCode: string
): ActionTask | undefined {
  return selectScopedTasks(state).find(
    (t) => t.id === idOrCode || t.code === idOrCode
  );
}

export function canApproveProposal(user: UserPersona, proposal: Proposal): boolean {
  return (
    user.permissions.canApprove &&
    user.workspaceId === proposal.workspaceId &&
    proposal.createdBy !== user.id &&
    proposal.status === 'pending'
  );
}

export function selectScopedSources(state: DemoReadableState): DataSource[] {
  const shopeeDown = state.activeQaFaults.includes('shopee_disconnected');
  return state.sources
    .filter((s) => s.workspaceId === state.activeWorkspaceId)
    .map((s) => {
      if (shopeeDown && s.key === 'shopee' && s.status !== 'unused') {
        return {
          ...s,
          status: 'degraded' as const,
          lastSyncAt: '23:40',
          statusDetail: 'Mất kết nối 23:40',
          recordCountLabel: '86 đơn từ 23:40 chưa vào báo cáo',
          missingOrdersCount: 86,
        };
      }
      return s;
    });
}

export function selectIsShopeeDegraded(state: DemoReadableState): boolean {
  const sources = selectScopedSources(state);
  return sources.some((s) => s.key === 'shopee' && s.status === 'degraded');
}

export function selectScopedSkuPairs(state: DemoReadableState): SkuPair[] {
  return state.skuPairs.filter((p) => p.workspaceId === state.activeWorkspaceId);
}

export function selectScopedShifts(state: DemoReadableState): ShiftReport[] {
  const lockedBranchId = selectLockedBranchId(state);
  return state.shifts.filter(
    (s) =>
      s.workspaceId === state.activeWorkspaceId &&
      (!lockedBranchId || s.branchId === lockedBranchId)
  );
}

export function selectScopedReports(state: DemoReadableState): ReportSnapshot[] {
  const lockedBranchName = getLockedBranchName(state);
  return state.reports.filter(
    (r) =>
      r.workspaceId === state.activeWorkspaceId &&
      (!lockedBranchName || r.scopeLabel.includes(lockedBranchName))
  );
}

export function selectScopedActivities(state: DemoReadableState): ActivityItem[] {
  const shopeeDegraded = selectIsShopeeDegraded(state);
  return state.activities
    .filter((a) => a.workspaceId === state.activeWorkspaceId)
    .map((a) => {
      if (a.requiresShopeeConnected && !shopeeDegraded) {
        return {
          ...a,
          title: 'Shopee Seller đã đồng bộ lại (08:15)',
          detail: 'Đã bổ sung đầy đủ 86 đơn hàng từ 23:40 vào báo cáo lãi ròng và tồn kho.',
          severity: 'brand' as const,
          actionLabel: 'Kiểm tra sức khỏe',
        };
      }
      return a;
    });
}

export function selectUnreadActivityCount(state: DemoReadableState): number {
  return selectScopedActivities(state).filter((a) => a.unread).length;
}

export function selectScopedMembers(state: DemoReadableState): WorkspaceMember[] {
  return state.members.filter((m) => m.workspaceId === state.activeWorkspaceId);
}

export function normalizeBusinessSettings(
  raw: Partial<BusinessSettings> | undefined,
  workspaceId: WorkspaceId
): BusinessSettings {
  const defaultLowStock = workspaceId === 'ws-binh-an' ? 3 : 7;
  const defaultMinMargin = workspaceId === 'ws-binh-an' ? 12 : 15;
  return {
    workspaceId,
    lowStockThresholdDays:
      typeof raw?.lowStockThresholdDays === 'number' &&
      Number.isFinite(raw.lowStockThresholdDays)
        ? raw.lowStockThresholdDays
        : defaultLowStock,
    slowStockThresholdDays:
      typeof raw?.slowStockThresholdDays === 'number' &&
      Number.isFinite(raw.slowStockThresholdDays)
        ? raw.slowStockThresholdDays
        : 45,
    minProfitMarginPct:
      typeof raw?.minProfitMarginPct === 'number' &&
      Number.isFinite(raw.minProfitMarginPct)
        ? raw.minProfitMarginPct
        : defaultMinMargin,
    policyVersion:
      typeof raw?.policyVersion === 'number' &&
      Number.isFinite(raw.policyVersion)
        ? raw.policyVersion
        : 1,
    updatedAt: raw?.updatedAt ?? '01/12/2026',
    updatedBy: raw?.updatedBy ?? 'Hệ thống',
    slowMovingCount:
      typeof raw?.slowMovingCount === 'number' &&
      Number.isFinite(raw.slowMovingCount)
        ? raw.slowMovingCount
        : 3,
  };
}

export function selectActiveBusinessSettings(
  state: DemoReadableState
): BusinessSettings {
  const found =
    state.businessSettings.find(
      (b) => b.workspaceId === state.activeWorkspaceId
    ) ?? state.businessSettings[0];
  return normalizeBusinessSettings(found, found?.workspaceId ?? state.activeWorkspaceId);
}

export function selectScopedCopilotThreads(
  state: DemoReadableState
): CopilotThread[] {
  return state.copilotThreads.filter(
    (t) => t.workspaceId === state.activeWorkspaceId
  );
}

export function selectScopedSavedInsights(
  state: DemoReadableState
): SavedInsight[] {
  return state.savedInsights.filter(
    (i) => i.workspaceId === state.activeWorkspaceId
  );
}

export function selectEvidenceById(
  state: DemoReadableState,
  evidenceId: string
): EvidenceItem | undefined {
  return state.evidences.find(
    (e) => e.id === evidenceId && e.workspaceId === state.activeWorkspaceId
  );
}

export function getProposalStatusLabel(proposal: Proposal): string {
  switch (proposal.status) {
    case 'draft':
      return 'Nháp';
    case 'pending':
      return 'Đã ghi nhận · Chờ duyệt';
    case 'approved':
      return 'Đã duyệt · Chưa thực hiện';
    case 'returned':
      return 'Trả về chỉnh sửa';
  }
}

export function getTaskStatusLabel(task: ActionTask): string {
  switch (task.status) {
    case 'ready':
      return 'Đã phân công';
    case 'waiting_evidence':
      return 'Chờ bằng chứng';
    case 'completed':
      return 'Hoàn thành';
  }
}
