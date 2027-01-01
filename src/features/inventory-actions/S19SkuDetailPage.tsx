import { useNavigate, useParams } from 'react-router';
import { Bookmark, Link2, ShieldCheck, TrendingUp } from 'lucide-react';
import { useDemo } from '../../store/useDemo';
import {
  formatVnd,
  selectActiveBranchLabel,
  selectActiveUser,
  selectSkuByParam,
  selectSkuStockCount,
} from '../../data/selectors';
import { PageHeader } from '../../components/PageHeader';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';

interface SkuSourceRow {
  id: string;
  source: string;
  sourceCode: string;
  updatedAt: string;
  stockCount: number;
}

function resolveEvidenceId(workspaceId: string, skuCode: string): string {
  if (workspaceId === 'ws-binh-an') {
    return skuCode === 'BIM-M' ? 'ev-binhan-bimm' : 'ev-binhan-suabot';
  }
  if (workspaceId === 'ws-hung') {
    if (skuCode === 'TTM-400') return 'ev-hung-micellar';
    if (skuCode === 'SUN-SPF50') return 'ev-hung-sunspf50';
    return 'ev-hung-serc30';
  }
  return skuCode === 'JEAN-32' ? 'ev-tuan-jean32' : 'ev-tuan-stock';
}

export function S19SkuDetailPage() {
  const navigate = useNavigate();
  const { id = '' } = useParams<{ id: string }>();
  const state = useDemo();
  const activeUser = selectActiveUser(state);
  const sku = selectSkuByParam(state, id);
  const branchLabel = selectActiveBranchLabel(state);
  const openOverlay = useDemo((s) => s.openOverlay);

  if (!sku) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Chi tiết sản phẩm"
          backAction={{ label: 'Quay lại Tồn kho', to: '/inventory' }}
        />
        <EmptyState
          kind="empty"
          title="Không tìm thấy mã hàng trong cửa hàng này"
          description="Mã sản phẩm không thuộc không gian làm việc hiện tại hoặc chưa được đồng bộ."
          primaryAction={{
            label: 'Về danh sách tồn kho',
            onClick: () => navigate('/inventory'),
          }}
        />
      </div>
    );
  }

  const canViewFinance = activeUser.permissions.canViewFinance;
  const canPlan = activeUser.id === 'hung' || activeUser.id === 'khanh';
  const isTuan = activeUser.id === 'tuan';
  const isHungWs = state.activeWorkspaceId === 'ws-hung';

  const stockCount =
    isHungWs && state.selectedBranchId === 'all' && sku.code === 'SER-C30'
      ? (sku.branchStock['br-hung-bh'] ?? selectSkuStockCount(sku, 'all'))
      : selectSkuStockCount(sku, state.selectedBranchId);

  const scopeTitle =
    isHungWs && state.selectedBranchId === 'all' && sku.code === 'SER-C30'
      ? 'Biên Hòa'
      : branchLabel;

  const scopedTiedCapitalVnd =
    sku.unitCostVnd === null
      ? null
      : isHungWs && state.selectedBranchId !== 'all'
        ? stockCount * sku.unitCostVnd
        : sku.tiedCapitalVnd;

  const evidenceId = resolveEvidenceId(state.activeWorkspaceId, sku.code);

  const sourceRows: SkuSourceRow[] = [
    {
      id: 'src-kiotviet',
      source: 'KiotViet',
      sourceCode: sku.code,
      updatedAt: sku.syncedAt,
      stockCount,
    },
  ];

  const columns: DataTableColumn<SkuSourceRow>[] = [
    {
      key: 'source',
      header: 'Nguồn',
      render: (row) => <span className="font-medium text-ink">{row.source}</span>,
    },
    {
      key: 'sourceCode',
      header: 'Mã trên nguồn',
      render: (row) => <span className="text-ink num">{row.sourceCode}</span>,
    },
    {
      key: 'updatedAt',
      header: 'Cập nhật',
      render: (row) => <span className="text-ink-muted num">{row.updatedAt}</span>,
    },
    {
      key: 'stockCount',
      header: 'Khả dụng',
      align: 'right',
      render: (row) => <span className="font-semibold text-ink num">{row.stockCount}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chi tiết sản phẩm"
        backAction={{ label: 'Quay lại Tồn kho', to: '/inventory' }}
        actions={
          <>
            <Button
              variant="secondary"
              iconLeft={<TrendingUp className="h-4 w-4" />}
              onClick={() => {
                if (canPlan) {
                  navigate('/inventory/forecast');
                } else {
                  openOverlay({
                    type: 'info-modal',
                    preset: isTuan ? 'no-sample-tuan' : 'no-sample-generic',
                  });
                }
              }}
            >
              Dự báo nhu cầu
            </Button>
            <Button
              variant="secondary"
              iconLeft={<Bookmark className="h-4 w-4" />}
              onClick={() => {
                if (!canViewFinance) {
                  openOverlay({ type: 'info-modal', preset: 'no-sample-generic' });
                } else {
                  navigate('/copilot/saved');
                }
              }}
            >
              Thông tin đã lưu
            </Button>
          </>
        }
      />

      <Card padding="lg">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-h2 text-brand">
              {sku.code} · {sku.name}
            </h2>
            {canViewFinance && sku.unitCostVnd === null && (
              <Badge tone="warning">Thiếu giá vốn</Badge>
            )}
          </div>
          <p className="text-h3 text-ink num">
            {scopeTitle} · Khả dụng {stockCount} · Nguồn {sku.sourceLabel} lúc {sku.syncedAt}
          </p>
          <p className="text-ui text-ink-muted">
            Xem tồn theo nguồn và các mã đã ghép.
          </p>

          {canViewFinance && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border/60">
              <div>
                <div className="text-label text-ink-muted">Giá bán lẻ</div>
                <div className="text-ui font-semibold text-ink num">
                  {formatVnd(sku.retailPriceVnd)}
                </div>
              </div>
              <div>
                <div className="text-label text-ink-muted">Giá vốn</div>
                <div className="text-ui font-semibold text-ink num">
                  {sku.unitCostVnd !== null ? formatVnd(sku.unitCostVnd) : 'Chưa có'}
                </div>
              </div>
              <div>
                <div className="text-label text-ink-muted">Vốn đọng mẫu</div>
                <div className="text-ui font-semibold text-ink num">
                  {scopedTiedCapitalVnd !== null
                    ? formatVnd(scopedTiedCapitalVnd)
                    : 'Chưa có'}
                </div>
              </div>
              <div>
                <div className="text-label text-ink-muted">Tốc độ bán</div>
                <div className="text-ui font-semibold text-ink num">
                  {sku.dailyVelocity.toString().replace('.', ',')} {sku.unit}/ngày
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <Button
              variant="ghost"
              className="bg-subtle text-ink hover:bg-brand-tint hover:text-brand"
              iconLeft={<Link2 className="h-4 w-4" />}
              onClick={() => {
                if (!canViewFinance || activeUser.id === 'lan') {
                  openOverlay({ type: 'info-modal', preset: 'no-sample-generic' });
                } else {
                  navigate('/sync/sku-mapper');
                }
              }}
            >
              Xem ánh xạ
            </Button>
            <Button
              variant="secondary"
              iconLeft={<ShieldCheck className="h-4 w-4" />}
              onClick={() => openOverlay({ type: 'evidence', evidenceId })}
            >
              Xem bằng chứng nguồn
            </Button>
          </div>
        </div>
      </Card>

      <Card title="Tồn theo từng nguồn">
        <DataTable
          columns={columns}
          rows={sourceRows}
          rowKey={(row) => row.id}
          onRowClick={() => openOverlay({ type: 'evidence', evidenceId })}
        />
      </Card>
    </div>
  );
}
