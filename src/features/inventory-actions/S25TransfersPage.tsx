import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertCircle } from 'lucide-react';
import { useDemo } from '../../store/useDemo';
import {
  formatVnd,
  selectActiveUser,
  selectActiveWorkspace,
} from '../../data/selectors';
import { PageHeader } from '../../components/PageHeader';
import { Card } from '../../components/Card';
import { StatCard } from '../../components/StatCard';
import { Button } from '../../components/Button';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { Dialog } from '../../components/Dialog';

interface TransferImpactRow {
  id: string;
  branch: string;
  currentStock: string;
  afterTransfer: string;
  impact: string;
}

export function S25TransfersPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const activeUser = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const openProposalPreview = useDemo((s) => s.openProposalPreview);
  const openOverlay = useDemo((s) => s.openOverlay);
  const pushToast = useDemo((s) => s.pushToast);

  const [transferQty, setTransferQty] = useState<4 | 6>(6);
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [targetBranch, setTargetBranch] = useState<'q7' | 'bh'>('q7');

  if (!activeUser.permissions.canViewFinance) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="KẾ HOẠCH CHUYỂN KHO"
        title="Giới hạn quyền truy cập"
        description="Vai trò quản lý cửa hàng không truy cập điều chuyển tồn kho giữa các chi nhánh."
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
        eyebrow={`${workspace.name.toUpperCase()} · BẢN MẪU`}
        title="Phần này chưa có dữ liệu mẫu"
        description="Cửa hàng chỉ có 1 chi nhánh nên chưa có dữ liệu điều chuyển kho giữa các chi nhánh. Không hiển thị dữ liệu của chuỗi khác."
        primaryAction={{
          label: 'Về tồn kho',
          onClick: () => navigate('/inventory'),
        }}
        secondaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    );
  }

  const isSameBranch = targetBranch === 'bh';
  const targetLabel = isSameBranch ? 'CN Biên Hòa' : 'CN Quận 7';
  const sourceAfter = 20 - transferQty;
  const targetAfter = 4 + transferQty;

  const rows: TransferImpactRow[] = [
    {
      id: 'bh',
      branch: 'Biên Hòa',
      currentStock: '20 hộp',
      afterTransfer: `${sourceAfter} hộp`,
      impact: `Giữ mức đệm ${sourceAfter} hộp`,
    },
    {
      id: 'q7',
      branch: 'Quận 7',
      currentStock: '4 hộp',
      afterTransfer: `${targetAfter} hộp`,
      impact: transferQty === 6 ? 'Đủ ước tính 3 ngày' : 'Còn thiếu 2 hộp',
    },
  ];

  const columns: DataTableColumn<TransferImpactRow>[] = [
    {
      key: 'branch',
      header: 'Chi nhánh',
      render: (row) => <span className="font-medium text-ink">{row.branch}</span>,
    },
    {
      key: 'currentStock',
      header: 'Tồn hiện tại',
      render: (row) => <span className="text-ink num">{row.currentStock}</span>,
    },
    {
      key: 'afterTransfer',
      header: 'Sau chuyển đề xuất',
      render: (row) => (
        <span className="font-semibold text-ink num">{row.afterTransfer}</span>
      ),
    },
    {
      key: 'impact',
      header: 'Tác động',
      render: (row) => <span className="text-ink num">{row.impact}</span>,
    },
  ];

  const handleOpenPreview = () => {
    if (isSameBranch) {
      pushToast(
        'Cửa hàng nhận đang trùng với cửa hàng nguồn (CN Biên Hòa). Hãy chọn CN Quận 7.',
        'danger'
      );
      return;
    }
    const tiedCapital = transferQty * 148_000;
    openProposalPreview('PLAN-202', {
      title: `Chuyển ${transferQty} hộp SER-C30 · Biên Hòa → Quận 7`,
      totalUnits: transferQty,
      tiedCapitalVnd: tiedCapital,
      summary: `Luân chuyển ${transferQty} hộp Serum Vitamin C 30ml từ CN Biên Hòa (tồn 20 hộp, chậm bán) sang CN Quận 7 (còn 4 hộp).`,
      impactSummary: `Giải phóng ${formatVnd(tiedCapital)} vốn đọng tại Biên Hòa · CN Quận 7 sau chuyển: ${targetAfter} hộp.`,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kế hoạch chuyển kho"
        subtitle="So sánh tồn kho giữa hai chi nhánh được cấp quyền trước khi đề xuất chuyển hàng."
      />

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <div className="text-label text-ink-muted">Cửa hàng nguồn</div>
          <Button
            variant="secondary"
            onClick={() =>
              pushToast('Chi nhánh nguồn cố định trong mẫu là CN Biên Hòa', 'brand')
            }
          >
            CN Biên Hòa
          </Button>
        </div>
        <div className="space-y-1">
          <div className="text-label text-ink-muted">Cửa hàng nhận</div>
          <Button
            variant="secondary"
            onClick={() => setBranchModalOpen(true)}
          >
            {targetLabel}
          </Button>
        </div>
        <div className="space-y-1">
          <div className="text-label text-ink-muted">Mã hàng</div>
          <Button
            variant="secondary"
            onClick={() => navigate('/inventory/sku/SER-C30')}
          >
            SER-C30 · Serum Vitamin C 30ml
          </Button>
        </div>
      </div>

      {isSameBranch && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-danger/50 bg-danger-bg px-4 py-3 text-danger-ink"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-danger" />
            <span className="text-ui font-medium">
              Cửa hàng nguồn và cửa hàng nhận trùng nhau (CN Biên Hòa). Không thể lập đề xuất chuyển kho cho cùng một chi nhánh.
            </span>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setTargetBranch('q7')}
          >
            Đổi về CN Quận 7
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Nguồn · khả dụng"
          value="20 hộp"
          meta="Biên Hòa · KiotViet 08:00"
        />
        <StatCard
          label="Đích · khả dụng"
          value={isSameBranch ? '20 hộp' : '4 hộp'}
          meta={
            isSameBranch
              ? 'Trùng chi nhánh nguồn'
              : 'Quận 7 · KiotViet 08:00'
          }
        />
        <StatCard
          label="Đích · nhu cầu 3 ngày"
          value="10 hộp"
          meta={isSameBranch ? 'Kiểm tra lại cửa hàng nhận' : 'Ước tính · thiếu 6 hộp'}
        />
      </div>

      <Card
        title="Số lượng điều chuyển"
        subtitle="Giới hạn theo mẫu: tối đa 6 hộp để giữ ít nhất 14 hộp tại chi nhánh nguồn."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant={transferQty === 4 ? 'primary' : 'secondary'}
              aria-pressed={transferQty === 4}
              onClick={() => setTransferQty(4)}
            >
              4 hộp
            </Button>
            <Button
              variant={transferQty === 6 ? 'primary' : 'secondary'}
              aria-pressed={transferQty === 6}
              onClick={() => setTransferQty(6)}
            >
              6 hộp · Khuyến nghị
            </Button>
          </div>
          <p className="text-ui font-semibold text-sidebar num">
            Đang chọn: {transferQty} hộp · Vận chuyển ước tính: 1 ngày
          </p>
        </div>
      </Card>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
      />

      <Card tone="subtle" padding="md">
        <div className="space-y-1 text-label">
          <div className="text-sidebar font-semibold">
            Chỉ áp dụng cho hai chi nhánh được cấp quyền
          </div>
          <p className="text-ink-muted font-normal num">
            Chi phí vận chuyển mẫu 120.000 ₫/chuyến. Tồn dự kiến chưa bao gồm giao dịch mới trong thời gian vận chuyển. Chưa thực hiện chuyển hàng.
          </p>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={handleOpenPreview}>
          Xem trước chuyển kho
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            openOverlay({ type: 'evidence', evidenceId: 'ev-hung-serc30' })
          }
        >
          Nguồn tồn khả dụng
        </Button>
        <Button
          variant="ghost"
          className="bg-subtle text-brand hover:bg-brand-tint"
          onClick={() =>
            pushToast(
              'Đã kiểm tra tồn mới lúc 08:15: CN Biên Hòa 20 hộp · CN Quận 7 4 hộp',
              'success'
            )
          }
        >
          Kiểm tra tồn mới
        </Button>
      </div>

      <Dialog
        open={branchModalOpen}
        onOpenChange={setBranchModalOpen}
        title="Chọn cửa hàng nhận"
        description="Nguồn cố định trong mẫu: CN Biên Hòa."
        maxWidth="sm"
      >
        <div className="flex flex-col items-start gap-2.5">
          <Button
            variant={targetBranch === 'q7' ? 'primary' : 'secondary'}
            onClick={() => {
              setTargetBranch('q7');
              setBranchModalOpen(false);
            }}
          >
            CN Quận 7 · Đang chọn
          </Button>
          <Button
            variant={targetBranch === 'bh' ? 'danger' : 'secondary'}
            onClick={() => {
              setTargetBranch('bh');
              setBranchModalOpen(false);
            }}
          >
            CN Biên Hòa · Kiểm tra trùng nguồn
          </Button>
          <Button
            variant="ghost"
            className="bg-subtle text-brand hover:bg-brand-tint"
            onClick={() => {
              setBranchModalOpen(false);
              pushToast(
                'Thiếu bằng chứng kiểm tồn độc lập tại chi nhánh đích (tình huống mẫu)',
                'warning'
              );
            }}
          >
            Mẫu thiếu bằng chứng
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
