import { useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import {
  computeChannelFinance,
  selectActiveUser,
  selectActiveWorkspace,
  selectScopedBranches,
  selectScopedFinance,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

interface ChannelRow {
  id: string;
  channelName: string;
  revenueVnd: number;
  platformFeeVnd: number;
  coverage: string;
}

function fmtM(vnd: number): string {
  const tenths = Math.round((vnd / 1_000_000) * 10);
  if (tenths % 10 === 0) {
    return (tenths / 10).toLocaleString('vi-VN');
  }
  return (tenths / 10).toLocaleString('vi-VN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function S22ChannelsPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const branches = selectScopedBranches(state);

  if (!user.permissions.canViewFinance) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="GIỚI HẠN QUYỀN TRUY CẬP"
        title="Giới hạn quyền truy cập"
        description="Hiệu quả kênh bán chứa số liệu doanh thu và phí sàn theo từng kênh, chỉ mở cho vai trò tài chính."
        primaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    );
  }

  const scopedRecords = selectScopedFinance(state, '2026-11');
  const posFin = computeChannelFinance(scopedRecords, 'pos');
  const shopeeFin = computeChannelFinance(scopedRecords, 'shopee');

  const mainRows: ChannelRow[] = [
    {
      id: 'pos',
      channelName: 'Cửa hàng',
      revenueVnd: posFin.revenueVnd,
      platformFeeVnd: posFin.platformFeeVnd,
      coverage: '30/30 ngày',
    },
  ];
  if (workspace.id !== 'ws-binh-an') {
    mainRows.push({
      id: 'shopee',
      channelName: 'Shopee',
      revenueVnd: shopeeFin.revenueVnd,
      platformFeeVnd: shopeeFin.platformFeeVnd,
      coverage: '30/30 ngày',
    });
  }

  const columns: DataTableColumn<ChannelRow>[] = [
    {
      key: 'channelName',
      header: 'Kênh',
      render: (r) => <span className="font-medium text-ink">{r.channelName}</span>,
    },
    {
      key: 'revenueVnd',
      header: 'Doanh thu',
      render: (r) => <span className="num">{fmtM(r.revenueVnd)}</span>,
    },
    {
      key: 'platformFeeVnd',
      header: 'Phí nền tảng',
      render: (r) => <span className="num">{fmtM(r.platformFeeVnd)}</span>,
    },
    {
      key: 'coverage',
      header: 'Độ phủ',
      render: (r) => <span className="num">{r.coverage}</span>,
    },
  ];

  // For Hưng Beauty when viewing whole chain, also compute CN Biên Hòa channels
  const showBienHoaBreakdown =
    workspace.id === 'ws-hung' && state.selectedBranchId === 'all';
  const bhRecords = selectScopedFinance(state, '2026-11', 'br-hung-bh');
  const bhPos = computeChannelFinance(bhRecords, 'pos');
  const bhShopee = computeChannelFinance(bhRecords, 'shopee');
  const bhRows: ChannelRow[] = [
    {
      id: 'bh-pos',
      channelName: 'Cửa hàng',
      revenueVnd: bhPos.revenueVnd,
      platformFeeVnd: bhPos.platformFeeVnd,
      coverage: '30/30 ngày',
    },
    {
      id: 'bh-shopee',
      channelName: 'Shopee',
      revenueVnd: bhShopee.revenueVnd,
      platformFeeVnd: bhShopee.platformFeeVnd,
      coverage: '30/30 ngày',
    },
  ];

  const activeBranch =
    state.selectedBranchId !== 'all'
      ? branches.find((b) => b.id === state.selectedBranchId)
      : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hiệu quả kênh bán"
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => navigate('/analytics/profit')}
            >
              Phân tích lợi nhuận
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate('/copilot/saved')}
            >
              Thông tin đã lưu
            </Button>
          </>
        }
      />

      <Card padding="lg" className="space-y-2.5">
        <div className="text-h2 text-brand">Hiệu quả theo kênh</div>
        <div className="text-h3 text-ink num">
          {workspace.id === 'ws-binh-an'
            ? 'Tại quầy (KiotViet)'
            : 'Cửa hàng và Shopee'}{' '}
          · {activeBranch ? `${activeBranch.name} · ` : ''}01–30/11
        </div>
        <p className="text-ui text-ink-muted">
          Đối chiếu doanh thu và phí trên cùng phạm vi kỳ.
        </p>
        <div className="pt-1">
          <Button
            variant="ghost"
            className="bg-brand-faint text-ink hover:bg-brand-tint"
            onClick={() => navigate('/analytics/sales')}
          >
            Xem phân tích doanh số
          </Button>
        </div>
      </Card>

      <Card
        title={
          activeBranch
            ? `Doanh thu và phí · ${activeBranch.name} · triệu ₫`
            : `Doanh thu và phí · ${workspace.branchCountLabel} · triệu ₫`
        }
        padding="lg"
      >
        <DataTable
          columns={columns}
          rows={mainRows}
          rowKey={(r) => r.id}
          onRowClick={() => navigate('/analytics/sales')}
        />
      </Card>

      {showBienHoaBreakdown && (
        <Card
          title="Chi tiết kênh tại CN Biên Hòa · triệu ₫"
          subtitle="Chi nhánh đang có phí nền tảng Shopee cao nhất chuỗi"
          padding="lg"
        >
          <DataTable
            columns={columns}
            rows={bhRows}
            rowKey={(r) => r.id}
            onRowClick={() => navigate('/analytics/branches/br-hung-bh')}
          />
        </Card>
      )}
    </div>
  );
}
