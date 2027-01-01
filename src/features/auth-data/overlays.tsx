import { useState } from 'react';
import { Check, Search } from 'lucide-react';
import { clsx } from 'clsx';
import { Dialog } from '../../components/Dialog';
import { Button } from '../../components/Button';
import {
  selectActiveBranchLabel,
  selectActiveWorkspace,
  selectLockedBranchId,
  selectScopedBranches,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';
import type { OverlayState } from '../../data/types';

export function S17ScopeDialog() {
  const state = useDemo();
  const activeOverlay = state.activeOverlay;
  const closeOverlay = useDemo((s) => s.closeOverlay);
  const setBranchScope = useDemo((s) => s.setBranchScope);
  const pushToast = useDemo((s) => s.pushToast);

  const workspace = selectActiveWorkspace(state);
  const branches = selectScopedBranches(state);
  const currentBranchLabel = selectActiveBranchLabel(state);
  const lockedBranchId = selectLockedBranchId(state);

  const [draftBranchId, setDraftBranchId] = useState<string | 'all'>(
    lockedBranchId ?? state.selectedBranchId
  );
  const [query, setQuery] = useState('');
  const [showAllBranches, setShowAllBranches] = useState(false);

  if (activeOverlay?.type !== 'scope-switcher') return null;

  if (!workspace.supportsMultiBranchScope || lockedBranchId) {
    return (
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) closeOverlay();
        }}
        eyebrow={lockedBranchId ? 'PHẠM VI ĐƯỢC MỜI' : 'BẢN MẪU'}
        title="Chuyển phạm vi cửa hàng"
        description={
          lockedBranchId
            ? `Tài khoản được mời chỉ được xem dữ liệu trong phạm vi ${workspace.name} · ${currentBranchLabel}. Không thể mở rộng sang toàn chuỗi hoặc chi nhánh khác.`
            : `${workspace.name} hiện có 1 cửa hàng mẫu (${currentBranchLabel}) trong bản demo. Không hiển thị dữ liệu của cửa hàng khác.`
        }
        maxWidth="sm"
        footer={
          <Button variant="secondary" onClick={closeOverlay}>
            Đóng
          </Button>
        }
      />
    );
  }

  const normalizedQuery = query.trim().toLowerCase();
  const prioritizedIds = ['br-hung-bh', 'br-hung-q7', 'br-hung-td'];
  const sortedBranches = [...branches].sort((a, b) => {
    const ia = prioritizedIds.indexOf(a.id);
    const ib = prioritizedIds.indexOf(b.id);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.name.localeCompare(b.name, 'vi');
  });

  const filteredBranches = sortedBranches.filter((b) =>
    normalizedQuery ? b.name.toLowerCase().includes(normalizedQuery) : true
  );

  const visibleBranches =
    normalizedQuery || showAllBranches
      ? filteredBranches
      : filteredBranches.slice(0, 3);
  const hiddenCount = Math.max(0, filteredBranches.length - visibleBranches.length);

  const draftBranchObj = branches.find((b) => b.id === draftBranchId);
  const draftTargetLabel =
    draftBranchId === 'all'
      ? 'Toàn chuỗi'
      : draftBranchObj?.name ?? 'CN Biên Hòa';

  const handleApply = () => {
    setBranchScope(draftBranchId);
    closeOverlay();
    pushToast(
      `Đã chuyển phạm vi sang ${workspace.name} · ${draftTargetLabel}`,
      'brand'
    );
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) closeOverlay();
      }}
      title="Chuyển phạm vi"
      maxWidth="sm"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2 rounded-[8px] bg-brand-tint px-3 py-2 text-ui font-medium text-brand">
          <Check className="h-4 w-4 shrink-0" />
          <span className="truncate">
            Đang xem: {workspace.name} · {currentBranchLabel}
          </span>
        </div>

        {state.selectedBranchId !== 'all' && (
          <div className="flex items-center justify-between gap-2 rounded-[8px] border border-brand/25 bg-brand-faint px-3 py-2">
            <span className="text-[12px] text-ink-muted">
              Đang lọc theo chi nhánh
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setBranchScope('all');
                closeOverlay();
                pushToast(`Đã đặt lại về ${workspace.name} · Toàn chuỗi`, 'brand');
              }}
            >
              Về phạm vi toàn chuỗi
            </Button>
          </div>
        )}

        <div className="relative">
          <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm cửa hàng…"
            aria-label="Tìm cửa hàng"
            className="w-full h-10 pl-9 pr-3 rounded-[8px] border border-border bg-surface text-ui text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
        </div>

        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
          <div className="text-label text-ink-muted uppercase tracking-wide">
            HƯNG BEAUTY
          </div>

          <button
            type="button"
            aria-pressed={draftBranchId === 'all'}
            onClick={() => setDraftBranchId('all')}
            className={clsx(
              'w-full flex items-start gap-3 rounded-[8px] p-2.5 text-left transition-colors cursor-pointer',
              draftBranchId === 'all' ? 'bg-brand-faint' : 'hover:bg-subtle'
            )}
          >
            <span
              className={clsx(
                'mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0',
                draftBranchId === 'all'
                  ? 'border-brand bg-brand'
                  : 'border-border bg-surface'
              )}
            >
              {draftBranchId === 'all' && (
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
              )}
            </span>
            <div className="min-w-0">
              <div className="text-ui font-medium text-ink">Toàn chuỗi</div>
              <div className="text-[12px] text-ink-muted">
                {state.selectedBranchId === 'all'
                  ? 'Phạm vi hiện tại · đóng để giữ nguyên'
                  : 'Toàn chuỗi (15 chi nhánh)'}
              </div>
            </div>
          </button>

          {visibleBranches.map((branch) => {
            const selected = draftBranchId === branch.id;
            return (
              <button
                key={branch.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setDraftBranchId(branch.id)}
                className={clsx(
                  'w-full flex items-start gap-3 rounded-[8px] p-2.5 text-left transition-colors cursor-pointer',
                  selected ? 'bg-brand-faint' : 'hover:bg-subtle'
                )}
              >
                <span
                  className={clsx(
                    'mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0',
                    selected
                      ? 'border-brand bg-brand'
                      : 'border-border bg-surface'
                  )}
                >
                  {selected && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="text-ui font-medium text-ink">{branch.name}</div>
                  <div className="text-[12px] text-ink-muted">
                    {branch.isPrimarySample
                      ? 'Giám đốc'
                      : 'Giám đốc · dữ liệu tháng 11'}
                  </div>
                </div>
              </button>
            );
          })}

          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setShowAllBranches(true)}
              className="text-ui font-medium text-brand hover:underline px-2 py-1 cursor-pointer"
            >
              + {hiddenCount} chi nhánh
            </button>
          )}
        </div>

        <div className="pt-2 border-t border-border space-y-2">
          <div className="text-label text-ink-muted uppercase tracking-wide">
            KHÔNG GIAN KHÁC
          </div>
          <div className="flex items-start gap-3 rounded-[8px] p-2.5 opacity-60">
            <span className="mt-0.5 h-4 w-4 rounded-full border border-border bg-subtle shrink-0" />
            <div>
              <div className="text-ui font-medium text-ink">Tuấn Fashion</div>
              <div className="text-[12px] text-ink-muted">
                Chỉ xem báo cáo · chưa có bản mẫu
              </div>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
          <span className="text-[12px] text-ink-muted truncate">
            Đích mẫu: {draftTargetLabel}
          </span>
          <Button variant="primary" onClick={handleApply}>
            Chuyển
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

export const overlays: Partial<
  Record<OverlayState['type'], React.ComponentType>
> = {
  'scope-switcher': S17ScopeDialog,
};
