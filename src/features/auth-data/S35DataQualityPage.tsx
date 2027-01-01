import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { StatCard } from '../../components/StatCard';
import {
  selectActiveUser,
  selectActiveWorkspace,
  selectIsShopeeDegraded,
  selectScopedSkuPairs,
  selectScopedSkus,
  selectScopedSources,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';
import { DataOpsTabs } from './S34DataSourcesPage';

interface QualityIssueRow {
  id: string;
  issue: string;
  source: string;
  countLabel: string;
  affectedMetric: string;
  open: boolean;
  actionLabel: string;
  to: string;
}

export function S35DataQualityPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const shopeeDegraded = selectIsShopeeDegraded(state);
  const sources = selectScopedSources(state);
  const kiotviet = sources.find((s) => s.key === 'kiotviet');
  const shopee = sources.find((s) => s.key === 'shopee');
  const kiotvietDisconnected = kiotviet?.status === 'disconnected';
  const shopeeDisconnected = shopee?.status === 'disconnected';
  const shopeeRecovered = Boolean(
    shopee?.recoveredOrdersCount && shopee.recoveredOrdersCount > 0
  );
  const skuPairs = selectScopedSkuPairs(state);
  const skus = selectScopedSkus(state);
  const pushToast = useDemo((s) => s.pushToast);

  const [period, setPeriod] = useState<'7d' | '30d'>('7d');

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

  const unmatchedCount = skuPairs.filter((p) => p.status !== 'merged').length;
  const missingCogsCount = skus.filter((s) => s.unitCostVnd === null).length;
  const missingCogsLabel =
    missingCogsCount > 0 ? `${missingCogsCount} SKU` : '12 SKU';

  const rows: QualityIssueRow[] = [
    ...(kiotvietDisconnected
      ? [
          {
            id: 'q-kiotviet',
            issue: 'KiotViet POS đã ngắt kết nối',
            source: 'KiotViet',
            countLabel: 'Tạm dừng từ 08:15',
            affectedMetric: 'Doanh thu quầy, tồn kho',
            open: true,
            actionLabel: 'Kết nối lại',
            to: '/settings/health',
          },
        ]
      : []),
    {
      id: 'q-shopee',
      issue: shopeeDisconnected ? 'Shopee đã ngắt kết nối' : 'Thiếu phí sàn',
      source: 'Shopee',
      countLabel: shopeeDegraded
        ? '86 đơn'
        : shopeeDisconnected
          ? 'Tạm dừng'
          : '0 đơn',
      affectedMetric: 'Lãi ròng',
      open: shopeeDegraded || shopeeDisconnected,
      actionLabel: 'Kết nối lại',
      to: '/settings/health',
    },
    {
      id: 'q-sku',
      issue: 'Mã hàng chưa khớp',
      source: 'KiotViet ↔ Shopee',
      countLabel: `${unmatchedCount} cặp`,
      affectedMetric: 'Tồn kho, lãi theo SKU',
      open: unmatchedCount > 0,
      actionLabel: 'Khớp mã',
      to: '/sync/sku-mapper',
    },
    {
      id: 'q-cogs',
      issue: 'Thiếu giá vốn',
      source: 'KiotViet',
      countLabel: missingCogsLabel,
      affectedMetric: 'Biên lãi',
      open: true,
      actionLabel: 'Xem SKU',
      to: '/inventory',
    },
  ];

  const columns: DataTableColumn<QualityIssueRow>[] = [
    {
      key: 'issue',
      header: 'Vấn đề',
      render: (r) => <span className="font-medium text-ink">{r.issue}</span>,
    },
    {
      key: 'source',
      header: 'Nguồn',
      render: (r) => <span className="text-ink-muted">{r.source}</span>,
    },
    {
      key: 'count',
      header: 'Số bản ghi',
      render: (r) => <span className="num text-ink">{r.countLabel}</span>,
    },
    {
      key: 'affected',
      header: 'Chỉ số bị ảnh hưởng',
      render: (r) => <span className="text-ink">{r.affectedMetric}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (r) =>
        r.open ? (
          <Badge tone="warning" icon={<AlertTriangle className="h-3.5 w-3.5" />}>
            Đang mở
          </Badge>
        ) : (
          <Badge tone="success" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
            Đã xử lý
          </Badge>
        ),
    },
    {
      key: 'action',
      header: 'Khắc phục',
      render: (r) => (
        <Button variant="ghost" size="sm" onClick={() => navigate(r.to)}>
          {r.actionLabel}
        </Button>
      ),
    },
  ];

  const totalOrders = period === '7d' ? 1290 : 5420;
  const syncedOrders = shopeeDegraded ? totalOrders - 86 : totalOrders;
  const coveragePct = shopeeDegraded
    ? period === '7d'
      ? '93%'
      : '98%'
    : '100%';

  return (
    <div className="space-y-6">
      <DataOpsTabs active="quality" />

      <PageHeader
        title="Chất lượng dữ liệu"
        subtitle={`${
          period === '7d' ? '7 ngày qua' : '30 ngày qua'
        } · số liệu thiếu không được tính là 0`}
        actions={
          <Button
            variant="secondary"
            iconRight={<ChevronDown className="h-4 w-4" />}
            onClick={() => {
              const next = period === '7d' ? '30d' : '7d';
              setPeriod(next);
              pushToast(
                `Đã chuyển kỳ kiểm tra chất lượng sang ${
                  next === '7d' ? '7 ngày qua' : '30 ngày qua'
                }`,
                'brand'
              );
            }}
          >
            {period === '7d' ? '7 ngày qua' : '30 ngày qua'}
          </Button>
        }
      />

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Độ phủ đơn hàng"
          value={coveragePct}
          delta={`${syncedOrders.toLocaleString('vi-VN')}/${totalOrders.toLocaleString('vi-VN')}`}
          deltaTone={shopeeDegraded ? 'warning' : 'success'}
        />
        <StatCard
          label="Chi nhánh đủ dữ liệu"
          value={workspace.supportsMultiBranchScope ? '15/15' : '1/1'}
          delta="Đủ"
          deltaTone="success"
        />
        <StatCard
          label="Mã hàng chưa khớp"
          value={String(unmatchedCount)}
          delta={unmatchedCount > 0 ? 'Đang mở' : 'Đã khớp'}
          deltaTone={unmatchedCount > 0 ? 'warning' : 'success'}
        />
        <StatCard
          label="Đồng bộ thành công cuối"
          value={kiotvietDisconnected ? 'Đã ngắt' : '08:15'}
          meta={
            kiotvietDisconnected
              ? 'KiotViet đã ngắt kết nối'
              : shopeeDegraded
                ? 'KiotViet · Shopee 23:40'
                : shopeeDisconnected
                  ? 'KiotViet · Shopee đã ngắt'
                  : 'KiotViet · Shopee 08:15'
          }
        />
      </div>

      {/* Main 2-column table + affected metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.8fr_1fr] gap-6 items-start">
        <div className="space-y-3">
          <h2 className="text-h3 text-ink">Vấn đề chất lượng</h2>
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(r) => r.id}
          />
        </div>

        <Card title="Chỉ số bị ảnh hưởng" className="space-y-3">
          <div className="flex items-center justify-between gap-3 text-ui">
            <span className="text-ink">Lãi ròng</span>
            <Badge
              tone={
                shopeeDegraded || shopeeDisconnected || kiotvietDisconnected
                  ? 'warning'
                  : 'success'
              }
            >
              {kiotvietDisconnected
                ? 'thiếu KiotViet'
                : shopeeDegraded
                  ? 'loại 86 đơn'
                  : shopeeDisconnected
                    ? 'thiếu Shopee'
                    : 'đủ dữ liệu'}
            </Badge>
          </div>
          <div className="flex items-center justify-between gap-3 text-ui">
            <span className="text-ink">Tồn kho online</span>
            <Badge
              tone={
                shopeeDegraded || shopeeDisconnected || kiotvietDisconnected
                  ? 'warning'
                  : 'success'
              }
            >
              {shopeeDegraded
                ? 'đến 23:40'
                : shopeeDisconnected || kiotvietDisconnected
                  ? 'ngừng cập nhật'
                  : 'đến 08:15'}
            </Badge>
          </div>
          <div className="flex items-center justify-between gap-3 text-ui">
            <span className="text-ink">Biên lãi</span>
            <Badge tone="warning">thiếu {missingCogsLabel}</Badge>
          </div>
          <p className="text-[12px] leading-4 text-ink-muted pt-1">
            Số liệu thiếu không được tính là 0.
          </p>
        </Card>
      </div>

      {/* Sync history */}
      <Card title="Lịch sử đồng bộ" className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-3 text-ui">
          <span className="text-ink-muted num w-12">08:15</span>
          <span className="text-ink font-medium w-20">Shopee</span>
          {shopeeDegraded ? (
            <>
              <Badge
                tone="warning"
                icon={<AlertTriangle className="h-3.5 w-3.5" />}
              >
                Một phần
              </Badge>
              <span className="text-ink-muted num">86 đơn bị loại</span>
            </>
          ) : shopeeDisconnected ? (
            <>
              <Badge tone="danger" icon={<AlertCircle className="h-3.5 w-3.5" />}>
                Đã ngắt kết nối
              </Badge>
              <span className="text-ink-muted">Chờ kết nối lại</span>
            </>
          ) : (
            <>
              <Badge tone="success" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                Thành công
              </Badge>
              <span className="text-ink-muted num">
                {shopeeRecovered ? '86 đơn đã bổ sung' : 'Đã đồng bộ'}
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-ui">
          <span className="text-ink-muted num w-12">08:15</span>
          <span className="text-ink font-medium w-20">KiotViet</span>
          {kiotvietDisconnected ? (
            <>
              <Badge tone="danger" icon={<AlertCircle className="h-3.5 w-3.5" />}>
                Đã ngắt kết nối
              </Badge>
              <span className="text-ink-muted">Chờ kết nối lại</span>
            </>
          ) : (
            <>
              <Badge tone="brand" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                Thành công
              </Badge>
              <span className="text-ink-muted num">1.204 đơn</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-ui">
          <span className="text-ink-muted num w-12">23:40</span>
          <span className="text-ink font-medium w-20">Shopee</span>
          <Badge tone="danger" icon={<AlertCircle className="h-3.5 w-3.5" />}>
            Thất bại
          </Badge>
          <span className="text-ink-muted">Phiên hết hạn</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-ui">
          <span className="text-ink-muted num w-12">23:30</span>
          <span className="text-ink font-medium w-20">Shopee</span>
          <Badge tone="brand" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
            Thành công
          </Badge>
          <span className="text-ink-muted num">312 đơn</span>
        </div>
      </Card>
    </div>
  );
}
