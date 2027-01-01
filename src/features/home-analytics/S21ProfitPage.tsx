import { useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import {
  computeFinance,
  formatTr,
  selectActiveUser,
  selectActiveWorkspace,
  selectScopedBranches,
  selectScopedFinance,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

interface ProfitRow {
  id: string;
  branchId?: string;
  scope: string;
  revenueVnd: number;
  cogsVnd: number;
  operatingVnd: number;
  platformFeeVnd: number;
  adsVnd: number;
  netProfitVnd: number;
}

function fmtSignedM(vnd: number): string {
  const tenths = Math.round((Math.abs(vnd) / 1_000_000) * 10);
  const absStr =
    tenths % 10 === 0
      ? Math.floor(tenths / 10).toLocaleString('vi-VN')
      : (tenths / 10).toLocaleString('vi-VN', {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        });
  if (vnd < 0) return `−${absStr}`;
  if (vnd > 0) return `+${absStr}`;
  return '0';
}

export function S21ProfitPage() {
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
        description="Phân tích lợi nhuận và giá vốn chỉ mở cho vai trò có quyền xem tài chính."
        primaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    );
  }

  const scopedRecords = selectScopedFinance(state, '2026-11');
  const activeFin = computeFinance(scopedRecords);

  const activeBranch =
    state.selectedBranchId !== 'all'
      ? branches.find((b) => b.id === state.selectedBranchId)
      : branches.length === 1
      ? branches[0]
      : null;

  const scopeShortLabel = activeBranch
    ? activeBranch.name.replace(/^Cửa hàng /, '')
    : workspace.branchCountLabel;

  const targetDiagnosticBranch =
    activeBranch?.id ??
    (workspace.id === 'ws-hung' ? 'br-hung-bh' : branches[0]?.id ?? 'br-tuan-q7');

  const rows: ProfitRow[] = [];
  if (workspace.id === 'ws-hung' && state.selectedBranchId === 'all') {
    rows.push({
      id: 'all',
      scope: 'Toàn chuỗi (15 CN)',
      ...activeFin,
    });
    for (const bId of ['br-hung-bh', 'br-hung-q1', 'br-hung-td', 'br-hung-q7']) {
      const b = branches.find((item) => item.id === bId);
      const bFin = computeFinance(selectScopedFinance(state, '2026-11', bId));
      if (b) {
        rows.push({
          id: bId,
          branchId: bId,
          scope: b.name,
          ...bFin,
        });
      }
    }
  } else {
    rows.push({
      id: activeBranch?.id ?? 'scope',
      branchId: activeBranch?.id,
      scope: scopeShortLabel,
      ...activeFin,
    });
  }

  const showScopeCol = rows.length > 1;

  const columns: DataTableColumn<ProfitRow>[] = [
    ...(showScopeCol
      ? [
          {
            key: 'scope',
            header: 'Phạm vi',
            render: (r: ProfitRow) => (
              <span className="font-medium text-ink">{r.scope}</span>
            ),
          },
        ]
      : []),
    {
      key: 'revenueVnd',
      header: 'Doanh thu',
      render: (r) => <span className="num">{fmtSignedM(r.revenueVnd)}</span>,
    },
    {
      key: 'cogsVnd',
      header: 'Giá vốn',
      render: (r) => <span className="num">{fmtSignedM(-r.cogsVnd)}</span>,
    },
    {
      key: 'operatingVnd',
      header: 'Vận hành',
      render: (r) => <span className="num">{fmtSignedM(-r.operatingVnd)}</span>,
    },
    {
      key: 'platformFeeVnd',
      header: 'Phí nền tảng',
      render: (r) => (
        <span className="num">{fmtSignedM(-r.platformFeeVnd)}</span>
      ),
    },
    {
      key: 'adsVnd',
      header: 'Quảng cáo',
      render: (r) => <span className="num">{fmtSignedM(-r.adsVnd)}</span>,
    },
    {
      key: 'netProfitVnd',
      header: 'Lợi nhuận',
      render: (r) => (
        <span
          className={`font-semibold num ${
            r.netProfitVnd < 0 ? 'text-danger' : 'text-ink'
          }`}
        >
          {fmtSignedM(r.netProfitVnd)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Phân tích lợi nhuận"
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => navigate('/analytics/channels')}
            >
              Hiệu quả kênh bán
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
        <div className="text-h2 text-brand">Đối soát doanh thu và chi phí</div>
        <div className="text-h3 text-ink num">
          {scopeShortLabel} · Doanh thu {formatTr(activeFin.revenueVnd)} · Lợi
          nhuận {formatTr(activeFin.netProfitVnd)}
        </div>
        <p className="text-ui text-ink-muted">
          Tách giá vốn, vận hành, phí nền tảng và quảng cáo.
        </p>
        <div className="pt-1">
          <Button
            variant="ghost"
            className="bg-brand-faint text-ink hover:bg-brand-tint"
            onClick={() =>
              navigate(`/analytics/branches/${targetDiagnosticBranch}`)
            }
          >
            {workspace.supportsMultiBranchScope
              ? 'Xem chẩn đoán chi nhánh'
              : 'Xem chẩn đoán cửa hàng'}
          </Button>
        </div>
      </Card>

      <Card title="Phân rã lợi nhuận · triệu ₫" padding="lg">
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
