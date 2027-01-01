import { useNavigate, useParams } from 'react-router';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import {
  computeFinance,
  formatTr,
  selectActiveUser,
  selectActiveWorkspace,
  selectLockedBranchId,
  selectScopedBranches,
  selectScopedFinance,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

function fmtMillions(vnd: number, signed = true): string {
  const tenths = Math.round((Math.abs(vnd) / 1_000_000) * 10);
  const absStr =
    tenths % 10 === 0
      ? String(Math.floor(tenths / 10))
      : (tenths / 10).toFixed(1).replace('.', ',');
  if (vnd < 0) return `−${absStr}`;
  if (vnd > 0 && signed) return `+${absStr}`;
  return absStr;
}

export function S13BranchDiagnosticsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const branches = selectScopedBranches(state);
  const openOverlay = state.openOverlay;
  const openProposalPreview = state.openProposalPreview;

  const lockedBranchId = selectLockedBranchId(state);

  if (!user.permissions.canViewFinance || (lockedBranchId && id && id !== lockedBranchId)) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="GIỚI HẠN QUYỀN TRUY CẬP"
        title="Giới hạn quyền truy cập"
        description="Chẩn đoán chi nhánh chứa số liệu lãi lỗ và chi phí vốn, chỉ mở trong phạm vi chi nhánh được cấp quyền."
        primaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    );
  }

  const branch =
    branches.find((b) => b.id === id) ??
    branches.find((b) => b.isPrimarySample) ??
    branches[0];

  if (!branch) {
    return (
      <EmptyState
        kind="no-sample"
        title="Không tìm thấy chi nhánh"
        description="Chi nhánh này không thuộc không gian làm việc hiện tại."
        primaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    );
  }

  const fin = computeFinance(
    selectScopedFinance(state, '2026-11', branch.id)
  );
  const isMultiBranch = workspace.supportsMultiBranchScope;

  const revM = fmtMillions(fin.revenueVnd, false);
  const cogsM = fmtMillions(fin.cogsVnd, false);
  const opM = fmtMillions(fin.operatingVnd, false);
  const feeM = fmtMillions(fin.platformFeeVnd, false);
  const adsM = fmtMillions(fin.adsVnd, false);
  const netFormulaM = fmtMillions(fin.netProfitVnd, true);

  const lines = [
    { label: 'Doanh thu', val: fmtMillions(fin.revenueVnd, true) },
    { label: 'Giá vốn', val: fmtMillions(-fin.cogsVnd, true) },
    { label: 'Chi phí vận hành', val: fmtMillions(-fin.operatingVnd, true) },
    { label: 'Phí nền tảng', val: fmtMillions(-fin.platformFeeVnd, true) },
    { label: 'Chi phí quảng cáo', val: fmtMillions(-fin.adsVnd, true) },
    {
      label: 'Lợi nhuận',
      val: fmtMillions(fin.netProfitVnd, true),
      clickable: true,
    },
  ];

  const isLoss = fin.netProfitVnd < 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={
          isMultiBranch
            ? `Tổng quan chuỗi / ${branch.name}`
            : `Phân tích kinh doanh / ${branch.name}`
        }
        title={isMultiBranch ? 'Chẩn đoán chi nhánh' : 'Chẩn đoán cửa hàng'}
        backAction={{
          label: isMultiBranch ? 'Quay lại tổng quan' : 'Quay lại Hôm nay',
          to: isMultiBranch ? '/chain' : '/home',
        }}
        actions={
          <Button
            variant="secondary"
            onClick={() => {
              if (isMultiBranch) {
                navigate('/inventory/transfers');
              } else {
                openOverlay({
                  type: 'info-modal',
                  preset:
                    workspace.id === 'ws-tuan'
                      ? 'no-sample-tuan'
                      : 'no-sample-generic',
                });
              }
            }}
          >
            Kế hoạch chuyển kho
          </Button>
        }
      />

      <Card tone={isLoss ? 'danger' : 'default'} padding="lg" className="space-y-1.5">
        <h2
          className={`text-h1 num ${
            isLoss ? 'text-danger-ink' : 'text-ink'
          }`}
        >
          {branch.name}:{' '}
          {isLoss
            ? `lỗ ${formatTr(Math.abs(fin.netProfitVnd))}`
            : `lãi ${formatTr(fin.netProfitVnd)}`}
        </h2>
        <p className="text-ui text-ink-muted">
          Đủ dữ liệu cho kỳ này · Không dùng phân rã để kết luận nguyên nhân.
        </p>
      </Card>

      <Card title="Đối soát lãi lỗ · triệu ₫" padding="lg">
        <div className="divide-y divide-border/70">
          {lines.map((line) => (
            <div
              key={line.label}
              onClick={
                line.clickable ? () => navigate('/analytics/profit') : undefined
              }
              className={`py-3 flex items-center justify-between gap-4 ${
                line.clickable
                  ? 'cursor-pointer hover:bg-brand-faint px-2 -mx-2 rounded-[6px] font-semibold'
                  : ''
              }`}
            >
              <span className="text-ui text-ink">{line.label}</span>
              <span className="text-ui text-ink num">{line.val}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Phạm vi và nguồn dữ liệu" padding="lg" className="space-y-3">
        <p className="text-ui text-ink num">
          {workspace.id === 'ws-binh-an'
            ? 'KiotViet POS'
            : 'KiotViet và Shopee'}{' '}
          · kỳ 01–30/11 · ví dụ đối soát {revM} − {cogsM} − {opM} − {feeM} −{' '}
          {adsM} = {netFormulaM}
        </p>
        <div>
          <Button
            variant="ghost"
            onClick={() => navigate('/analytics/profit')}
            className="bg-brand-faint text-ink hover:bg-brand-tint"
          >
            Xem bằng chứng
          </Button>
        </div>
      </Card>

      <div>
        <Button
          variant="accent"
          onClick={() => {
            if (workspace.id === 'ws-tuan') {
              openProposalPreview('PLAN-204');
            } else if (workspace.id === 'ws-hung') {
              openProposalPreview('PLAN-202');
            } else {
              navigate('/actions');
            }
          }}
        >
          Xem kịch bản
        </Button>
      </div>
    </div>
  );
}
