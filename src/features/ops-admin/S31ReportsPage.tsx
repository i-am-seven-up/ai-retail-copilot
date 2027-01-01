import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Lock,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { Dialog } from '../../components/Dialog';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import {
  selectActiveUser,
  selectActiveWorkspace,
  selectScopedReports,
} from '../../data/selectors';
import type { ReportSnapshot } from '../../data/types';
import { useDemo } from '../../store/useDemo';

export function S31ReportsPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const reports = selectScopedReports(state);
  const startReportV3Generation = useDemo((s) => s.startReportV3Generation);
  const resumeReportV3Generation = useDemo((s) => s.resumeReportV3Generation);
  const openOverlay = useDemo((s) => s.openOverlay);
  const pushToast = useDemo((s) => s.pushToast);

  const [typeFilter, setTypeFilter] = useState<'all' | 'pl' | 'stock' | 'shift'>('all');
  const [periodFilter, setPeriodFilter] = useState<'all' | 'nov'>('nov');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'CN Biên Hòa' | 'CN Quận 7'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('rep-hung-v2');
  const [v2PdfExpiredNotice, setV2PdfExpiredNotice] = useState(false);
  const [previewModalReport, setPreviewModalReport] = useState<ReportSnapshot | null>(null);
  const [noPermModalOpen, setNoPermModalOpen] = useState(false);
  const [panelHidden, setPanelHidden] = useState(false);

  const v3Status = reports.find((r) => r.version === 'v3')?.status;
  const v3Progress = reports.find((r) => r.version === 'v3')?.progressPct ?? 0;

  useEffect(() => {
    if (v3Status === 'generating' && v3Progress > 0) {
      resumeReportV3Generation(workspace.id);
    }
  }, [v3Status, v3Progress, workspace.id, resumeReportV3Generation]);

  if (!user.permissions.canViewFinance) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="PHÂN QUYỀN BÁO CÁO"
        title="Giới hạn quyền truy cập"
        description="Quản lý cửa hàng không có quyền xem thư viện báo cáo tài chính và lãi lỗ toàn chuỗi."
        primaryAction={{ label: 'Về Hôm nay', onClick: () => navigate('/home') }}
      />
    );
  }

  if (!workspace.supportsReportsLibrary) {
    return (
      <EmptyState
        kind="no-sample"
        eyebrow={`${workspace.name.toUpperCase()} · BẢN MẪU`}
        title="Phần này chưa có dữ liệu mẫu"
        description="Thư viện báo cáo của cửa hàng này chưa có dữ liệu mẫu. Không hiển thị dữ liệu của chuỗi khác."
        primaryAction={{ label: 'Về Hôm nay', onClick: () => navigate('/home') }}
      />
    );
  }

  const revokedFault = state.activeQaFaults.includes('revoked_permission');
  const v3Report = reports.find((r) => r.version === 'v3');

  const visibleReports = reports.filter((r) => {
    if (r.version === 'v3' && r.progressPct === 0 && r.status !== 'ready') {
      return false;
    }
    if (typeFilter === 'pl' && !r.title.includes('Lãi lỗ')) return false;
    if (typeFilter === 'stock' && !r.title.includes('Tồn kho')) return false;
    if (typeFilter === 'shift' && !r.title.includes('Báo cáo ca')) return false;
    if (periodFilter === 'nov' && r.periodLabel === 'Q4/2026') return false;
    if (scopeFilter !== 'all' && !r.scopeLabel.includes(scopeFilter)) return false;
    if (
      searchQuery.trim() &&
      !r.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const selectedReport =
    reports.find((r) => r.id === selectedId) ??
    reports.find((r) => r.id === 'rep-hung-v2') ??
    visibleReports[0];

  const handleOpenReport = (row: ReportSnapshot) => {
    if (row.restricted || (revokedFault && row.scopeLabel.includes('Quận 7'))) {
      setNoPermModalOpen(true);
      return;
    }
    if (row.version === 'v2') {
      openOverlay({ type: 'info-modal', preset: 'archived-v2-preview' });
      return;
    }
    setPreviewModalReport(row);
  };

  const handleDownloadReport = (row: ReportSnapshot) => {
    if (row.restricted || (revokedFault && row.scopeLabel.includes('Quận 7'))) {
      setNoPermModalOpen(true);
      return;
    }
    if (row.pdfExpired || row.version === 'v2') {
      setSelectedId(row.id);
      setPanelHidden(false);
      setV2PdfExpiredNotice(true);
      return;
    }
    pushToast(`Đã mô phỏng tải PDF cho ${row.title}`, 'brand');
  };

  const handleStartGenerateV3 = () => {
    startReportV3Generation();
  };

  const columns: DataTableColumn<ReportSnapshot>[] = [
    {
      key: 'title',
      header: 'Tên báo cáo',
      render: (row) => (
        <div className="space-y-0.5">
          <div className="font-medium text-ink">{row.title}</div>
          {row.version === 'v1' && row.title.includes('Lãi lỗ') && (
            <div className="text-label text-ink-muted font-normal">
              Đã có bản mới hơn (v2)
            </div>
          )}
          {(row.restricted || revokedFault) &&
            row.scopeLabel.includes('Quận 7') && (
              <div className="text-label text-danger font-normal">
                Bạn không còn quyền xem CN Quận 7 từ 02/12
              </div>
            )}
        </div>
      ),
    },
    {
      key: 'period',
      header: 'Kỳ',
      render: (row) => <span className="num">{row.periodLabel}</span>,
    },
    {
      key: 'scope',
      header: 'Phạm vi',
      render: (row) => row.scopeLabel,
    },
    {
      key: 'version',
      header: 'Phiên bản',
      render: (row) => <span className="num">{row.version}</span>,
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      render: (row) => (
        <span className="num text-ink-muted">
          {row.createdAt.replace('2026 · ', '')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => {
        if (row.restricted) {
          return revokedFault || noPermModalOpen ? (
            <Badge tone="neutral" icon={<Lock className="h-3 w-3" />}>
              Không có quyền
            </Badge>
          ) : (
            <Badge tone="brand" icon={<ShieldCheck className="h-3 w-3" />}>
              Đã gửi Zalo
            </Badge>
          );
        }
        if (row.version === 'v3' && row.status === 'generating') {
          return (
            <Badge tone="warning">
              <span className="num">Đang tạo · {row.progressPct}%</span>
            </Badge>
          );
        }
        if (row.version === 'v1' && row.title.includes('Lãi lỗ')) {
          return (
            <Badge tone="warning" icon={<AlertTriangle className="h-3 w-3" />}>
              Một phần
            </Badge>
          );
        }
        return (
          <Badge tone="brand" icon={<ShieldCheck className="h-3 w-3" />}>
            Đã xác thực
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      render: (row) => (
        <div
          className="flex items-center gap-3"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => handleOpenReport(row)}
            disabled={row.version === 'v3' && row.status !== 'ready'}
            className="text-ui font-medium text-brand hover:underline cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Mở
          </button>
          <button
            type="button"
            onClick={() => handleDownloadReport(row)}
            disabled={row.version === 'v3' && row.status !== 'ready'}
            className="text-ui font-medium text-brand hover:underline cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Tải
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Thư viện báo cáo"
        subtitle="Báo cáo đã tạo · mở lại hoặc tạo bản mới với dữ liệu hiện tại"
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Loại báo cáo"
          value={typeFilter}
          onChange={(e) =>
            setTypeFilter(e.target.value as 'all' | 'pl' | 'stock' | 'shift')
          }
          className="h-10 rounded-[8px] border border-border bg-surface px-3 text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
        >
          <option value="all">Loại: Tất cả</option>
          <option value="pl">Loại: Lãi lỗ chuỗi</option>
          <option value="stock">Loại: Tồn kho</option>
          <option value="shift">Loại: Báo cáo ca</option>
        </select>

        <select
          aria-label="Kỳ báo cáo"
          value={periodFilter}
          onChange={(e) => setPeriodFilter(e.target.value as 'all' | 'nov')}
          className="h-10 rounded-[8px] border border-border bg-surface px-3 text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
        >
          <option value="nov">Kỳ: 01/11/2026 – 30/11/2026</option>
          <option value="all">Kỳ: Tất cả</option>
        </select>

        <select
          aria-label="Phạm vi báo cáo"
          value={scopeFilter}
          onChange={(e) =>
            setScopeFilter(
              e.target.value as 'all' | 'CN Biên Hòa' | 'CN Quận 7'
            )
          }
          className="h-10 rounded-[8px] border border-border bg-surface px-3 text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
        >
          <option value="all">Phạm vi: Toàn chuỗi</option>
          <option value="CN Biên Hòa">Phạm vi: CN Biên Hòa</option>
          <option value="CN Quận 7">Phạm vi: CN Quận 7</option>
        </select>

        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên báo cáo…"
            aria-label="Tìm theo tên báo cáo"
            className="h-10 w-full rounded-[8px] border border-border bg-surface pl-9 pr-3 text-ui text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5 items-start">
        <div className="space-y-4 min-w-0">
          <DataTable
            columns={columns}
            rows={visibleReports}
            rowKey={(r) => r.id}
            onRowClick={(row) => {
              if (row.restricted) {
                setNoPermModalOpen(true);
                return;
              }
              setSelectedId(row.id);
              setPanelHidden(false);
            }}
            emptyNode={
              <EmptyState
                kind="empty"
                title="Không tìm thấy báo cáo phù hợp"
                description="Thử xóa bộ lọc hoặc từ khóa tìm kiếm để xem toàn bộ báo cáo đã lưu."
                primaryAction={{
                  label: 'Xóa bộ lọc',
                  onClick: () => {
                    setTypeFilter('all');
                    setPeriodFilter('all');
                    setScopeFilter('all');
                    setSearchQuery('');
                  },
                }}
              />
            }
          />

          {/* Live v3 generation progress banner (keeps v2 readable on the right) */}
          {v3Report && (v3Report.progressPct > 0 || v3Report.status === 'ready') && (
            <Card
              tone={v3Report.status === 'ready' ? 'brand' : 'default'}
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {v3Report.status === 'ready' ? (
                    <CheckCircle2 className="h-4 w-4 text-brand" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-warn-ink" />
                  )}
                  <span className="text-h3 text-ink">
                    {v3Report.status === 'ready'
                      ? 'Đã tạo xong Lãi lỗ chuỗi T11/2026 · v3'
                      : 'Đang tạo báo cáo Lãi lỗ chuỗi T11/2026 · v3'}
                  </span>
                </div>
                <span className="text-label text-brand num">
                  {v3Report.progressPct}%
                </span>
              </div>

              <div className="h-2.5 w-full rounded-full bg-subtle overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-300"
                  style={{ width: `${v3Report.progressPct}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-ui text-ink-muted num">
                  {v3Report.status === 'ready'
                    ? `Hoàn tất lúc ${v3Report.createdAt} · ${v3Report.revenueLabel} · Lãi ròng ${v3Report.netProfitLabel}`
                    : 'Đang tổng hợp dữ liệu hiện tại của 15 chi nhánh (giữ nguyên bản v2 để đối chiếu)…'}
                </span>
                {v3Report.status === 'ready' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setPreviewModalReport(v3Report)}
                  >
                    Mở bản v3
                  </Button>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Right Detail Card (defaults to v2 snapshot) */}
        {!panelHidden && selectedReport && (
          <Card className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h3 className="text-h3 text-ink">
                  {selectedReport.version === 'v2'
                    ? 'Lãi lỗ chuỗi T11/2026 · v2'
                    : selectedReport.title}
                </h3>
                <p className="text-label text-ink-muted font-normal num">
                  Ảnh chụp dữ liệu lúc {selectedReport.createdAt.replace(' · ', ' ')}
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng bảng xem nhanh"
                onClick={() => setPanelHidden(true)}
                className="rounded-[6px] p-1 text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-ui text-ink num">
              {selectedReport.scopeLabel.includes('Toàn chuỗi')
                ? `15 chi nhánh · doanh thu ${selectedReport.revenueLabel} · lãi ròng ${selectedReport.netProfitLabel} · ${selectedReport.pageCount} trang`
                : `${selectedReport.scopeLabel} · doanh thu ${selectedReport.revenueLabel} · lãi ròng ${selectedReport.netProfitLabel} · ${selectedReport.pageCount} trang`}
            </p>

            <div className="flex items-center gap-1.5 text-label text-brand">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>
                Bạn đang xem với quyền {user.roleLabel} ·{' '}
                {selectedReport.scopeLabel}
              </span>
            </div>

            {v2PdfExpiredNotice && selectedReport.version === 'v2' && (
              <div className="rounded-[10px] border border-danger/30 bg-danger-bg p-3 space-y-2.5">
                <div className="text-ui font-medium text-danger">
                  Liên kết tải PDF này không còn hiệu lực.
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    openOverlay({ type: 'info-modal', preset: 'export-v2-done' })
                  }
                >
                  Tạo lại bản xuất
                </Button>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <Button
                variant="primary"
                className="w-full"
                iconLeft={<Download className="h-4 w-4" />}
                onClick={() => handleDownloadReport(selectedReport)}
              >
                Tải PDF
              </Button>
              <Button
                variant="secondary"
                className="w-full"
                loading={v3Report?.status === 'generating' && v3Report.progressPct > 0}
                onClick={handleStartGenerateV3}
              >
                Tạo lại với dữ liệu hiện tại
              </Button>
            </div>

            <p className="text-label text-ink-muted font-normal">
              Tạo lại sẽ ra phiên bản v3, không ghi đè bản cũ.
            </p>
          </Card>
        )}
      </div>

      {/* Snapshot preview dialog for v1 / v3 / Biên Hòa */}
      <Dialog
        open={Boolean(previewModalReport)}
        onOpenChange={(open) => {
          if (!open) setPreviewModalReport(null);
        }}
        eyebrow={
          previewModalReport
            ? `ẢNH CHỤP BÁO CÁO · ${previewModalReport.version.toUpperCase()} · ${previewModalReport.createdAt}`
            : undefined
        }
        title={previewModalReport?.title ?? ''}
        description={
          previewModalReport
            ? `Người tạo: ${previewModalReport.createdBy} · Kỳ: ${previewModalReport.periodLabel} · Phạm vi: ${previewModalReport.scopeLabel}. Doanh thu ${previewModalReport.revenueLabel} · Lãi ròng ${previewModalReport.netProfitLabel} · ${previewModalReport.pageCount} trang.`
            : undefined
        }
        footer={
          <Button
            variant="secondary"
            onClick={() => setPreviewModalReport(null)}
          >
            Về thư viện báo cáo
          </Button>
        }
      />

      {/* Restricted report no-permission modal (131:13929) */}
      <Dialog
        open={noPermModalOpen}
        onOpenChange={setNoPermModalOpen}
        eyebrow="PHÂN QUYỀN TRUY CẬP"
        title="Không có quyền xem báo cáo này"
        maxWidth="sm"
        footer={
          <Button variant="primary" onClick={() => setNoPermModalOpen(false)}>
            Về thư viện báo cáo
          </Button>
        }
      >
        <EmptyState
          kind="no-permission"
          title="Bạn không còn quyền xem CN Quận 7 từ 02/12"
          description="Quyền truy cập báo cáo chi tiết của CN Quận 7 đã thay đổi. Không hiển thị số liệu chi nhánh ngoài phạm vi được cấp."
        />
      </Dialog>
    </div>
  );
}
