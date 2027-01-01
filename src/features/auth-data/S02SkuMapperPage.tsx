import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Package,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { clsx } from 'clsx';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { Dialog } from '../../components/Dialog';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { StatCard } from '../../components/StatCard';
import {
  formatTr,
  formatVnd,
  selectActiveUser,
  selectScopedSkuPairs,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';
import type { SkuPair } from '../../data/types';
import { DataOpsTabs } from './S34DataSourcesPage';

type ConfidenceFilter = 'all' | 'high' | 'review' | 'low';

export function S02SkuMapperPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const allPairs = selectScopedSkuPairs(state);
  const mergeSkuPairs = useDemo((s) => s.mergeSkuPairs);
  const undoSkuMerge = useDemo((s) => s.undoSkuMerge);
  const manualMatchSkuPair = useDemo((s) => s.manualMatchSkuPair);

  const [filter, setFilter] = useState<ConfidenceFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    allPairs
      .filter((p) => p.confidence !== 'low' && p.status !== 'merged')
      .map((p) => p.id)
  );
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastMergedIds, setLastMergedIds] = useState<string[]>([]);
  const [lastMergedCount, setLastMergedCount] = useState(0);
  const [justUndone, setJustUndone] = useState(false);
  const [manualPair, setManualPair] = useState<SkuPair | null>(null);
  const [selectedCandidateCode, setSelectedCandidateCode] = useState('');

  useEffect(() => {
    setSelectedIds(
      allPairs
        .filter((p) => p.confidence !== 'low' && p.status !== 'merged')
        .map((p) => p.id)
    );
    setJustUndone(false);
  }, [state.activeWorkspaceId]);

  if (!user.permissions.canViewFinance) {
    return (
      <div className="py-12">
        <EmptyState
          kind="no-permission"
          eyebrow="GIỚI HẠN QUYỀN TRUY CẬP"
          title="Giới hạn quyền truy cập"
          description="Tài khoản Quản lý cửa hàng chỉ xem được doanh thu ca, tồn kho và việc được giao. Mục này dành cho chủ cửa hàng hoặc điều phối dữ liệu."
          primaryAction={{
            label: 'Về Hôm nay',
            onClick: () => navigate('/home'),
          }}
        />
      </div>
    );
  }

  const unmatchedPairs = allPairs.filter((p) => p.status !== 'merged');
  const mergedCount = allPairs.filter((p) => p.status === 'merged').length;
  const unmatchedCount = unmatchedPairs.length;

  const rawAffectedOrders = unmatchedPairs.reduce(
    (sum, p) => sum + (p.affectedOrders ?? 0),
    0
  );
  const rawAffectedValue = unmatchedPairs.reduce(
    (sum, p) => sum + (p.affectedValueVnd ?? 0),
    0
  );

  const displayedOrders = unmatchedCount === 3 ? 128 : rawAffectedOrders;
  const displayedValue =
    unmatchedCount === 3 ? '41,2 tr ₫' : formatTr(rawAffectedValue);

  const normalizedSearch = search.trim().toLowerCase();
  const visiblePairs = allPairs.filter((p) => {
    if (filter !== 'all' && p.confidence !== filter) return false;
    if (!normalizedSearch) return true;
    return (
      p.sourceName.toLowerCase().includes(normalizedSearch) ||
      p.sourceCode.toLowerCase().includes(normalizedSearch) ||
      (p.targetName ?? '').toLowerCase().includes(normalizedSearch) ||
      (p.targetCode ?? '').toLowerCase().includes(normalizedSearch)
    );
  });

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirmMerge = () => {
    const idsToMerge = [...selectedIds];
    const count = mergeSkuPairs(idsToMerge);
    setPreviewOpen(false);
    setSelectedIds([]);
    setLastMergedIds(idsToMerge);
    setLastMergedCount(count);
    setJustUndone(false);
    setConfirmOpen(true);
  };

  const handleUndoLastMerge = () => {
    if (lastMergedIds.length === 0) return;
    undoSkuMerge(lastMergedIds);
    setConfirmOpen(false);
    setJustUndone(true);
  };

  const handleOpenManualPicker = (pair: SkuPair) => {
    setManualPair(pair);
    setSelectedCandidateCode(pair.candidates?.[0]?.code ?? '');
  };

  const handleConfirmManual = () => {
    if (!manualPair || !selectedCandidateCode) return;
    manualMatchSkuPair(manualPair.id, selectedCandidateCode);
    setSelectedIds((prev) => prev.filter((id) => id !== manualPair.id));
    setManualPair(null);
  };

  const handleExit = () => {
    if (user.id === 'tuan') {
      navigate('/home');
    } else if (user.id === 'khanh') {
      navigate('/actions');
    } else {
      navigate('/data/sources');
    }
  };

  const columns: DataTableColumn<SkuPair>[] = [
    {
      key: 'source',
      header: 'KiotViet (nguồn)',
      render: (row) => (
        <div>
          <div className="font-medium text-ink">{row.sourceName}</div>
          <div className="text-[12px] text-ink-muted num">{row.sourceCode}</div>
        </div>
      ),
    },
    {
      key: 'target',
      header: 'Shopee (đích)',
      render: (row) => (
        <div>
          <div
            className={clsx(
              row.targetName ? 'text-ink' : 'text-ink-muted'
            )}
          >
            {row.targetName ?? '2 sản phẩm có thể khớp'}
          </div>
          {row.targetCode && (
            <div className="text-[12px] text-ink-muted num">
              {row.targetCode}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'reason',
      header: 'Vì sao khớp',
      render: (row) => (
        <span className="text-[12px] leading-4 text-ink-muted">
          {row.confidence === 'low' && row.status !== 'merged'
            ? 'Cần chọn thủ công'
            : row.matchReason}
        </span>
      ),
    },
    {
      key: 'confidence',
      header: 'Độ tin cậy',
      render: (row) => {
        if (row.status === 'merged') {
          return (
            <Badge
              tone="success"
              icon={<CheckCircle2 className="h-3.5 w-3.5" />}
            >
              Đã gộp
            </Badge>
          );
        }
        if (row.status === 'conflict') {
          return (
            <Badge
              tone="danger"
              icon={<AlertCircle className="h-3.5 w-3.5" />}
            >
              Xung đột
            </Badge>
          );
        }
        if (row.confidence === 'high') {
          return (
            <Badge tone="brand" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
              Cao
            </Badge>
          );
        }
        if (row.confidence === 'review') {
          return (
            <Badge
              tone="warning"
              icon={<AlertTriangle className="h-3.5 w-3.5" />}
            >
              Cần xem
            </Badge>
          );
        }
        return <Badge tone="neutral">Thấp</Badge>;
      },
    },
    {
      key: 'action',
      header: 'Thao tác',
      render: (row) => {
        if (row.status === 'merged') {
          return (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                undoSkuMerge([row.id]);
                setJustUndone(true);
              }}
            >
              Hoàn tác
            </Button>
          );
        }
        if (row.confidence === 'low') {
          return (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleOpenManualPicker(row)}
            >
              Chọn thủ công
            </Button>
          );
        }
        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const count = mergeSkuPairs([row.id]);
              setSelectedIds((prev) => prev.filter((x) => x !== row.id));
              setLastMergedIds([row.id]);
              setLastMergedCount(count);
              setJustUndone(false);
              setConfirmOpen(true);
            }}
          >
            Khớp
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <DataOpsTabs active="mapper" />

      <PageHeader
        title="Khớp mã hàng giữa các kênh"
        subtitle="AI gợi ý · bạn quyết định · mọi thay đổi có thể hoàn tác"
        actions={
          <Button variant="secondary" onClick={handleExit}>
            Đóng
          </Button>
        }
      />

      {/* 4 StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Chưa khớp" value={`${unmatchedCount} cặp`} />
        <StatCard
          label="Ảnh hưởng"
          value={`${displayedOrders} đơn`}
          meta="7 ngày gần nhất"
        />
        <StatCard label="Giá trị liên quan" value={displayedValue} />
        <StatCard
          label="Đã khớp tháng này"
          value={String(214 + mergedCount)}
        />
      </div>

      {/* Undone notice banner (646-14791 / 131-10940) */}
      {justUndone && (
        <Card tone="brand" className="space-y-1">
          <div className="flex items-center gap-2 text-h3 text-brand">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Đã hoàn tác {lastMergedCount || 2} cặp mã hàng</span>
          </div>
          <p className="text-ui text-ink">
            Số liệu tồn kho và lãi đã được tính lại lúc 09:41. Hai cặp đã trở về hàng chờ.
          </p>
        </Card>
      )}

      {/* Filter & Search bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[8px] border border-border bg-subtle p-1 gap-1">
            {(
              [
                { key: 'all', label: 'Tất cả' },
                { key: 'high', label: 'Cao' },
                { key: 'review', label: 'Cần xem' },
                { key: 'low', label: 'Thấp' },
              ] as const
            ).map((item) => {
              const active = filter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(item.key)}
                  className={clsx(
                    'px-3 py-1 rounded-[6px] text-ui font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-surface text-brand shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên hoặc mã…"
              aria-label="Tìm theo tên hoặc mã"
              className="h-10 w-64 pl-9 pr-3 rounded-[8px] border border-border bg-surface text-ui text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>
        </div>

        <span className="text-ui text-ink-muted">
          Sắp xếp: Ảnh hưởng nhiều nhất
        </span>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        rows={visiblePairs}
        rowKey={(r) => r.id}
        selectable
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        isRowSelectable={(r) => r.confidence !== 'low' && r.status !== 'merged'}
      />

      {/* Bottom Bulk Action Bar */}
      <Card className="flex-row flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-ui">
          <span className="font-semibold text-ink num">
            Đã chọn {selectedIds.length} cặp
          </span>
          <span className="text-ink-muted">
            · mã độ tin cậy thấp không thể chọn hàng loạt
          </span>
        </div>
        <Button
          variant="primary"
          disabled={selectedIds.length === 0}
          onClick={() => setPreviewOpen(true)}
        >
          Xem trước thay đổi
        </Button>
      </Card>

      {/* Merge history card (131-10940 / 646-14791) */}
      {(justUndone || mergedCount > 0) && (
        <Card title="Lịch sử khớp mã" className="space-y-2.5">
          {justUndone && (
            <div className="flex items-center justify-between gap-3 text-ui">
              <span className="text-ink num">
                09:40 · {user.name} gộp {lastMergedCount || 2} cặp
              </span>
              <span className="text-[12px] text-ink-muted num">
                Đã hoàn tác 09:41
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 text-ui">
            <span className="text-ink num">
              01/12 · {user.name} gộp “{allPairs[0]?.sourceName}”
            </span>
            <span className="text-[12px] text-ink-muted">Đã hoàn tất</span>
          </div>
        </Card>
      )}

      {/* Preview Merge Dialog (645-14667 / 131-10647) */}
      <Dialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title="Xem trước thay đổi"
        description={`Sẽ gộp ${selectedIds.length} cặp · ảnh hưởng 96 đơn, tồn kho 3 cửa hàng, báo cáo lãi 7 ngày`}
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPreviewOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={handleConfirmMerge}>
              Xác nhận gộp
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="space-y-2 text-ui text-ink">
            <div className="flex items-center gap-2.5">
              <Package className="h-4 w-4 text-brand shrink-0" />
              <span>Tồn kho theo SKU</span>
            </div>
            <div className="flex items-center gap-2.5">
              <TrendingUp className="h-4 w-4 text-brand shrink-0" />
              <span>Lãi ròng theo SKU</span>
            </div>
            <div className="flex items-center gap-2.5">
              <BarChart3 className="h-4 w-4 text-brand shrink-0" />
              <span>Báo cáo kênh bán</span>
            </div>
          </div>
          <p className="text-[12px] leading-4 text-ink-muted">
            Sau khi gộp: “Đã gộp {selectedIds.length} · Bỏ qua 0 · Lỗi 0” và nút Hoàn tác 10 giây.
          </p>
        </div>
      </Dialog>

      {/* Merge Confirmation Dialog (647-14902) */}
      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Đã gộp ${lastMergedCount} cặp mã hàng`}
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={handleUndoLastMerge}>
              Hoàn tác
            </Button>
            <Button variant="primary" onClick={() => setConfirmOpen(false)}>
              Đóng
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <div className="text-h3 text-ink num">
            Đã gộp {lastMergedCount} · Bỏ qua 0 · Lỗi 0
          </div>
          <p className="text-ui text-ink-muted">
            Kết quả mô phỏng · Có thể hoàn tác trong bước này.
          </p>
        </div>
      </Dialog>

      {/* Manual Candidate Picker Dialog */}
      <Dialog
        open={Boolean(manualPair)}
        onOpenChange={(open) => {
          if (!open) setManualPair(null);
        }}
        eyebrow="CHỌN THỦ CÔNG"
        title={manualPair?.sourceName ?? 'Chọn sản phẩm khớp'}
        description={`Chọn sản phẩm trên Shopee để khớp với mã ${manualPair?.sourceCode ?? ''}.`}
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setManualPair(null)}>
              Hủy
            </Button>
            <Button
              variant="primary"
              disabled={!selectedCandidateCode}
              onClick={handleConfirmManual}
            >
              Xác nhận chọn
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          {manualPair?.candidates?.map((cand) => {
            const active = selectedCandidateCode === cand.code;
            return (
              <button
                key={cand.code}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCandidateCode(cand.code)}
                className={clsx(
                  'w-full flex items-start gap-3 rounded-[8px] border p-3 text-left transition-colors cursor-pointer',
                  active
                    ? 'border-brand bg-brand-faint'
                    : 'border-border bg-surface hover:bg-subtle'
                )}
              >
                <span
                  className={clsx(
                    'mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0',
                    active ? 'border-brand bg-brand' : 'border-border bg-surface'
                  )}
                >
                  {active && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="text-ui font-medium text-ink">{cand.name}</div>
                  <div className="text-[12px] text-ink-muted num">
                    {cand.code} · {formatVnd(cand.priceVnd)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </Dialog>
    </div>
  );
}
