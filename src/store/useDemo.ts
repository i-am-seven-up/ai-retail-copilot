import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildInitialSeed, CURRENT_SEED_SIGNATURE } from '../data/seed';
import {
  canApproveProposal,
  computeChannelFinance,
  computeFinance,
  formatTr,
  formatVnd,
  normalizeBusinessSettings,
  selectActiveUser,
  selectActiveWorkspace,
  selectScopedBranches,
  selectScopedFinance,
  selectScopedShifts,
  selectScopedSkus,
  selectSkuStockCount,
} from '../data/selectors';
import { DEMO_SHORT_TIME } from '../data/constants';
import type {
  CopilotMessage,
  DataSource,
  InvitedSession,
  OverlayState,
  ProposalDraftPatch,
  QaFaultId,
  RoleId,
  RolePermissions,
  SavedInsight,
  SeedData,
  ToastItem,
  UserPreferences,
  WorkspaceId,
} from '../data/types';

let idCounter = 100;
function nextId(prefix: string): string {
  idCounter += 1;
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${idCounter}-${suffix}`;
}

const reportV3Timers = new Map<WorkspaceId, number>();

function clearAllReportTimers(): void {
  for (const timerId of reportV3Timers.values()) {
    window.clearTimeout(timerId);
  }
  reportV3Timers.clear();
}

function scheduleReportV3Completion(workspaceId: WorkspaceId): void {
  if (reportV3Timers.has(workspaceId)) return;
  const timerId = window.setTimeout(() => {
    reportV3Timers.delete(workspaceId);
    useDemo.getState().completeReportV3Generation(workspaceId);
  }, 900);
  reportV3Timers.set(workspaceId, timerId);
}

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

const DEFAULT_PREFERENCES: UserPreferences = {
  language: 'vi',
  fontSize: 'default',
  highContrast: false,
  notifications: {
    zaloShiftClosing: true,
    assignedTasks: true,
    storeLowStock: true,
  },
};

function getPermissionsForInviteRole(roleLabel: string): RolePermissions {
  if (roleLabel === 'Quản lý cửa hàng' || roleLabel === 'Nhân viên ca') {
    return {
      canViewFinance: false,
      canPropose: false,
      canApprove: false,
      canManageData: false,
      canManageShifts: true,
      canAdminWorkspace: false,
    };
  }
  return {
    canViewFinance: false,
    canPropose: false,
    canApprove: false,
    canManageData: false,
    canManageShifts: false,
    canAdminWorkspace: false,
  };
}

export interface DemoStoreState extends SeedData {
  seedSignature: string;
  idSeq: number;
  activeRoleId: RoleId;
  activeWorkspaceId: WorkspaceId;
  selectedBranchId: string | 'all';
  invitedSession: InvitedSession | null;
  authStage: 'authenticated' | 'expired';
  returnToPath: string | null;
  customWorkspaces: string[];
  preferencesSaved: UserPreferences;
  preferencesDraft: UserPreferences;
  activeQaFaults: QaFaultId[];
  activeOverlay: OverlayState | null;
  toasts: ToastItem[];

  // Role / Scope / Demo
  switchRole: (roleId: RoleId) => void;
  setBranchScope: (branchId: string | 'all') => void;
  resetDemo: () => void;
  toggleQaFault: (faultId: QaFaultId) => void;

  // Auth & Onboarding
  loginWithRole: (roleId: RoleId) => void;
  triggerSessionExpiry: (returnPath: string) => void;
  reauthenticate: () => void;
  createOnboardingWorkspace: (name: string) => 'duplicate' | 'created';
  connectOnboardingSource: (sourceKey: DataSource['key']) => boolean;
  acceptInvitationViaZalo: (inviteId: string) => boolean;

  // Data Ops
  reconnectShopee: () => void;
  disconnectDataSource: (sourceId: string) => void;
  connectDataSource: (sourceId: string) => void;
  mergeSkuPairs: (pairIds: string[]) => number;
  undoSkuMerge: (pairIds: string[]) => number;
  manualMatchSkuPair: (pairId: string, targetCode: string) => void;

  // Proposals & Tasks
  openProposalPreview: (proposalId: string, draftPatch?: ProposalDraftPatch) => void;
  updateProposalDraft: (
    proposalId: string,
    patch: ProposalDraftPatch
  ) => void;
  recordProposal: (proposalId: string, draftPatch?: ProposalDraftPatch) => void;
  decideProposal: (
    proposalId: string,
    decision: 'approved' | 'returned',
    note?: string
  ) => boolean;
  acknowledgeTask: (taskId: string) => void;
  confirmStockCount: (taskId: string, countedQty: number, note?: string) => void;

  // Shifts / Reports / Activity / Admin / Copilot
  saveShiftDraft: (notes: string) => void;
  compileAndSendShift: () => void;
  acceptHandover: (shiftId: string) => void;
  startReportV3Generation: () => void;
  resumeReportV3Generation: (workspaceId?: WorkspaceId) => void;
  completeReportV3Generation: (workspaceId?: WorkspaceId) => void;
  markAllActivitiesRead: () => void;
  setPreferencesDraft: (
    patch: Partial<Omit<UserPreferences, 'notifications'>> & {
      notifications?: Partial<UserPreferences['notifications']>;
    }
  ) => void;
  commitPreferencesDraft: () => void;
  discardPreferencesDraft: () => void;
  updateBusinessThreshold: (
    days: number,
    options?: {
      slowStockThresholdDays?: number;
      minProfitMarginPct?: number;
    }
  ) => { ok: true } | { ok: false; error: string };
  inviteMember: (name: string, phone: string, roleLabel: string, branchLabel?: string) => void;
  resendMemberInvite: (id: string) => void;
  revokeMemberOrInvite: (id: string) => void;
  sendCopilotPrompt: (prompt: string, targetThreadId?: string) => string;
  deleteCopilotThread: (threadId: string) => void;
  toggleSavedInsight: (
    id: string,
    draft?: Omit<SavedInsight, 'id' | 'workspaceId' | 'savedAt'>
  ) => void;

  // UI Overlays & Toasts
  openOverlay: (overlay: OverlayState) => void;
  closeOverlay: () => void;
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

function createBaseDataState() {
  const seed = buildInitialSeed();
  return {
    ...seed,
    seedSignature: CURRENT_SEED_SIGNATURE,
    idSeq: 100,
    activeRoleId: 'tuan' as RoleId,
    activeWorkspaceId: 'ws-tuan' as WorkspaceId,
    selectedBranchId: 'all' as string | 'all',
    invitedSession: null as InvitedSession | null,
    authStage: 'authenticated' as const,
    returnToPath: null as string | null,
    customWorkspaces: [] as string[],
    preferencesSaved: DEFAULT_PREFERENCES,
    preferencesDraft: DEFAULT_PREFERENCES,
    activeQaFaults: [] as QaFaultId[],
    activeOverlay: null as OverlayState | null,
    toasts: [] as ToastItem[],
  };
}

export const STORAGE_KEY = 'ai-retail-copilot-v9';

export const useDemo = create<DemoStoreState>()(
  persist(
    (set, get) => ({
      ...createBaseDataState(),

      switchRole: (roleId) => {
        const persona = get().personas.find((p) => p.id === roleId);
        if (!persona) return;
        const identityChanged =
          roleId !== get().activeRoleId ||
          persona.workspaceId !== get().activeWorkspaceId ||
          get().invitedSession !== null;
        set({
          activeRoleId: roleId,
          activeWorkspaceId: persona.workspaceId,
          selectedBranchId: persona.defaultBranchId,
          invitedSession: null,
          activeOverlay: null,
          toasts: identityChanged ? [] : get().toasts,
        });
      },

      setBranchScope: (branchId) => {
        const invited = get().invitedSession;
        if (
          invited &&
          invited.workspaceId === get().activeWorkspaceId &&
          invited.branchId !== 'all'
        ) {
          set({ selectedBranchId: invited.branchId });
          return;
        }
        set({ selectedBranchId: branchId });
      },

      resetDemo: () => {
        clearAllReportTimers();
        idCounter = 100;
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Ignore storage removal errors in restricted environments
        }
        set({
          ...createBaseDataState(),
        });
      },

      toggleQaFault: (faultId) => {
        const current = get().activeQaFaults;
        const exists = current.includes(faultId);
        const next = exists
          ? current.filter((f) => f !== faultId)
          : [...current, faultId];
        set({
          activeQaFaults: next,
          authStage:
            faultId === 'session_expired'
              ? exists
                ? 'authenticated'
                : 'expired'
              : get().authStage,
        });
      },

      loginWithRole: (roleId) => {
        const persona = get().personas.find((p) => p.id === roleId);
        if (!persona) return;
        const identityChanged =
          roleId !== get().activeRoleId ||
          persona.workspaceId !== get().activeWorkspaceId ||
          get().invitedSession !== null;
        set({
          activeRoleId: roleId,
          activeWorkspaceId: persona.workspaceId,
          selectedBranchId: persona.defaultBranchId,
          invitedSession: null,
          authStage: 'authenticated',
          activeQaFaults: get().activeQaFaults.filter(
            (f) => f !== 'session_expired'
          ),
          activeOverlay: null,
          toasts: identityChanged ? [] : get().toasts,
        });
      },

      triggerSessionExpiry: (returnPath) => {
        const faults = get().activeQaFaults;
        set({
          authStage: 'expired',
          returnToPath: returnPath,
          activeQaFaults: faults.includes('session_expired')
            ? faults
            : [...faults, 'session_expired'],
        });
      },

      reauthenticate: () => {
        set({
          authStage: 'authenticated',
          activeQaFaults: get().activeQaFaults.filter(
            (f) => f !== 'session_expired'
          ),
        });
      },

      createOnboardingWorkspace: (name) => {
        const normalized = stripDiacritics(name);
        const existingNames = [
          ...get().workspaces.map((w) => stripDiacritics(w.name)),
          ...get().customWorkspaces.map((w) => stripDiacritics(w)),
        ];
        if (!normalized || existingNames.includes(normalized)) {
          return 'duplicate';
        }
        const identityChanged =
          get().activeRoleId !== 'tuan' ||
          get().activeWorkspaceId !== 'ws-tuan' ||
          get().invitedSession !== null;
        set({
          customWorkspaces: [...get().customWorkspaces, name.trim()],
          activeRoleId: 'tuan',
          activeWorkspaceId: 'ws-tuan',
          selectedBranchId: 'all',
          invitedSession: null,
          toasts: identityChanged ? [] : get().toasts,
        });
        return 'created';
      },

      connectOnboardingSource: (sourceKey) => {
        const state = get();
        const user = selectActiveUser(state);
        if (!user.permissions.canManageData) {
          get().pushToast(
            'Bạn không có quyền kết nối nguồn dữ liệu của cửa hàng',
            'danger'
          );
          return false;
        }
        const wsId = state.activeWorkspaceId;
        set({
          sources: state.sources.map((src) =>
            src.workspaceId === wsId && src.key === sourceKey
              ? {
                  ...src,
                  status: 'connected',
                  lastSyncAt: DEMO_SHORT_TIME,
                  statusDetail: `Đồng bộ ${DEMO_SHORT_TIME}`,
                }
              : src
          ),
        });
        return true;
      },

      acceptInvitationViaZalo: (inviteId) => {
        const inv = get().invitations.find((i) => i.id === inviteId);
        const linkedMemberRevoked = get().members.some(
          (m) => m.inviteId === inviteId && m.status === 'revoked'
        );
        if (!inv || inv.status !== 'valid' || linkedMemberRevoked) {
          get().pushToast(
            'Lời mời này đã bị thu hồi hoặc không còn hiệu lực',
            'danger'
          );
          return false;
        }
        const rolePermissions =
          inv.permissions ?? getPermissionsForInviteRole(inv.roleLabel);
        const isOperationalInvite =
          inv.roleLabel === 'Quản lý cửa hàng' || inv.roleLabel === 'Nhân viên ca';
        const resolvedRoleId: RoleId = isOperationalInvite
          ? 'mai'
          : inv.targetRoleId;
        const targetPersona =
          get().personas.find((p) => p.id === resolvedRoleId) ??
          get().personas.find((p) => p.workspaceId === inv.workspaceId) ??
          get().personas[0];
        if (!targetPersona) return false;

        const wsBranches = get().branches.filter(
          (b) => b.workspaceId === inv.workspaceId
        );
        const matchedBranch =
          wsBranches.find(
            (b) =>
              b.name === inv.branchLabel ||
              b.name.endsWith(inv.branchLabel)
          ) ?? wsBranches[0];
        const resolvedBranchId: string | 'all' =
          inv.id === 'inv-binh-an'
            ? targetPersona.defaultBranchId
            : matchedBranch?.id ?? 'all';

        const isCanonicalMaiInvite =
          inv.id === 'inv-binh-an' && inv.workspaceId === 'ws-binh-an';
        const nextInvitedSession: InvitedSession | null = isCanonicalMaiInvite
          ? null
          : {
              inviteId: inv.id,
              name: inv.recipientName ?? inv.roleLabel,
              roleLabel: inv.roleLabel,
              maskedPhone: inv.recipientPhone ?? '0937 ••• 640',
              workspaceId: inv.workspaceId,
              branchId: resolvedBranchId,
              permissions: rolePermissions,
            };

        set({
          activeRoleId: targetPersona.id,
          activeWorkspaceId: inv.workspaceId,
          selectedBranchId: resolvedBranchId,
          invitedSession: nextInvitedSession,
          authStage: 'authenticated',
          activeQaFaults: get().activeQaFaults.filter(
            (f) => f !== 'session_expired'
          ),
          activeOverlay: null,
          toasts: [],
          members: get().members.map((m) =>
            m.inviteId === inviteId
              ? { ...m, status: 'active', expiresLabel: undefined }
              : m
          ),
        });
        get().pushToast(
          `Đã tham gia ${inv.workspaceName} với vai trò ${inv.roleLabel}`,
          'success'
        );
        return true;
      },

      reconnectShopee: () => {
        const wsId = get().activeWorkspaceId;
        set({
          sources: get().sources.map((src) =>
            src.workspaceId === wsId && src.key === 'shopee'
              ? {
                  ...src,
                  status: 'connected',
                  lastSyncAt: DEMO_SHORT_TIME,
                  statusDetail: `Đồng bộ ${DEMO_SHORT_TIME}`,
                  recordCountLabel: '8.624 đơn hàng đã đồng bộ',
                  missingOrdersCount: 0,
                  recoveredOrdersCount: src.missingOrdersCount ?? 86,
                }
              : src
          ),
          activeQaFaults: get().activeQaFaults.filter(
            (f) => f !== 'shopee_disconnected'
          ),
        });
        get().pushToast('Đã kết nối lại Shopee Seller và đồng bộ 86 đơn thiếu', 'success');
      },

      disconnectDataSource: (sourceId) => {
        const wsId = get().activeWorkspaceId;
        const target = get().sources.find(
          (src) => src.workspaceId === wsId && src.id === sourceId
        );
        if (!target) return;
        set({
          sources: get().sources.map((src) =>
            src.workspaceId === wsId && src.id === sourceId
              ? {
                  ...src,
                  status: 'disconnected',
                  lastSyncAt: null,
                  statusDetail: 'Đã ngắt kết nối',
                  recordCountLabel: 'Đã ngắt kết nối · dữ liệu giữ đến 08:15',
                  missingOrdersCount: 0,
                  recoveredOrdersCount: undefined,
                }
              : src
          ),
          activeQaFaults:
            target.key === 'shopee'
              ? get().activeQaFaults.filter((f) => f !== 'shopee_disconnected')
              : get().activeQaFaults,
        });
        get().pushToast(`Đã ngắt kết nối ${target.name}`, 'warning');
      },

      connectDataSource: (sourceId) => {
        const wsId = get().activeWorkspaceId;
        const target = get().sources.find(
          (src) => src.workspaceId === wsId && src.id === sourceId
        );
        if (!target) return;
        set({
          sources: get().sources.map((src) =>
            src.workspaceId === wsId && src.id === sourceId
              ? {
                  ...src,
                  status: 'connected',
                  lastSyncAt: DEMO_SHORT_TIME,
                  statusDetail: `Đồng bộ ${DEMO_SHORT_TIME}`,
                  recordCountLabel:
                    src.key === 'kiotviet'
                      ? 'Dữ liệu POS đã đồng bộ lại lúc 08:15'
                      : '8.624 đơn hàng đã đồng bộ',
                  missingOrdersCount: 0,
                }
              : src
          ),
        });
        get().pushToast(`Đã kết nối lại ${target.name}`, 'success');
      },

      mergeSkuPairs: (pairIds) => {
        const wsId = get().activeWorkspaceId;
        let mergedCount = 0;
        set({
          skuPairs: get().skuPairs.map((pair) => {
            if (
              pair.workspaceId === wsId &&
              pairIds.includes(pair.id) &&
              pair.confidence !== 'low' &&
              pair.status !== 'merged'
            ) {
              mergedCount += 1;
              return { ...pair, status: 'merged' };
            }
            return pair;
          }),
        });
        get().pushToast(`Đã gộp ${mergedCount} · Bỏ qua 0 · Lỗi 0`, 'success');
        return mergedCount;
      },

      undoSkuMerge: (pairIds) => {
        const wsId = get().activeWorkspaceId;
        let undoneCount = 0;
        set({
          skuPairs: get().skuPairs.map((pair) => {
            if (
              pair.workspaceId === wsId &&
              pairIds.includes(pair.id) &&
              pair.status === 'merged'
            ) {
              undoneCount += 1;
              return { ...pair, status: 'undone' };
            }
            return pair;
          }),
        });
        get().pushToast(`Đã hoàn tác ${undoneCount} cặp mã hàng`, 'brand');
        return undoneCount;
      },

      manualMatchSkuPair: (pairId, targetCode) => {
        const wsId = get().activeWorkspaceId;
        set({
          skuPairs: get().skuPairs.map((pair) => {
            if (pair.workspaceId !== wsId || pair.id !== pairId) return pair;
            const candidate = pair.candidates?.find((c) => c.code === targetCode);
            return {
              ...pair,
              targetCode,
              targetName: candidate ? candidate.name : pair.targetName,
              confidence: 'high',
              status: 'merged',
              conflictDetail: undefined,
            };
          }),
        });
        get().pushToast(`Đã khớp thủ công mã ${targetCode}`, 'success');
      },

      openProposalPreview: (proposalId, draftPatch) => {
        set({
          activeOverlay: {
            type: 'proposal-preview',
            proposalId,
            step: 'preview',
            draftPatch,
          },
        });
      },

      updateProposalDraft: (proposalId, patch) => {
        const wsId = get().activeWorkspaceId;
        set({
          proposals: get().proposals.map((p) =>
            p.workspaceId === wsId && p.id === proposalId ? { ...p, ...patch } : p
          ),
        });
      },

      recordProposal: (proposalId, draftPatch) => {
        const state = get();
        const user = selectActiveUser(state);
        set({
          proposals: state.proposals.map((p) => {
            if (p.workspaceId !== state.activeWorkspaceId || p.id !== proposalId) {
              return p;
            }
            return {
              ...p,
              ...(draftPatch ?? {}),
              status: p.status === 'approved' ? 'approved' : 'pending',
              history: [
                ...p.history,
                {
                  id: nextId('hist'),
                  time: DEMO_SHORT_TIME,
                  actor: user.name,
                  action: 'Đã ghi nhận đề xuất và chuyển chờ duyệt',
                },
              ],
            };
          }),
          activeOverlay: {
            type: 'proposal-preview',
            proposalId,
            step: 'recorded',
            draftPatch,
          },
        });
      },

      decideProposal: (proposalId, decision, note) => {
        const state = get();
        const user = selectActiveUser(state);
        const target = state.proposals.find(
          (p) => p.workspaceId === state.activeWorkspaceId && p.id === proposalId
        );
        if (!target || !canApproveProposal(user, target)) {
          get().pushToast('Bạn không có quyền duyệt đề xuất này', 'danger');
          return false;
        }
        const actionText =
          decision === 'approved'
            ? 'Đã duyệt đề xuất (chưa thực hiện)'
            : 'Trả về chỉnh sửa';
        set({
          proposals: state.proposals.map((p) => {
            if (p.workspaceId !== state.activeWorkspaceId || p.id !== proposalId) {
              return p;
            }
            return {
              ...p,
              status: decision,
              decidedBy: user.id,
              executionStatus: 'not_started',
              history: [
                ...p.history,
                {
                  id: nextId('hist'),
                  time: DEMO_SHORT_TIME,
                  actor: user.name,
                  action: actionText,
                  note,
                },
              ],
            };
          }),
        });
        get().pushToast(
          decision === 'approved'
            ? `Đã duyệt ${proposalId} · Trạng thái: Chưa thực hiện`
            : `Đã trả ${proposalId} về chỉnh sửa`,
          decision === 'approved' ? 'success' : 'warning'
        );
        return true;
      },

      acknowledgeTask: (taskId) => {
        const state = get();
        const user = selectActiveUser(state);
        const target = state.tasks.find(
          (t) =>
            t.workspaceId === state.activeWorkspaceId &&
            (t.id === taskId || t.code === taskId)
        );
        if (!target) return;
        const assigneeName =
          state.personas.find((p) => p.id === target.assigneeId)?.name ??
          target.assigneeId;
        if (user.id !== target.assigneeId) {
          get().pushToast(
            `Chỉ ${assigneeName} (người phụ trách) mới có thể xác nhận nhận việc ${target.code}`,
            'warning'
          );
          return;
        }
        const actorName = user.name;
        set({
          tasks: state.tasks.map((t) => {
            if (
              t.workspaceId !== state.activeWorkspaceId ||
              (t.id !== taskId && t.code !== taskId)
            ) {
              return t;
            }
            if (t.acknowledgedAt) return t;
            return {
              ...t,
              acknowledgedAt: DEMO_SHORT_TIME,
              acknowledgedBy: actorName,
              history: [
                ...t.history,
                {
                  id: nextId('thist'),
                  time: DEMO_SHORT_TIME,
                  actor: actorName,
                  action: 'Đã xác nhận nhận việc',
                },
              ],
            };
          }),
        });
        get().pushToast(
          `Đã ghi nhận ${actorName} nhận việc ${target.code}`,
          'brand'
        );
      },

      confirmStockCount: (taskId, countedQty, note) => {
        const state = get();
        const user = selectActiveUser(state);
        set({
          tasks: state.tasks.map((t) => {
            if (
              t.workspaceId !== state.activeWorkspaceId ||
              (t.id !== taskId && t.code !== taskId)
            ) {
              return t;
            }
            return {
              ...t,
              countedQty,
              status: 'waiting_evidence',
              history: [
                ...t.history,
                {
                  id: nextId('thist'),
                  time: DEMO_SHORT_TIME,
                  actor: user.name,
                  action: `Đã kiểm đếm ${countedQty} ${t.unit}${note ? ` · ${note}` : ''}`,
                },
              ],
            };
          }),
        });
        get().pushToast('Đã ghi nhận kết quả kiểm đếm · Chờ bằng chứng', 'success');
      },

      saveShiftDraft: (notes) => {
        const wsId = get().activeWorkspaceId;
        set({
          shifts: get().shifts.map((s) =>
            s.workspaceId === wsId && s.dateLabel === '03/12' && s.shiftName === 'Ca 1'
              ? { ...s, notes }
              : s
          ),
        });
        get().pushToast('Đã lưu bản nháp ca làm việc', 'brand');
      },

      compileAndSendShift: () => {
        const wsId = get().activeWorkspaceId;
        set({
          shifts: get().shifts.map((s) =>
            s.workspaceId === wsId && s.dateLabel === '03/12' && s.shiftName === 'Ca 1'
              ? { ...s, status: 'sent' }
              : s
          ),
        });
        get().pushToast('Đã gửi Báo cáo Ca 1 lên Nhóm Zalo Quản lý (mô phỏng)', 'success');
      },

      acceptHandover: (shiftId) => {
        const state = get();
        const user = selectActiveUser(state);
        set({
          shifts: state.shifts.map((s) =>
            s.workspaceId === state.activeWorkspaceId && s.id === shiftId
              ? {
                  ...s,
                  status: 'handover_accepted',
                  handoverAcceptedBy: user.name,
                }
              : s
          ),
        });
        get().pushToast('Đã nhận bàn giao Ca 2 · 2 việc chưa kiểm giữ nguyên để theo dõi', 'success');
      },

      startReportV3Generation: () => {
        const wsId = get().activeWorkspaceId;
        set({
          reports: get().reports.map((r) =>
            r.workspaceId === wsId && r.version === 'v3'
              ? { ...r, status: 'generating', progressPct: 60 }
              : r
          ),
        });
        scheduleReportV3Completion(wsId);
      },

      resumeReportV3Generation: (workspaceId) => {
        const state = get();
        const targets = state.reports.filter(
          (r) =>
            r.version === 'v3' &&
            r.status === 'generating' &&
            r.progressPct > 0 &&
            (!workspaceId || r.workspaceId === workspaceId)
        );
        for (const rep of targets) {
          scheduleReportV3Completion(rep.workspaceId);
        }
      },

      completeReportV3Generation: (workspaceId) => {
        const targetWsId = workspaceId ?? get().activeWorkspaceId;
        let updated = false;
        set({
          reports: get().reports.map((r) => {
            if (
              r.workspaceId === targetWsId &&
              r.version === 'v3' &&
              r.status === 'generating'
            ) {
              updated = true;
              return {
                ...r,
                status: 'ready',
                progressPct: 100,
                createdAt: `03/12/2026 · ${DEMO_SHORT_TIME}`,
              };
            }
            return r;
          }),
        });
        if (updated) {
          get().pushToast(
            'Đã tạo xong báo cáo v3 với dữ liệu hiện tại',
            'success'
          );
        }
      },

      markAllActivitiesRead: () => {
        const wsId = get().activeWorkspaceId;
        set({
          activities: get().activities.map((a) =>
            a.workspaceId === wsId ? { ...a, unread: false } : a
          ),
        });
        get().pushToast('Đã đánh dấu tất cả thông báo là đã đọc', 'brand');
      },

      setPreferencesDraft: (patch) => {
        const prev = get().preferencesDraft;
        set({
          preferencesDraft: {
            ...prev,
            ...patch,
            notifications: patch.notifications
              ? { ...prev.notifications, ...patch.notifications }
              : prev.notifications,
          },
        });
      },

      commitPreferencesDraft: () => {
        set({ preferencesSaved: get().preferencesDraft });
        get().pushToast('Đã lưu tùy chọn cá nhân', 'success');
      },

      discardPreferencesDraft: () => {
        set({ preferencesDraft: get().preferencesSaved });
      },

      updateBusinessThreshold: (days, options) => {
        if (!Number.isFinite(days) || days < 1) {
          return { ok: false, error: 'Ngưỡng cảnh báo phải từ 1 ngày trở lên' };
        }
        const slowDays = options?.slowStockThresholdDays;
        if (
          slowDays !== undefined &&
          (!Number.isFinite(slowDays) || slowDays < 1)
        ) {
          return {
            ok: false,
            error: 'Ngưỡng hàng tồn chậm phải từ 1 ngày trở lên',
          };
        }
        const minMargin = options?.minProfitMarginPct;
        if (
          minMargin !== undefined &&
          (!Number.isFinite(minMargin) || minMargin < 0 || minMargin > 100)
        ) {
          return {
            ok: false,
            error: 'Biên lãi tối thiểu phải từ 0% đến 100%',
          };
        }
        const state = get();
        if (state.activeQaFaults.includes('settings_conflict_v5')) {
          return {
            ok: false,
            error:
              'Một phiên khác của Chị Lan đã lưu phiên bản v5 lúc 09:20 trong khi bạn đang sửa',
          };
        }
        const user = selectActiveUser(state);
        set({
          businessSettings: state.businessSettings.map((b) => {
            if (b.workspaceId !== state.activeWorkspaceId) return b;
            const normalized = normalizeBusinessSettings(b, b.workspaceId);
            return {
              ...normalized,
              lowStockThresholdDays: Math.round(days),
              slowStockThresholdDays:
                slowDays !== undefined
                  ? Math.round(slowDays)
                  : normalized.slowStockThresholdDays,
              minProfitMarginPct:
                minMargin !== undefined
                  ? minMargin
                  : normalized.minProfitMarginPct,
              policyVersion: normalized.policyVersion + 1,
              updatedAt: '03/12/2026',
              updatedBy: user.name,
            };
          }),
        });
        get().pushToast('Đã lưu cài đặt doanh nghiệp', 'success');
        return { ok: true };
      },

      inviteMember: (name, phone, roleLabel, branchLabel) => {
        const state = get();
        const wsId = state.activeWorkspaceId;
        const inviter = selectActiveUser(state);
        const workspace = selectActiveWorkspace(state);
        const branches = selectScopedBranches(state);
        const displayName = name.trim() || phone.trim();
        const cleanPhone = phone.trim();
        const resolvedBranch =
          branchLabel ?? (branches[0]?.name ?? workspace.name);
        const inviteId = nextId('inv');
        const memberId = nextId('mem');
        const rolePermissions = getPermissionsForInviteRole(roleLabel);
        const targetRoleId: RoleId =
          roleLabel === 'Quản lý cửa hàng' || roleLabel === 'Nhân viên ca'
            ? 'mai'
            : wsId === 'ws-tuan'
              ? 'tuan'
              : wsId === 'ws-hung'
                ? 'khanh'
                : 'mai';

        set({
          idSeq: idCounter,
          members: [
            ...state.members,
            {
              id: memberId,
              workspaceId: wsId,
              name: displayName,
              phone: cleanPhone,
              roleLabel,
              branchLabel: resolvedBranch,
              canViewFinance: false,
              status: 'pending',
              expiresLabel: 'Chờ · hết hạn 10/12',
              inviteId,
            },
          ],
          invitations: [
            ...state.invitations,
            {
              id: inviteId,
              workspaceId: wsId,
              workspaceName: workspace.legalTitle,
              branchLabel: resolvedBranch,
              roleLabel,
              inviterName: inviter.name,
              inviterPhone: inviter.maskedPhone,
              expiresAt: '10/12/2026',
              status: 'valid',
              targetRoleId,
              permissions: rolePermissions,
              recipientName: displayName,
              recipientPhone: cleanPhone,
            },
          ],
        });
        get().pushToast(`Đã gửi lời mời tới ${cleanPhone}`, 'success');
      },

      resendMemberInvite: (id) => {
        set({
          members: get().members.map((m) =>
            m.id === id
              ? { ...m, expiresLabel: `Chờ · gửi lại ${DEMO_SHORT_TIME}` }
              : m
          ),
        });
        get().pushToast('Đã gửi lại lời mời qua Zalo / SMS', 'brand');
      },

      revokeMemberOrInvite: (id) => {
        const state = get();
        const target = state.members.find((m) => m.id === id);
        set({
          members: state.members.map((m) =>
            m.id === id ? { ...m, status: 'revoked', expiresLabel: 'Đã thu hồi' } : m
          ),
          invitations: target?.inviteId
            ? state.invitations.map((inv) =>
                inv.id === target.inviteId
                  ? { ...inv, status: 'revoked' }
                  : inv
              )
            : state.invitations,
        });
        get().pushToast('Đã thu hồi quyền truy cập', 'warning');
      },

      sendCopilotPrompt: (prompt, targetThreadId) => {
        const state = get();
        const wsId = state.activeWorkspaceId;
        const workspace = selectActiveWorkspace(state);
        const clean = stripDiacritics(prompt);
        const existingThread = targetThreadId
          ? state.copilotThreads.find(
              (t) => t.workspaceId === wsId && t.id === targetThreadId
            )
          : state.copilotThreads.find((t) => t.workspaceId === wsId);
        const threadId = existingThread ? existingThread.id : nextId('thread');

        const userMsg: CopilotMessage = {
          id: nextId('msg'),
          role: 'user',
          text: prompt.trim(),
          time: DEMO_SHORT_TIME,
        };

        const finYesterday = computeFinance(
          selectScopedFinance(state, '2026-12-02')
        );
        const finNovRecords = selectScopedFinance(state, '2026-11');
        const finNov = computeFinance(finNovRecords);
        const skus = selectScopedSkus(state);
        const slowSkus = skus.filter((s) => s.isSlowMoving);

        const isYesterdayIntent =
          clean.includes('hom qua') || clean.includes('lai bao nhieu');
        const isShiftCa1Intent = clean.includes('ca 1');
        const isTodayRevenueIntent =
          clean.includes('doanh thu hom nay') ||
          (clean.includes('doanh thu') && !clean.includes('shopee'));
        const isLowStockIntent =
          clean.includes('sap het') ||
          clean.includes('nhap hang') ||
          clean.includes('het hang');
        const isSlowStockIntent =
          /\be\b/.test(clean) ||
          clean.includes('dang e') ||
          clean.includes('ban cham') ||
          clean.includes('ton cham') ||
          clean.includes('ton dong') ||
          clean.includes('xa kho') ||
          clean.includes('dong von') ||
          (clean.includes('hang nao') && !isLowStockIntent);
        const isShopeeOrLossIntent =
          clean.includes('shopee') ||
          clean.includes('phi san') ||
          clean.includes('ads') ||
          /\blo\b/.test(clean) ||
          clean.includes('bi lo') ||
          clean.includes('dang lo');

        let reply: CopilotMessage;

        if (isYesterdayIntent) {
          const rev =
            finYesterday.revenueVnd > 0
              ? finYesterday.revenueVnd
              : finNov.revenueVnd;
          const net =
            finYesterday.revenueVnd > 0
              ? finYesterday.netProfitVnd
              : finNov.netProfitVnd;
          reply = {
            id: nextId('msg'),
            role: 'assistant',
            text: `Kỳ gần nhất đạt doanh thu ${formatTr(rev)} và lãi ròng ${formatTr(net)} (tính từ doanh thu trừ giá vốn, vận hành, phí sàn và quảng cáo).`,
            time: DEMO_SHORT_TIME,
            metrics: [
              { label: 'Doanh thu', value: formatTr(rev), tone: 'brand' },
              {
                label: 'Lãi ròng',
                value: formatTr(net),
                tone: net >= 0 ? 'brand' : 'danger',
              },
            ],
            ctaLabel:
              wsId === 'ws-tuan' ? 'Mở bằng chứng đối soát →' : 'Xem chi tiết doanh số →',
            ctaAction:
              wsId === 'ws-tuan'
                ? { kind: 'overlay', overlay: { type: 'evidence', evidenceId: 'ev-tuan-revenue' } }
                : { kind: 'route', to: '/analytics/sales' },
            verifiedBadge:
              wsId === 'ws-tuan'
                ? 'Đã xác thực: KiotViet + Shopee (08:15) • Soi số liệu'
                : undefined,
          };
        } else if (isShiftCa1Intent) {
          if (wsId === 'ws-binh-an') {
            const ca1 = selectScopedShifts(state).find(
              (s) => s.dateLabel === '03/12' && s.shiftName === 'Ca 1'
            );
            reply = {
              id: nextId('msg'),
              role: 'assistant',
              text: `Ca 1 hôm nay (03/12 · ${ca1?.timeRange ?? '06:00–14:00'}) tại ${workspace.name} đạt doanh thu ${formatVnd(ca1?.revenueVnd ?? 11_450_000)} với ${ca1?.orders ?? 29} đơn (${ca1?.returns ?? 0} đơn hoàn).`,
              time: DEMO_SHORT_TIME,
              metrics: [
                {
                  label: 'Doanh thu Ca 1',
                  value: formatVnd(ca1?.revenueVnd ?? 11_450_000),
                  tone: 'brand',
                },
                {
                  label: 'Đơn hàng',
                  value: `${ca1?.orders ?? 29} đơn`,
                  tone: 'neutral',
                },
              ],
              ctaLabel: 'Mở báo cáo Ca 1 →',
              ctaAction: { kind: 'route', to: '/shifts/current' },
            };
          } else {
            reply = {
              id: nextId('msg'),
              role: 'assistant',
              text: `${workspace.name} chưa bật báo cáo chốt ca theo từng ca. Doanh thu kỳ hiện tại đạt ${formatTr(finNov.revenueVnd)} với ${finNov.orders.toLocaleString('vi-VN')} đơn hàng.`,
              time: DEMO_SHORT_TIME,
              ctaLabel: 'Mở Phân tích doanh số →',
              ctaAction: { kind: 'route', to: '/analytics/sales' },
            };
          }
        } else if (isTodayRevenueIntent) {
          if (wsId === 'ws-tuan') {
            reply = {
              id: nextId('msg'),
              role: 'assistant',
              text: 'Doanh thu tạm tính hôm nay (đến 08:15) của Tuấn Fashion đạt 28,6 tr ₫: tại quầy (KiotViet) 12,4 tr ₫ (19 đơn) và Shopee 16,2 tr ₫ (27 đơn).',
              time: DEMO_SHORT_TIME,
              metrics: [
                { label: 'Tổng tạm tính', value: '28,6 tr ₫', tone: 'brand' },
                { label: 'KiotViet (19 đơn)', value: '12,4 tr ₫', tone: 'neutral' },
                { label: 'Shopee (27 đơn)', value: '16,2 tr ₫', tone: 'neutral' },
              ],
              ctaLabel: 'Xem doanh số tháng 11 →',
              ctaAction: { kind: 'route', to: '/analytics/sales' },
            };
          } else if (wsId === 'ws-binh-an') {
            const ca1 = selectScopedShifts(state).find(
              (s) => s.dateLabel === '03/12' && s.shiftName === 'Ca 1'
            );
            reply = {
              id: nextId('msg'),
              role: 'assistant',
              text: `${workspace.name} ghi nhận Ca 1 hôm nay đạt ${formatVnd(ca1?.revenueVnd ?? 11_450_000)} (${ca1?.orders ?? 29} đơn tại quầy); lũy kế tháng 11 đạt ${formatTr(finNov.revenueVnd)}.`,
              time: DEMO_SHORT_TIME,
              metrics: [
                {
                  label: 'Ca 1 hôm nay',
                  value: formatVnd(ca1?.revenueVnd ?? 11_450_000),
                  tone: 'brand',
                },
                {
                  label: 'Tháng 11',
                  value: formatTr(finNov.revenueVnd),
                  tone: 'neutral',
                },
              ],
              ctaLabel: 'Mở Phân tích doanh số →',
              ctaAction: { kind: 'route', to: '/analytics/sales' },
            };
          } else {
            reply = {
              id: nextId('msg'),
              role: 'assistant',
              text: `Doanh thu kỳ hiện tại của ${workspace.name} đạt ${formatTr(finNov.revenueVnd)} với ${finNov.orders.toLocaleString('vi-VN')} đơn hàng đã đồng bộ.`,
              time: DEMO_SHORT_TIME,
              ctaLabel: 'Mở Phân tích doanh số →',
              ctaAction: { kind: 'route', to: '/analytics/sales' },
            };
          }
        } else if (isSlowStockIntent) {
          if (slowSkus.length === 0) {
            reply = {
              id: nextId('msg'),
              role: 'assistant',
              text: `${workspace.name} hiện chưa ghi nhận mã hàng bán chậm trên 45 ngày trong danh mục đang theo dõi.`,
              time: DEMO_SHORT_TIME,
              ctaLabel: 'Mở Quản lý tồn kho →',
              ctaAction: { kind: 'route', to: '/inventory' },
            };
          } else {
            const totalSlowUnits = slowSkus.reduce(
              (sum, s) => sum + selectSkuStockCount(s, state.selectedBranchId),
              0
            );
            const totalSlowCap = slowSkus.reduce(
              (sum, s) => sum + s.tiedCapitalVnd,
              0
            );
            reply = {
              id: nextId('msg'),
              role: 'assistant',
              text: `Hiện có ${slowSkus.length} mã hàng bán chậm (${totalSlowUnits} đơn vị) đang giữ ${formatTr(totalSlowCap)} vốn đọng. Đề xuất ưu tiên xử lý sớm để thu hồi dòng tiền.`,
              time: DEMO_SHORT_TIME,
              metrics: slowSkus.slice(0, 3).map((s) => ({
                label: s.name,
                value: formatTr(s.tiedCapitalVnd),
                tone: 'warning' as const,
              })),
              ctaLabel:
                wsId === 'ws-tuan'
                  ? 'Xem kịch bản xả kho giảm 10% →'
                  : 'Mở Quản lý tồn kho →',
              ctaAction:
                wsId === 'ws-tuan'
                  ? {
                      kind: 'overlay',
                      overlay: { type: 'proposal-preview', proposalId: 'PLAN-204', step: 'preview' },
                    }
                  : { kind: 'route', to: '/inventory' },
            };
          }
        } else if (isShopeeOrLossIntent) {
          if (wsId === 'ws-tuan') {
            reply = {
              id: nextId('msg'),
              role: 'assistant',
              text: 'Tuần qua kênh Shopee đạt doanh thu 142,0 tr ₫, phí sàn 15,9 tr ₫ (~11,2%). Riêng tháng 11, kênh Shopee đang lỗ ròng −8,2 tr ₫ do chi phí Ads 12,0 tr ₫ và 28 đơn hoàn.',
              time: DEMO_SHORT_TIME,
              metrics: [
                { label: 'Doanh thu Shopee 7N', value: '142,0 tr ₫', tone: 'brand' },
                { label: 'Phí sàn 7N', value: '15,9 tr ₫', tone: 'warning' },
                { label: 'Lãi/lỗ Shopee T11', value: '−8,2 tr ₫', tone: 'danger' },
              ],
              ctaLabel: 'Mở Phân tích kênh bán →',
              ctaAction: { kind: 'route', to: '/analytics/channels' },
            };
          } else if (wsId === 'ws-binh-an') {
            reply = {
              id: nextId('msg'),
              role: 'assistant',
              text: `${workspace.legalTitle} không sử dụng Shopee (chỉ bán tại quầy qua KiotViet POS), nên phí sàn Shopee là 0 ₫. Kỳ 01–30/11 đạt doanh thu ${formatTr(finNov.revenueVnd)}, chi phí quảng cáo ${formatTr(finNov.adsVnd)} và lãi ròng ${formatTr(finNov.netProfitVnd, { signed: true })}.`,
              time: DEMO_SHORT_TIME,
              metrics: [
                { label: 'Phí sàn Shopee', value: '0 ₫ (Không sử dụng)', tone: 'neutral' },
                { label: 'Doanh thu tại quầy', value: formatTr(finNov.revenueVnd), tone: 'brand' },
                { label: 'Lãi ròng T11', value: formatTr(finNov.netProfitVnd, { signed: true }), tone: 'brand' },
              ],
              ctaLabel: 'Xem Hiệu quả kênh bán →',
              ctaAction: { kind: 'route', to: '/analytics/channels' },
            };
          } else {
            const targetBranchId =
              state.selectedBranchId !== 'all'
                ? state.selectedBranchId
                : 'br-hung-bh';
            const bhRecords = selectScopedFinance(state, '2026-11', targetBranchId);
            const bhFin = computeFinance(bhRecords);
            const shopeeChainFin = computeChannelFinance(finNovRecords, 'shopee');
            const branchObj = selectScopedBranches(state).find(
              (b) => b.id === targetBranchId
            );
            const branchName = branchObj?.name ?? 'CN Biên Hòa';
            reply = {
              id: nextId('msg'),
              role: 'assistant',
              text:
                state.selectedBranchId === 'all'
                  ? `Toàn chuỗi tháng 11 ghi nhận phí sàn Shopee ${formatTr(shopeeChainFin.platformFeeVnd)}. Riêng ${branchName} ghi nhận phí sàn Shopee ${formatTr(bhFin.platformFeeVnd)} và Ads ${formatTr(bhFin.adsVnd)}, kéo lãi ròng chi nhánh xuống ${formatTr(bhFin.netProfitVnd)}.`
                  : `${branchName} ghi nhận phí sàn Shopee ${formatTr(bhFin.platformFeeVnd)} và Ads ${formatTr(bhFin.adsVnd)} trong tháng 11, lãi ròng đạt ${formatTr(bhFin.netProfitVnd, { signed: true })}.`,
              time: DEMO_SHORT_TIME,
              metrics: [
                {
                  label: `Phí sàn ${branchName}`,
                  value: formatTr(bhFin.platformFeeVnd),
                  tone: 'warning',
                },
                {
                  label: `Lãi ròng ${branchName}`,
                  value: formatTr(bhFin.netProfitVnd, { signed: true }),
                  tone: bhFin.netProfitVnd < 0 ? 'danger' : 'brand',
                },
              ],
              ctaLabel: `Xem chẩn đoán ${branchName} →`,
              ctaAction: {
                kind: 'route',
                to: `/analytics/branches/${targetBranchId}`,
              },
            };
          }
        } else if (isLowStockIntent) {
          const lowSku = skus.find((s) => selectSkuStockCount(s, state.selectedBranchId) <= 20) ?? skus[0];
          reply = {
            id: nextId('msg'),
            role: 'assistant',
            text: lowSku
              ? `${lowSku.name} (${lowSku.code}) hiện còn ${selectSkuStockCount(lowSku, state.selectedBranchId)} ${lowSku.unit}, tốc độ bán ${lowSku.dailyVelocity} ${lowSku.unit}/ngày. Nên kiểm tra hoặc lập kế hoạch nhập bổ sung.`
              : 'Chưa phát hiện mã hàng sắp đứt tồn nghiêm trọng.',
            time: DEMO_SHORT_TIME,
            ctaLabel: 'Mở Quản lý tồn kho →',
            ctaAction: { kind: 'route', to: '/inventory' },
          };
        } else {
          reply = {
            id: nextId('msg'),
            role: 'assistant',
            text: 'Đây là bản demo dữ liệu mẫu nên AI Copilot trả lời theo bộ câu hỏi nghiệp vụ của cửa hàng. Bạn có thể chọn một trong các câu gợi ý như “Hôm qua lãi bao nhiêu?”, “Sản phẩm nào đang ế?”, hoặc “Chi phí sàn Shopee tuần này”.',
            time: DEMO_SHORT_TIME,
            ctaLabel: 'Xem thông tin đã lưu →',
            ctaAction: { kind: 'route', to: '/copilot/saved' },
          };
        }

        if (existingThread) {
          set({
            idSeq: idCounter,
            copilotThreads: state.copilotThreads.map((t) =>
              t.id === threadId
                ? {
                    ...t,
                    updatedAt: DEMO_SHORT_TIME,
                    preview: reply.text.slice(0, 88),
                    messages: [...t.messages, userMsg, reply],
                  }
                : t
            ),
          });
        } else {
          set({
            idSeq: idCounter,
            copilotThreads: [
              {
                id: threadId,
                workspaceId: wsId,
                title: prompt.trim().slice(0, 48),
                preview: reply.text.slice(0, 88),
                updatedAt: DEMO_SHORT_TIME,
                messages: [userMsg, reply],
              },
              ...state.copilotThreads,
            ],
          });
        }

        return threadId;
      },

      deleteCopilotThread: (threadId) => {
        set({
          copilotThreads: get().copilotThreads.filter((t) => t.id !== threadId),
        });
        get().pushToast('Đã xóa hội thoại khỏi lịch sử cá nhân', 'neutral');
      },

      toggleSavedInsight: (id, draft) => {
        const existing = get().savedInsights.find((i) => i.id === id);
        if (existing) {
          set({
            savedInsights: get().savedInsights.filter((i) => i.id !== id),
          });
          get().pushToast('Đã bỏ lưu thông tin', 'neutral');
        } else if (draft) {
          set({
            savedInsights: [
              {
                ...draft,
                id,
                workspaceId: get().activeWorkspaceId,
                savedAt: `03/12/2026 · ${DEMO_SHORT_TIME}`,
              },
              ...get().savedInsights,
            ],
          });
          get().pushToast('Đã lưu vào Thông tin đã lưu', 'success');
        }
      },

      openOverlay: (overlay) => set({ activeOverlay: overlay }),
      closeOverlay: () => set({ activeOverlay: null }),

      pushToast: (message, tone = 'brand') => {
        const id = nextId('toast');
        const workspaceId = get().activeWorkspaceId;
        set({
          toasts: [...get().toasts.slice(-3), { id, message, tone, workspaceId }],
        });
      },

      dismissToast: (id) => {
        set({
          toasts: get().toasts.filter((t) => t.id !== id),
        });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 9,
      partialize: (state) => ({
        seedSignature: state.seedSignature,
        idSeq: state.idSeq,
        activeRoleId: state.activeRoleId,
        activeWorkspaceId: state.activeWorkspaceId,
        selectedBranchId: state.selectedBranchId,
        invitedSession: state.invitedSession,
        authStage: state.authStage,
        returnToPath: state.returnToPath,
        customWorkspaces: state.customWorkspaces,
        preferencesSaved: state.preferencesSaved,
        preferencesDraft: state.preferencesDraft,
        activeQaFaults: state.activeQaFaults,
        workspaces: state.workspaces,
        branches: state.branches,
        personas: state.personas,
        financeRecords: state.financeRecords,
        skus: state.skus,
        proposals: state.proposals,
        tasks: state.tasks,
        sources: state.sources,
        skuPairs: state.skuPairs,
        shifts: state.shifts,
        reports: state.reports,
        activities: state.activities,
        members: state.members,
        invitations: state.invitations,
        businessSettings: state.businessSettings,
        copilotThreads: state.copilotThreads,
        savedInsights: state.savedInsights,
        evidences: state.evidences,
      }),
      merge: (persistedState, currentState) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return currentState;
        }
        const persisted = persistedState as Partial<DemoStoreState>;
        if (persisted.seedSignature !== CURRENT_SEED_SIGNATURE) {
          return currentState;
        }
        if (typeof persisted.idSeq === 'number') {
          idCounter = Math.max(idCounter, persisted.idSeq);
        }
        const normalizedBusinessSettings = Array.isArray(
          persisted.businessSettings
        )
          ? currentState.businessSettings.map((baseItem) => {
              const savedItem = persisted.businessSettings?.find(
                (b) => b.workspaceId === baseItem.workspaceId
              );
              return savedItem
                ? normalizeBusinessSettings(savedItem, baseItem.workspaceId)
                : baseItem;
            })
          : currentState.businessSettings;
        const nextInvitedSession =
          persisted.invitedSession ?? currentState.invitedSession;
        const nextWorkspaceId =
          persisted.activeWorkspaceId ?? currentState.activeWorkspaceId;
        const nextBranchId =
          nextInvitedSession &&
          nextInvitedSession.workspaceId === nextWorkspaceId &&
          nextInvitedSession.branchId !== 'all'
            ? nextInvitedSession.branchId
            : (persisted.selectedBranchId ?? currentState.selectedBranchId);
        return {
          ...currentState,
          ...persisted,
          businessSettings: normalizedBusinessSettings,
          selectedBranchId: nextBranchId,
          activeOverlay: null,
          toasts: [],
        };
      },
      onRehydrateStorage: () => (rehydrated) => {
        if (!rehydrated) return;
        for (const r of rehydrated.reports) {
          if (
            r.version === 'v3' &&
            r.status === 'generating' &&
            r.progressPct > 0
          ) {
            scheduleReportV3Completion(r.workspaceId);
          }
        }
      },
    }
  )
);

export function formatMoneyVnd(vnd: number): string {
  return formatVnd(vnd);
}
