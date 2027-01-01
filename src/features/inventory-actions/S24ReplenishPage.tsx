import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useDemo } from '../../store/useDemo';
import {
  formatVnd,
  selectActiveUser,
  selectActiveWorkspace,
  selectProposalById,
  selectSkuByParam,
} from '../../data/selectors';
import { PageHeader } from '../../components/PageHeader';
import { Card } from '../../components/Card';
import { StatCard } from '../../components/StatCard';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { Dialog } from '../../components/Dialog';

interface ReplenishMetricRow {
  id: string;
  metric: string;
  currentVal: string;
  proposedVal: string;
}

export function S24ReplenishPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const state = useDemo();
  const activeUser = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const serC30 = selectSkuByParam(state, 'SER-C30');
  const plan201 = selectProposalById(state, 'PLAN-201');
  const openProposalPreview = useDemo((s) => s.openProposalPreview);
  const pushToast = useDemo((s) => s.pushToast);

  const queryQtyRaw = searchParams.get('qty');
  const initialQty =
    queryQtyRaw === '16'
      ? 16
      : queryQtyRaw === '0'
        ? 0
        : queryQtyRaw === '10'
          ? 10
          : plan201?.totalUnits === 16
            ? 16
            : 10;

  const [selectedQty, setSelectedQty] = useState<0 | 10 | 16>(initialQty);
  const [leadTimeOpen, setLeadTimeOpen] = useState(false);

  useEffect(() => {
    if (queryQtyRaw === '16') setSelectedQty(16);
    else if (queryQtyRaw === '10') setSelectedQty(10);
    else if (queryQtyRaw === '0') setSelectedQty(0);
  }, [queryQtyRaw]);

  if (!activeUser.permissions.canViewFinance) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="KẾ HOẠCH NHẬP HÀNG"
        title="Giới hạn quyền truy cập"
        description="Vai trò quản lý cửa hàng không truy cập lập đề xuất nhập hàng tài chính."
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
        description="Cửa hàng này chưa có dữ liệu mẫu cho kế hoạch nhập hàng chuỗi. Không hiển thị dữ liệu của chuỗi khác."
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

  const unitCost = serC30?.unitCostVnd ?? null;
  const effectiveUnitCost = unitCost ?? 148_000;
  const estimatedCost = selectedQty * effectiveUnitCost;
  const endStock = 20 + selectedQty - 24;
  const targetBufferLabel =
    selectedQty === 0
      ? 'Thiếu 4 hộp'
      : `${endStock} hộp`;
  const targetBufferMeta =
    selectedQty === 10
      ? 'Cuối kỳ · theo kịch bản cơ sở'
      : selectedQty === 16
        ? 'Cuối kỳ · theo kịch bản đệm cao'
        : 'Không nhập bổ sung';
  const coverageText =
    selectedQty === 10 ? '~1,8 ngày' : selectedQty === 16 ? '~3,5 ngày' : '0 ngày';

  const rows: ReplenishMetricRow[] = [
    {
      id: 'init',
      metric: 'Tồn khả dụng ban đầu',
      currentVal: '20 hộp',
      proposedVal: '20 hộp',
    },
    {
      id: 'incoming',
      metric: 'Hàng dự kiến về trong kỳ',
      currentVal: '0 hộp',
      proposedVal: `${selectedQty} hộp`,
    },
    {
      id: 'end',
      metric: 'Cuối kỳ · theo nhu cầu cơ sở',
      currentVal: 'Thiếu 4 hộp',
      proposedVal: endStock >= 0 ? `Còn ${endStock} hộp` : `Thiếu ${Math.abs(endStock)} hộp`,
    },
    {
      id: 'coverage',
      metric: 'Độ phủ tồn cuối kỳ',
      currentVal: '0 ngày',
      proposedVal: coverageText,
    },
  ];

  const columns: DataTableColumn<ReplenishMetricRow>[] = [
    {
      key: 'metric',
      header: 'Chỉ tiêu',
      render: (row) => <span className="font-medium text-ink">{row.metric}</span>,
    },
    {
      key: 'currentVal',
      header: 'Hiện tại / Không nhập',
      render: (row) => <span className="text-ink num">{row.currentVal}</span>,
    },
    {
      key: 'proposedVal',
      header: 'Theo đề xuất',
      render: (row) => (
        <span className="font-semibold text-ink num">{row.proposedVal}</span>
      ),
    },
  ];

  const handleOpenPreview = () => {
    if (selectedQty === 0) {
      pushToast('Chọn số lượng nhập 10 hộp hoặc 16 hộp để ghi nhận đề xuất', 'warning');
      return;
    }
    openProposalPreview('PLAN-201', {
      title: `Nhập SER-C30 · ${selectedQty} hộp`,
      totalUnits: selectedQty,
      tiedCapitalVnd: estimatedCost,
      summary: `Nhập bổ sung ${selectedQty} hộp Serum Vitamin C 30ml tại CN Biên Hòa (${selectedQty === 10 ? 'kịch bản A — vốn thấp hơn' : 'kịch bản B — đệm tồn cao hơn'}).`,
      impactSummary: `Chi phí ước tính: ${formatVnd(estimatedCost)} · Tồn cuối kỳ cơ sở: ${endStock} hộp.`,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kế hoạch nhập hàng"
        subtitle="Chuẩn bị đề xuất mua hàng từ dự báo và thời gian giao hàng. Không tạo đơn mua."
      />

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <div className="text-label text-ink-muted">Mã hàng</div>
          <Button
            variant="secondary"
            onClick={() => navigate('/inventory/sku/SER-C30')}
          >
            SER-C30 · Serum Vitamin C 30ml
          </Button>
        </div>
        <div className="space-y-1">
          <div className="text-label text-ink-muted">Cửa hàng</div>
          <Button
            variant="secondary"
            onClick={() =>
              pushToast('Đang lập kế hoạch nhập hàng cho CN Biên Hòa', 'brand')
            }
          >
            CN Biên Hòa
          </Button>
        </div>
        <div className="space-y-1">
          <div className="text-label text-ink-muted">Thời gian giao</div>
          <Button variant="secondary" onClick={() => setLeadTimeOpen(true)}>
            3 ngày · giả định
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Tồn khả dụng"
          value="20 hộp"
          meta="KiotViet · 08:00"
        />
        <StatCard
          label="Nhu cầu 7 ngày"
          value="24 hộp"
          meta="Ước tính · khoảng 17–31"
        />
        <StatCard
          label="Mức đệm mục tiêu"
          value={targetBufferLabel}
          meta={targetBufferMeta}
        />
      </div>

      <Card
        title="Số lượng nhập đề xuất"
        subtitle={
          unitCost !== null
            ? `Khuyến nghị: 10 hộp · Giá nhập giả định: ${formatVnd(unitCost)}/hộp`
            : 'Khuyến nghị: 10 hộp · Giá vốn SKU đang bị ẩn (dùng 148.000 ₫/hộp giả định)'
        }
        headerRight={
          unitCost === null ? (
            <Badge tone="warning">Thiếu giá vốn</Badge>
          ) : undefined
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant={selectedQty === 10 ? 'primary' : 'secondary'}
              aria-pressed={selectedQty === 10}
              onClick={() => setSelectedQty(10)}
            >
              10 hộp · Cơ sở
            </Button>
            <Button
              variant={selectedQty === 16 ? 'primary' : 'secondary'}
              aria-pressed={selectedQty === 16}
              onClick={() => setSelectedQty(16)}
            >
              16 hộp · Đệm cao
            </Button>
            <Button
              variant={selectedQty === 0 ? 'primary' : 'secondary'}
              aria-pressed={selectedQty === 0}
              onClick={() => setSelectedQty(0)}
            >
              0 hộp
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1 text-ui font-semibold text-sidebar num">
            <span>Đang chọn: {selectedQty} hộp</span>
            <span>Chi phí ước tính: {formatVnd(estimatedCost)}</span>
          </div>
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
            Kiểm tra tồn mới trước khi ghi nhận đề xuất
          </div>
          <p className="text-ink-muted font-normal num">
            {selectedQty === 16
              ? 'Với nhu cầu cao 31 hộp, nhập 16 vẫn giữ được đệm 5 hộp cuối kỳ.'
              : 'Với nhu cầu cao 31 hộp, nhập 10 vẫn có thể thiếu 1 hộp.'}
          </p>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={handleOpenPreview}>
          Xem trước đề xuất
        </Button>
        <Button
          variant="secondary"
          onClick={() => navigate('/actions/scenarios')}
        >
          So sánh kịch bản
        </Button>
        <Button
          variant="ghost"
          className="bg-subtle text-brand hover:bg-brand-tint"
          onClick={() =>
            pushToast(
              'Đã kiểm tra tồn mới lúc 08:15: CN Biên Hòa còn 20 hộp SER-C30',
              'success'
            )
          }
        >
          Kiểm tra tồn mới
        </Button>
      </div>

      <Dialog
        open={leadTimeOpen}
        onOpenChange={setLeadTimeOpen}
        eyebrow="THỜI GIAN GIAO HÀNG"
        title="Giả định giao hàng sau 3 ngày"
        description="Khoảng thời gian tính từ lúc duyệt đơn nội bộ đến khi hàng về kho CN Biên Hòa."
        footer={
          <Button variant="primary" onClick={() => setLeadTimeOpen(false)}>
            Đóng
          </Button>
        }
      />
    </div>
  );
}
