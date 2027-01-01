import { useNavigate } from 'react-router';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRightLeft,
  ChevronDown,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '../../components/Badge';
import { BarRow } from '../../components/BarRow';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { StatCard } from '../../components/StatCard';
import {
  computeFinance,
  formatTr,
  formatVnd,
  selectActiveUser,
  selectActiveWorkspace,
  selectLockedBranchId,
  selectScopedBranches,
  selectScopedFinance,
  selectScopedSkus,
  selectSkuStockCount,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

interface SlowCapitalRow {
  id: string;
  skuCode: string;
  label: string;
  stockText: string;
  ageDays: number;
  capitalVnd: number;
}

export function S07ChainOverviewPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const pushToast = state.pushToast;

  const lockedBranchId = selectLockedBranchId(state);

  if (!user.permissions.canViewFinance || lockedBranchId) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="GIỚI HẠN QUYỀN TRUY CẬP"
        title="Giới hạn quyền truy cập"
        description="Báo cáo tổng quan chuỗi chỉ mở cho vai trò điều hành chuỗi hoặc điều phối vận hành."
        primaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    );
  }

  if (!workspace.supportsMultiBranchScope) {
    return (
      <EmptyState
        kind="no-sample"
        eyebrow={workspace.name.toUpperCase()}
        title="Cửa hàng chỉ có 1 chi nhánh"
        description="Tổng quan đa chi nhánh chỉ áp dụng cho mô hình chuỗi. Bạn có thể xem phân tích doanh số và lợi nhuận của cửa hàng."
        primaryAction={{
          label: 'Mở Phân tích doanh số',
          onClick: () => navigate('/analytics/sales'),
        }}
      />
    );
  }

  const branches = selectScopedBranches(state);
  const chainFin = computeFinance(
    selectScopedFinance(state, '2026-11', 'all')
  );

  const featuredIds = [
    'br-hung-q1',
    'br-hung-td',
    'br-hung-dn',
    'br-hung-q7',
    'br-hung-bh',
  ];

  const featuredBranches = featuredIds.map((id) => {
    const b = branches.find((item) => item.id === id);
    const fin = computeFinance(selectScopedFinance(state, '2026-11', id));
    const marginPct =
      fin.revenueVnd > 0
        ? Math.round((fin.netProfitVnd / fin.revenueVnd) * 100)
        : 0;
    return {
      id,
      name: b?.name ?? id,
      fin,
      marginPct,
    };
  });

  const bestBranch = featuredBranches[0];
  const worstBranch = featuredBranches[featuredBranches.length - 1];
  const maxAbsProfit = Math.max(
    1,
    ...featuredBranches.map((b) => Math.abs(b.fin.netProfitVnd))
  );

  const skus = selectScopedSkus(state);
  const ttm = skus.find((s) => s.code === 'TTM-400');
  const ser = skus.find((s) => s.code === 'SER-C30');

  const slowRows: SlowCapitalRow[] = [
    {
      id: 'row-ttm',
      skuCode: 'TTM-400',
      label: 'Tẩy trang Micellar 400ml · Toàn chuỗi',
      stockText: `${ttm ? selectSkuStockCount(ttm, 'all') : 480} cái`,
      ageDays: ttm?.stockAgeDays ?? 52,
      capitalVnd: ttm?.tiedCapitalVnd ?? 62_400_000,
    },
    {
      id: 'row-ser',
      skuCode: 'SER-C30',
      label: 'Serum C · CN Biên Hòa',
      stockText: `${ser?.branchStock['br-hung-bh'] ?? 20} hộp`,
      ageDays: ser?.stockAgeDays ?? 48,
      capitalVnd: ser?.tiedCapitalVnd ?? 2_960_000,
    },
  ];

  const slowColumns: DataTableColumn<SlowCapitalRow>[] = [
    {
      key: 'label',
      header: 'SẢN PHẨM / CHI NHÁNH',
      render: (row) => <span className="font-medium text-ink">{row.label}</span>,
    },
    {
      key: 'stockText',
      header: 'TỒN KHO',
      render: (row) => <span className="num">{row.stockText}</span>,
    },
    {
      key: 'ageDays',
      header: 'TUỔI TỒN',
      render: (row) => (
        <span className="text-warn-ink font-medium num">{row.ageDays} ngày</span>
      ),
    },
    {
      key: 'capitalVnd',
      header: 'VỐN ĐỌNG',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-ink num">
          {formatVnd(row.capitalVnd)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tổng quan Chuỗi 15 Chi nhánh (3 Tỉnh thành)"
        subtitle={`Dành cho ${user.name} · P&L hợp nhất, đối soát từ nguồn gốc`}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              iconRight={<ChevronDown className="h-4 w-4" />}
              onClick={() =>
                pushToast('Đang hiển thị kỳ cố định Tháng 11/2026 (01–30/11)', 'brand')
              }
            >
              Tháng 11/2026
            </Button>
            <Button
              variant="secondary"
              size="sm"
              iconLeft={<Printer className="h-4 w-4" />}
              onClick={() =>
                pushToast(
                  'Đã chuẩn bị bản xuất PDF in trắng đen (an toàn màu, mô phỏng)',
                  'success'
                )
              }
            >
              Xuất PDF In Trắng Đen (An toàn màu)
            </Button>
            <Button
              variant="ghost"
              size="sm"
              iconLeft={<ArrowRightLeft className="h-4 w-4" />}
              onClick={() => navigate('/inventory/transfers')}
            >
              Chuyển kho
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Tổng Lãi Ròng Chuỗi"
          value={formatTr(chainFin.netProfitVnd)}
          delta="+9,4% so với kỳ trước"
          deltaTone="success"
        />
        <StatCard
          label="Vốn Tồn Đọng Toàn Chuỗi"
          value="286,0 tr ₫"
          delta="-15% mục tiêu"
          deltaTone="danger"
        />
        <StatCard
          label="Chi Nhánh Hiệu Quả Nhất"
          value={`${bestBranch.name} (+${bestBranch.marginPct}%)`}
          delta="Dẫn đầu hiệu quả chuỗi"
          deltaTone="success"
          onCtaClick={() => navigate(`/analytics/branches/${bestBranch.id}`)}
          ctaLabel="Xem"
        />
        <StatCard
          label="Chi Nhánh Cần Can Thiệp"
          value={`${worstBranch.name} (${worstBranch.marginPct}%)`}
          delta="Cần kiểm tra chi phí"
          deltaTone="danger"
          onCtaClick={() => navigate(`/analytics/branches/${worstBranch.id}`)}
          ctaLabel="Xem"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card
          title="So sánh Lãi Ròng Top & Bottom Chi nhánh"
          subtitle="Lãi ròng thực tế • triệu ₫ • 01–30/11"
          className="lg:col-span-7 space-y-3"
        >
          <div className="space-y-2.5">
            {featuredBranches.map((br) => {
              const isLoss = br.fin.netProfitVnd < 0;
              const isWarn = !isLoss && br.fin.netProfitVnd < 20_000_000;
              const pct = Math.max(
                8,
                Math.round((Math.abs(br.fin.netProfitVnd) / maxAbsProfit) * 100)
              );

              return (
                <div
                  key={br.id}
                  className="flex items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <BarRow
                      label={br.name}
                      valueText={formatTr(br.fin.netProfitVnd)}
                      percent={pct}
                      tone={isLoss ? 'danger' : isWarn ? 'warning' : 'brand'}
                      onClick={() => navigate(`/analytics/branches/${br.id}`)}
                    />
                  </div>
                  <div className="w-[96px] shrink-0 flex justify-end">
                    {isLoss ? (
                      <Badge
                        tone="danger"
                        icon={<AlertCircle className="h-3 w-3" />}
                      >
                        Lỗ
                      </Badge>
                    ) : isWarn ? (
                      <Badge
                        tone="warning"
                        icon={<AlertTriangle className="h-3 w-3" />}
                      >
                        Theo dõi
                      </Badge>
                    ) : (
                      <Badge
                        tone="brand"
                        icon={<ShieldCheck className="h-3 w-3" />}
                      >
                        Lãi
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-border/60 text-label text-ink-muted font-normal space-y-0.5">
            <div>Có lãi · △ Cần theo dõi · ! Lỗ thực tế</div>
            <div>Nhãn &amp; giá trị luôn hiển thị khi in trắng đen.</div>
          </div>
        </Card>

        <Card
          title="Đề xuất Tối ưu Chuỗi từ AI"
          headerRight={<Badge tone="brand">v2.0 preview</Badge>}
          className="lg:col-span-5 space-y-3"
        >
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => navigate('/inventory/transfers')}
              className="w-full text-left flex items-start gap-3 rounded-[8px] p-2 -mx-2 hover:bg-brand-faint transition-colors cursor-pointer"
            >
              <span className="text-label text-brand font-bold num pt-0.5">
                01
              </span>
              <span className="text-ui text-ink">
                Luân chuyển 6 hộp Serum C từ CN Biên Hòa sang CN Quận 7 (tránh
                tồn kho)
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/actions/PLAN-203')}
              className="w-full text-left flex items-start gap-3 rounded-[8px] p-2 -mx-2 hover:bg-brand-faint transition-colors cursor-pointer"
            >
              <span className="text-label text-brand font-bold num pt-0.5">
                02
              </span>
              <span className="text-ui text-ink">
                Tạo Combo Kem chống nắng + Tẩy trang tăng AOV +18%
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/inventory/forecast')}
              className="w-full text-left flex items-start gap-3 rounded-[8px] p-2 -mx-2 hover:bg-brand-faint transition-colors cursor-pointer"
            >
              <span className="text-label text-brand font-bold num pt-0.5">
                03
              </span>
              <span className="text-ui text-ink">
                Dự báo nhập hàng đợt Siêu Sale 12.12 &amp; Tết Nguyên Đán
              </span>
            </button>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/copilot')}
              className="text-ui font-semibold text-brand hover:underline cursor-pointer"
            >
              Hỏi AI Copilot chi tiết từng chi nhánh →
            </button>
          </div>
        </Card>
      </div>

      <Card
        title="Top vốn tồn đọng cần giải phóng"
        headerRight={
          <span className="text-label text-brand font-semibold num">
            Ưu tiên theo giá trị vốn • Đã xác thực 08:15
          </span>
        }
      >
        <DataTable
          columns={slowColumns}
          rows={slowRows}
          rowKey={(r) => r.id}
          onRowClick={(r) => navigate(`/inventory/sku/${r.skuCode}`)}
        />
      </Card>
    </div>
  );
}
