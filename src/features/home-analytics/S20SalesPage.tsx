import { useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import {
  computeChannelFinance,
  computeFinance,
  formatTr,
  selectActiveUser,
  selectActiveWorkspace,
  selectScopedBranches,
  selectScopedFinance,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

interface SalesRow {
  id: string;
  branchId?: string;
  scope: string;
  posM: number;
  shopeeM: number;
  totalM: number;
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

export function S20SalesPage() {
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
        description="Phân tích doanh số chỉ hiển thị cho vai trò có quyền xem dữ liệu tài chính."
        primaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    );
  }

  const scopedRecords = selectScopedFinance(state, '2026-11');
  const activeFin = computeFinance(scopedRecords);
  const posFin = computeChannelFinance(scopedRecords, 'pos');
  const shopeeFin = computeChannelFinance(scopedRecords, 'shopee');

  const activeBranch =
    state.selectedBranchId !== 'all'
      ? branches.find((b) => b.id === state.selectedBranchId)
      : branches.length === 1
      ? branches[0]
      : null;

  const scopeShortLabel = activeBranch
    ? activeBranch.name.replace(/^Cửa hàng /, '')
    : workspace.branchCountLabel;

  const rows: SalesRow[] = [];

  if (workspace.id === 'ws-hung' && state.selectedBranchId === 'all') {
    rows.push({
      id: 'all',
      scope: 'Toàn chuỗi (15 CN)',
      posM: posFin.revenueVnd,
      shopeeM: shopeeFin.revenueVnd,
      totalM: activeFin.revenueVnd,
    });
    const highlightIds = [
      'br-hung-bh',
      'br-hung-q1',
      'br-hung-td',
      'br-hung-dn',
      'br-hung-q7',
    ];
    for (const bId of highlightIds) {
      const b = branches.find((item) => item.id === bId);
      const recs = selectScopedFinance(state, '2026-11', bId);
      const tot = computeFinance(recs);
      const p = computeChannelFinance(recs, 'pos');
      const s = computeChannelFinance(recs, 'shopee');
      if (b) {
        rows.push({
          id: bId,
          branchId: bId,
          scope: b.name,
          posM: p.revenueVnd,
          shopeeM: s.revenueVnd,
          totalM: tot.revenueVnd,
        });
      }
    }
  } else {
    rows.push({
      id: activeBranch?.id ?? 'scope',
      branchId: activeBranch?.id,
      scope: scopeShortLabel,
      posM: posFin.revenueVnd,
      shopeeM: shopeeFin.revenueVnd,
      totalM: activeFin.revenueVnd,
    });
  }

  const columns: DataTableColumn<SalesRow>[] = [
    {
      key: 'scope',
      header: 'Phạm vi',
      render: (r) => <span className="font-medium text-ink">{r.scope}</span>,
    },
    {
      key: 'posM',
      header: 'Cửa hàng',
      render: (r) => <span className="num">{fmtM(r.posM)}</span>,
    },
    {
      key: 'shopeeM',
      header: 'Shopee',
      render: (r) => <span className="num">{fmtM(r.shopeeM)}</span>,
    },
    {
      key: 'totalM',
      header: 'Tổng',
      render: (r) => <span className="font-semibold num">{fmtM(r.totalM)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Phân tích doanh số"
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
        <div className="text-h2 text-brand">Doanh số kỳ đang xem</div>
        <div className="text-h3 text-ink num">
          {scopeShortLabel} · 01–30/11 · {formatTr(activeFin.revenueVnd)}
        </div>
        <p className="text-ui text-ink-muted">
          Đối chiếu theo thời gian và kênh trong phạm vi được cấp.
        </p>
        <div className="pt-1">
          <Button
            variant="ghost"
            className="bg-brand-faint text-ink hover:bg-brand-tint"
            onClick={() => navigate('/analytics/channels')}
          >
            Xem theo kênh
          </Button>
        </div>
      </Card>

      <Card title="Doanh số theo kênh · triệu ₫" padding="lg">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          onRowClick={(r) => {
            if (r.branchId) {
              navigate(`/analytics/branches/${r.branchId}`);
            }
          }}
        />
      </Card>
    </div>
  );
}
