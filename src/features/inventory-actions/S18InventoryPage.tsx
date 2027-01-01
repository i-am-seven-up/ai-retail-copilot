import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertTriangle, ArrowRightLeft, TrendingUp } from 'lucide-react';
import { useDemo } from '../../store/useDemo';
import {
  formatVnd,
  selectActiveBranchLabel,
  selectActiveUser,
  selectScopedSkus,
  selectSkuStockCount,
} from '../../data/selectors';
import { PageHeader } from '../../components/PageHeader';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import type { ProductSku } from '../../data/types';

export function S18InventoryPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const activeUser = selectActiveUser(state);
  const allSkus = selectScopedSkus(state);
  const branchLabel = selectActiveBranchLabel(state);
  const openOverlay = useDemo((s) => s.openOverlay);

  const isTuan = state.activeWorkspaceId === 'ws-tuan';
  const isHungWs = state.activeWorkspaceId === 'ws-hung';
  const canViewFinance = activeUser.permissions.canViewFinance;
  const canPlan = activeUser.id === 'hung' || activeUser.id === 'khanh';

  const [tuanFilter, setTuanFilter] = useState<'slow' | 'all'>('slow');

  const slowSkus = allSkus.filter((s) => s.isSlowMoving);
  const displayedSkus =
    isTuan && tuanFilter === 'slow' ? slowSkus : allSkus;

  const totalDisplayedUnits = displayedSkus.reduce(
    (sum, s) => sum + selectSkuStockCount(s, state.selectedBranchId),
    0
  );

  const missingCogsSku = canViewFinance
    ? allSkus.find((s) => s.unitCostVnd === null)
    : undefined;

  const primarySku = allSkus[0];
  const secondarySku = allSkus[1];

  const getPrimaryStockDisplay = (sku: ProductSku | undefined) => {
    if (!sku) return 0;
    if (isHungWs && state.selectedBranchId === 'all') {
      return sku.branchStock['br-hung-bh'] ?? selectSkuStockCount(sku, 'all');
    }
    return selectSkuStockCount(sku, state.selectedBranchId);
  };

  const handleForecastClick = () => {
    if (canPlan) {
      navigate('/inventory/forecast');
    } else {
      openOverlay({
        type: 'info-modal',
        preset: isTuan ? 'no-sample-tuan' : 'no-sample-generic',
      });
    }
  };

  const handleTransferClick = () => {
    if (canPlan) {
      navigate('/inventory/transfers');
    } else {
      openOverlay({
        type: 'info-modal',
        preset: isTuan ? 'no-sample-tuan' : 'no-sample-generic',
      });
    }
  };

  const columns: DataTableColumn<ProductSku>[] = [
    {
      key: 'code',
      header: 'Mã SKU',
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-semibold text-brand">{row.code}</span>
          {canViewFinance && row.unitCostVnd === null && (
            <Badge tone="warning">Thiếu giá vốn</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'name',
      header: 'Sản phẩm',
      render: (row) => <span className="font-medium text-ink">{row.name}</span>,
    },
    {
      key: 'source',
      header: 'Nguồn',
      render: (row) => (
        <span className="text-ink-muted">{row.sourceLabel}</span>
      ),
    },
    {
      key: 'stock',
      header: 'Khả dụng',
      align: 'right',
      render: (row) => {
        const count = selectSkuStockCount(row, state.selectedBranchId);
        const bhCount =
          isHungWs && state.selectedBranchId === 'all'
            ? row.branchStock['br-hung-bh']
            : undefined;
        return (
          <div className="flex flex-col items-end">
            <span className="font-semibold text-ink num">{count}</span>
            {typeof bhCount === 'number' && row.code === 'SER-C30' && (
              <span className="text-label text-ink-muted font-normal num">
                CN Biên Hòa: {bhCount}
              </span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tổng quan tồn kho"
        subtitle={`Phạm vi: ${branchLabel}`}
        actions={
          <>
            <Button
              variant="secondary"
              iconLeft={<TrendingUp className="h-4 w-4" />}
              onClick={handleForecastClick}
            >
              {canPlan ? 'Dự báo SER-C30' : 'Dự báo nhu cầu'}
            </Button>
            <Button
              variant="secondary"
              iconLeft={<ArrowRightLeft className="h-4 w-4" />}
              onClick={handleTransferClick}
            >
              Chuyển kho
            </Button>
          </>
        }
      />

      {missingCogsSku && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-warn/50 bg-warn-bg px-4 py-3"
        >
          <div className="flex items-center gap-2.5 text-warn-ink">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <div className="text-ui">
              <span className="font-semibold">
                {missingCogsSku.code} ({missingCogsSku.name}) đang thiếu giá vốn.
              </span>{' '}
              Chưa thể tính vốn đọng chính xác cho mã này cho đến khi cập nhật giá nhập.
            </div>
          </div>
          {activeUser.permissions.canManageData && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/data/quality')}
            >
              Kiểm tra dữ liệu
            </Button>
          )}
        </div>
      )}

      {primarySku && (
        <Card padding="lg">
          <div className="space-y-2">
            <h2 className="text-h2 text-brand">Tồn kho trong phạm vi cửa hàng</h2>
            <p className="text-h3 text-ink num">
              {primarySku.code} · {primarySku.name} · Khả dụng{' '}
              {getPrimaryStockDisplay(primarySku)}
            </p>
            {secondarySku && (
              <p className="text-ui text-ink-muted num">
                {secondarySku.code} · {secondarySku.name} · Khả dụng{' '}
                {getPrimaryStockDisplay(secondarySku)}
                {isTuan && ` · Tổng nhóm tồn chậm: ${totalDisplayedUnits} cái`}
              </p>
            )}
            <div className="pt-2">
              <Button
                variant="ghost"
                className="bg-subtle text-ink hover:bg-brand-tint hover:text-brand"
                onClick={() => navigate(`/inventory/sku/${primarySku.code}`)}
              >
                Xem chi tiết SKU
              </Button>
            </div>
          </div>
        </Card>
      )}

      <Card
        title="Danh sách SKU"
        subtitle={
          isTuan
            ? `Tổng khả dụng đang hiển thị: ${totalDisplayedUnits} cái`
            : undefined
        }
        headerRight={
          isTuan ? (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={tuanFilter === 'slow' ? 'primary' : 'secondary'}
                aria-pressed={tuanFilter === 'slow'}
                onClick={() => setTuanFilter('slow')}
              >
                Nhóm tồn chậm (480)
              </Button>
              <Button
                size="sm"
                variant={tuanFilter === 'all' ? 'primary' : 'secondary'}
                aria-pressed={tuanFilter === 'all'}
                onClick={() => setTuanFilter('all')}
              >
                Tất cả SKU ({allSkus.length})
              </Button>
            </div>
          ) : canViewFinance && missingCogsSku === undefined ? (
            <Badge tone="brand">
              {formatVnd(
                displayedSkus.reduce((sum, s) => {
                  if (isHungWs && state.selectedBranchId !== 'all') {
                    return (
                      sum +
                      selectSkuStockCount(s, state.selectedBranchId) *
                        (s.unitCostVnd ?? 0)
                    );
                  }
                  return sum + s.tiedCapitalVnd;
                }, 0)
              )}{' '}
              vốn tồn mẫu
            </Badge>
          ) : undefined
        }
      >
        <DataTable
          columns={columns}
          rows={displayedSkus}
          rowKey={(row) => row.id}
          onRowClick={(row) => navigate(`/inventory/sku/${row.code}`)}
        />
      </Card>
    </div>
  );
}
