import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ShieldCheck } from 'lucide-react';
import { useDemo } from '../../store/useDemo';
import { selectActiveUser, selectActiveWorkspace } from '../../data/selectors';
import { SER_C30_FORECAST_POINTS } from '../../data/seeds/03-inventory-actions.seed';
import { PageHeader } from '../../components/PageHeader';
import { Card } from '../../components/Card';
import { StatCard } from '../../components/StatCard';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { Dialog } from '../../components/Dialog';

interface SeriesSummaryRow {
  id: string;
  series: string;
  period: string;
  total: string;
  interval80: string;
}

const SERIES_ROWS: SeriesSummaryRow[] = [
  {
    id: 'obs',
    series: 'Quan sát',
    period: '24–30/11',
    total: '21 hộp',
    interval80: '—',
  },
  {
    id: 'fc',
    series: 'Ước tính',
    period: '01–07/12',
    total: '24 hộp',
    interval80: '17–31 hộp',
  },
];

export function S23ForecastPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const activeUser = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const openOverlay = useDemo((s) => s.openOverlay);
  const pushToast = useDemo((s) => s.pushToast);

  const [assumptionsOpen, setAssumptionsOpen] = useState(false);

  if (!activeUser.permissions.canViewFinance) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="PHÂN HỆ DỰ BÁO"
        title="Giới hạn quyền truy cập"
        description="Vai trò quản lý cửa hàng không truy cập dự báo và kế hoạch nhập hàng toàn chuỗi."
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
        description="Cửa hàng này chưa có dữ liệu mẫu cho dự báo nhu cầu chuỗi. Không hiển thị dữ liệu của chuỗi khác."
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

  const columns: DataTableColumn<SeriesSummaryRow>[] = [
    {
      key: 'series',
      header: 'Chuỗi dữ liệu',
      render: (row) => <span className="font-medium text-ink">{row.series}</span>,
    },
    {
      key: 'period',
      header: 'Kỳ',
      render: (row) => <span className="text-ink num">{row.period}</span>,
    },
    {
      key: 'total',
      header: 'Tổng',
      render: (row) => <span className="font-semibold text-ink num">{row.total}</span>,
    },
    {
      key: 'interval80',
      header: 'Khoảng 80%',
      render: (row) => <span className="text-ink num">{row.interval80}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dự báo nhu cầu"
        subtitle="Đọc nhu cầu dự kiến, độ bất định và phạm vi dữ liệu trước khi chuẩn bị nhập hàng."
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
              pushToast('Đang xem dự báo mẫu tại CN Biên Hòa', 'brand')
            }
          >
            CN Biên Hòa
          </Button>
        </div>
        <div className="space-y-1">
          <div className="text-label text-ink-muted">Kỳ dự báo</div>
          <Button
            variant="secondary"
            onClick={() => setAssumptionsOpen(true)}
          >
            7 ngày · 01–07/12
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Đã bán · 24–30/11"
          value="21 hộp"
          meta="Quan sát · KiotViet"
        />
        <StatCard
          label="Nhu cầu · 01–07/12"
          value="24 hộp"
          meta="Ước tính · không bảo đảm"
        />
        <StatCard
          label="Khoảng dự báo 80%"
          value="17–31 hộp"
          meta="Theo dữ liệu mẫu và giả định"
        />
      </div>

      <Card
        title="Nhu cầu theo ngày"
        headerRight={
          <span className="text-label text-ink-muted">Đơn vị: hộp</span>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-label">
            <Badge
              tone="brand"
              icon={<ShieldCheck className="h-3.5 w-3.5" />}
            >
              Đã bán thực tế
            </Badge>
            <Badge tone="warning">Nhu cầu ước tính</Badge>
            <span className="text-ink-muted font-normal">
              Vạch đứng: khoảng ước tính 80% (±1 hộp/ngày)
            </span>
          </div>

          <div className="flex gap-4 pt-2">
            <div className="flex flex-col justify-between h-[150px] text-label text-ink-muted num pr-1 select-none">
              {[5, 4, 3, 2, 1, 0].map((tick) => (
                <span key={tick} className="leading-none">
                  {tick}
                </span>
              ))}
            </div>

            <div className="flex-1 min-w-0">
              <div className="grid grid-cols-14 gap-2 sm:gap-3 h-[150px] items-end border-b border-border/70 pb-1">
                {SER_C30_FORECAST_POINTS.map((pt) => {
                  const barPct = (pt.value / 5) * 100;
                  const lowPct =
                    pt.low !== undefined ? (pt.low / 5) * 100 : undefined;
                  const highPct =
                    pt.high !== undefined ? (pt.high / 5) * 100 : undefined;

                  return (
                    <div
                      key={`${pt.kind}-${pt.dayLabel}`}
                      title={
                        pt.kind === 'observed'
                          ? `Ngày ${pt.dayLabel}/11: đã bán ${pt.value} hộp`
                          : `Ngày ${pt.dayLabel}/12: ước tính ${pt.value} hộp (${pt.low}–${pt.high} hộp)`
                      }
                      className="relative h-full flex items-end justify-center"
                    >
                      <div
                        className={
                          pt.kind === 'observed'
                            ? 'w-4 sm:w-5 rounded-t-[4px] bg-sidebar transition-all'
                            : 'w-4 sm:w-5 rounded-t-[4px] bg-warn transition-all'
                        }
                        style={{ height: `${barPct}%` }}
                      />
                      {pt.kind === 'forecast' &&
                        lowPct !== undefined &&
                        highPct !== undefined && (
                          <div
                            aria-hidden="true"
                            className="absolute w-0.5 bg-warn-ink rounded-full"
                            style={{
                              bottom: `${lowPct}%`,
                              height: `${highPct - lowPct}%`,
                            }}
                          />
                        )}
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-14 gap-2 sm:gap-3 pt-2 text-center text-label text-ink-muted num">
                {SER_C30_FORECAST_POINTS.map((pt) => (
                  <span key={`lbl-${pt.kind}-${pt.dayLabel}`}>
                    {pt.dayLabel}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4 pt-1.5 text-label text-ink-muted font-normal">
                <div>Quan sát · 24–30/11</div>
                <div>Ước tính · 01–07/12</div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <DataTable
        columns={columns}
        rows={SERIES_ROWS}
        rowKey={(row) => row.id}
      />

      <Card tone="subtle" padding="md">
        <div className="space-y-1 text-label">
          <div className="text-sidebar font-semibold num">
            KiotViet · 28/28 ngày quan sát · Tồn khả dụng: 20 hộp lúc 08:00
          </div>
          <p className="text-ink-muted font-normal">
            Mô hình minh họa cập nhật 30/11, 08:00. Giả định không khuyến mãi; chưa tính thay đổi đột xuất về giá hoặc nguồn cung.
          </p>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          onClick={() => navigate('/inventory/replenish')}
        >
          Lập kế hoạch nhập hàng
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            openOverlay({ type: 'evidence', evidenceId: 'ev-hung-serc30' })
          }
        >
          Nguồn & độ phủ
        </Button>
        <Button variant="ghost" onClick={() => setAssumptionsOpen(true)}>
          Kiểm tra giả định
        </Button>
      </div>

      <Dialog
        open={assumptionsOpen}
        onOpenChange={setAssumptionsOpen}
        eyebrow="GIẢ ĐỊNH DỰ BÁO · SER-C30"
        title="Giả định mô hình 7 ngày (01–07/12)"
        description="Các tham số đầu vào dùng để ước tính nhu cầu tại CN Biên Hòa."
        footer={
          <Button variant="primary" onClick={() => setAssumptionsOpen(false)}>
            Đóng
          </Button>
        }
      >
        <ul className="space-y-2 text-ui text-ink list-disc pl-5">
          <li>Dữ liệu bán hàng KiotViet liên tục 28/28 ngày gần nhất (21 hộp trong 7 ngày 24–30/11).</li>
          <li>Không có chương trình khuyến mãi hay chạy Ads đột biến trong kỳ 01–07/12.</li>
          <li>Khoảng tin cậy 80% theo ngày dao động ±1 hộp/ngày, tổng kỳ 17–31 hộp.</li>
          <li>Tồn khả dụng tham chiếu tại CN Biên Hòa là 20 hộp (lúc 08:00).</li>
        </ul>
      </Dialog>
    </div>
  );
}
