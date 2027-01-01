import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useDemo } from '../../store/useDemo';
import {
  formatVnd,
  selectActiveUser,
  selectActiveWorkspace,
} from '../../data/selectors';
import { SER_C30_SCENARIOS } from '../../data/seeds/03-inventory-actions.seed';
import { PageHeader } from '../../components/PageHeader';
import { Card } from '../../components/Card';
import { StatCard } from '../../components/StatCard';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { Dialog } from '../../components/Dialog';

interface ScenarioCompareRow {
  id: string;
  metric: string;
  optionA: string;
  optionB: string;
}

const COMPARE_ROWS: ScenarioCompareRow[] = [
  {
    id: 'demand',
    metric: 'Nhu cầu ước tính',
    optionA: '24 hộp',
    optionB: '24 hộp',
  },
  {
    id: 'cost',
    metric: 'Tiền nhập ước tính',
    optionA: '1.480.000 ₫',
    optionB: '2.368.000 ₫',
  },
  {
    id: 'end',
    metric: 'Tồn cuối kỳ · cơ sở',
    optionA: '6 hộp',
    optionB: '12 hộp',
  },
];

export function S28ScenariosPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const activeUser = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const pushToast = useDemo((s) => s.pushToast);

  const [detailModal, setDetailModal] = useState<'assumptions' | 'cogs' | null>(
    null
  );

  if (!activeUser.permissions.canViewFinance) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="SO SÁNH KỊCH BẢN"
        title="Giới hạn quyền truy cập"
        description="Vai trò quản lý cửa hàng không truy cập so sánh phương án vốn nhập hàng."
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
        description="Cửa hàng này chưa có dữ liệu mẫu cho so sánh kịch bản nhập hàng chuỗi. Không hiển thị dữ liệu của chuỗi khác."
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

  const handleSelectScenario = (id: 'A' | 'B') => {
    const scenario = SER_C30_SCENARIOS.find((s) => s.id === id);
    if (!scenario) return;
    pushToast(
      `Đã chọn kịch bản ${id} (${scenario.qty} hộp · ${formatVnd(scenario.totalCostVnd)})`,
      'success'
    );
    navigate(`/inventory/replenish?qty=${scenario.qty}`);
  };

  const columns: DataTableColumn<ScenarioCompareRow>[] = [
    {
      key: 'metric',
      header: 'Chỉ tiêu',
      render: (row) => <span className="font-medium text-ink">{row.metric}</span>,
    },
    {
      key: 'optionA',
      header: 'A · 10 hộp',
      render: (row) => <span className="text-ink num">{row.optionA}</span>,
    },
    {
      key: 'optionB',
      header: 'B · 16 hộp',
      render: (row) => <span className="text-ink num">{row.optionB}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="So sánh kịch bản"
        subtitle="So sánh hai phương án trên cùng một bộ giả định trước khi chọn bản nháp."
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
              pushToast('Đang so sánh 2 kịch bản nhập SER-C30 cho CN Biên Hòa', 'brand')
            }
          >
            CN Biên Hòa
          </Button>
        </div>
        <div className="space-y-1">
          <div className="text-label text-ink-muted">Kỳ so sánh</div>
          <Button
            variant="secondary"
            onClick={() => navigate('/inventory/forecast')}
          >
            01–07/12 · 7 ngày
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Tồn khả dụng cơ sở"
          value="20 hộp"
          meta="KiotViet · 08:00"
        />
        <StatCard
          label="Nhu cầu 7 ngày"
          value="24 hộp"
          meta="Ước tính · khoảng 17–31"
        />
        <StatCard
          label="Giá nhập giả định"
          value="148.000 ₫"
          meta="Mỗi hộp · giao sau 3 ngày"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SER_C30_SCENARIOS.map((sc) => (
          <Card key={sc.id} padding="lg">
            <div className="space-y-3">
              <div>
                <Badge tone="warning">Ước tính</Badge>
              </div>
              <h2 className="text-h2 text-sidebar">{sc.title}</h2>
              <p className="text-h3 text-ink num">
                Nhập {sc.qty} hộp · {formatVnd(sc.totalCostVnd)}
              </p>
              <div className="space-y-1 text-ui num">
                <p className="text-ink">
                  Tồn cuối kỳ (cơ sở): {sc.endStockBase} hộp
                </p>
                <p className="text-ink-muted">
                  Khoảng cuối kỳ: {sc.endRangeText}
                </p>
                <p className="text-ink-muted">
                  Biên gộp giả định: {sc.grossMarginPctText}
                </p>
              </div>
              <div className="pt-2">
                <Button
                  variant="primary"
                  onClick={() => handleSelectScenario(sc.id)}
                >
                  Chọn kịch bản {sc.id}
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <DataTable
        columns={columns}
        rows={COMPARE_ROWS}
        rowKey={(row) => row.id}
      />

      <p className="text-label text-ink-muted font-normal num">
        Giá bán giả định: 229.000 ₫/hộp. Chưa tính phí bán hàng, chiết khấu hay chậm giao; không phải kết quả quan sát.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          onClick={() => setDetailModal('assumptions')}
        >
          Kiểm tra giả định
        </Button>
        <Button variant="secondary" onClick={() => setDetailModal('cogs')}>
          Kiểm tra giá vốn
        </Button>
        <Button
          variant="ghost"
          className="bg-subtle text-brand hover:bg-brand-tint"
          onClick={() => navigate('/inventory/replenish')}
        >
          Về kế hoạch nhập hàng
        </Button>
      </div>

      <Dialog
        open={detailModal !== null}
        onOpenChange={(open) => {
          if (!open) setDetailModal(null);
        }}
        eyebrow={
          detailModal === 'cogs' ? 'GIÁ VỐN & BIÊN GỘP' : 'GIẢ ĐỊNH SO SÁNH'
        }
        title={
          detailModal === 'cogs'
            ? 'Chi tiết giá nhập & giá bán giả định'
            : 'Bộ giả định dùng cho kịch bản A và B'
        }
        description={
          detailModal === 'cogs'
            ? 'SER-C30 · Serum Vitamin C 30ml tại CN Biên Hòa'
            : 'Áp dụng đồng nhất cho cả phương án 10 hộp và 16 hộp.'
        }
        footer={
          <Button variant="primary" onClick={() => setDetailModal(null)}>
            Đóng
          </Button>
        }
      >
        {detailModal === 'cogs' ? (
          <div className="space-y-2 text-ui text-ink num">
            <p>Giá nhập giả định: 148.000 ₫/hộp</p>
            <p>Giá bán giả định: 229.000 ₫/hộp</p>
            <p>Biên gộp giả định: (229.000 − 148.000) / 229.000 = 35,4% (trước phí sàn và chi phí khác)</p>
          </div>
        ) : (
          <ul className="space-y-2 text-ui text-ink list-disc pl-5">
            <li>Tồn khả dụng cơ sở tại CN Biên Hòa: 20 hộp (KiotViet 08:00).</li>
            <li>Nhu cầu ước tính 7 ngày: 24 hộp (khoảng 80%: 17–31 hộp).</li>
            <li>Thời gian giao hàng giả định: 3 ngày; không tính khuyến mãi đột xuất.</li>
          </ul>
        )}
      </Dialog>
    </div>
  );
}
