import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { clsx } from 'clsx';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { Tabs } from '../../components/Tabs';
import {
  formatVnd,
  selectActiveUser,
  selectScopedShifts,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

export function S32ShiftHistoryPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const shifts = selectScopedShifts(state);
  const acceptHandover = useDemo((s) => s.acceptHandover);

  const historyShifts = shifts.filter(
    (s) => !(s.dateLabel === '03/12' && s.shiftName === 'Ca 1')
  );

  const [dateFilter, setDateFilter] = useState<'all' | '02/12' | '01/12'>('all');
  const [managerFilter, setManagerFilter] = useState<'all' | 'Hoa' | 'Mai'>('all');
  const [selectedId, setSelectedId] = useState<string>(
    historyShifts[0]?.id ?? ''
  );
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!user.permissions.canManageShifts) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="PHÂN QUYỀN CA LÀM VIỆC"
        title="Chức năng dành cho quản lý ca tại cửa hàng"
        description="Vai trò hiện tại không quản lý bàn giao ca trực tiếp tại cửa hàng."
        primaryAction={{ label: 'Về Hôm nay', onClick: () => navigate('/home') }}
      />
    );
  }

  const filteredShifts = historyShifts.filter((s) => {
    if (dateFilter !== 'all' && s.dateLabel !== dateFilter) return false;
    if (managerFilter !== 'all' && s.managerName !== managerFilter) return false;
    return true;
  });

  const selected =
    filteredShifts.find((s) => s.id === selectedId) ?? filteredShifts[0] ?? null;

  const handleConfirmHandover = () => {
    if (!selected) return;
    acceptHandover(selected.id);
    setConfirmOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trợ lý báo cáo ca"
        subtitle="Mẹ & Bé Bình An · Ca 1 · 06:00–14:00"
      />

      <Tabs
        value="history"
        onValueChange={(val) => {
          if (val === 'current') navigate('/shifts/current');
        }}
        items={[
          { value: 'current', label: 'Ca hiện tại' },
          { value: 'history', label: 'Lịch sử ca' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-5 items-start">
        {/* Left column: Filters + Shift list */}
        <Card padding="none" className="overflow-hidden">
          <div className="p-3 border-b border-border flex flex-wrap items-center gap-2">
            <select
              aria-label="Lọc theo ngày"
              value={dateFilter}
              onChange={(e) =>
                setDateFilter(e.target.value as 'all' | '02/12' | '01/12')
              }
              className="h-9 rounded-[8px] border border-border bg-surface px-2.5 text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              <option value="all">Ngày: Tất cả</option>
              <option value="02/12">Ngày: 02/12</option>
              <option value="01/12">Ngày: 01/12</option>
            </select>
            <select
              aria-label="Lọc theo người lập"
              value={managerFilter}
              onChange={(e) =>
                setManagerFilter(e.target.value as 'all' | 'Hoa' | 'Mai')
              }
              className="h-9 rounded-[8px] border border-border bg-surface px-2.5 text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              <option value="all">Người: Tất cả</option>
              <option value="Hoa">Người: Hoa</option>
              <option value="Mai">Người: Mai</option>
            </select>
          </div>

          <div className="divide-y divide-border/70">
            {filteredShifts.length === 0 ? (
              <div className="p-5 text-ui text-ink-muted text-center">
                Không có ca nào khớp bộ lọc.
              </div>
            ) : (
              filteredShifts.map((s) => {
                const active = selected?.id === s.id;
                const openCount = s.handoverItems.length;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedId(s.id)}
                    className={clsx(
                      'w-full text-left p-4 transition-colors cursor-pointer space-y-1.5',
                      active ? 'bg-brand-faint' : 'hover:bg-subtle/60'
                    )}
                  >
                    <div className="text-ui font-semibold text-ink num">
                      {s.dateLabel} · {s.shiftName} · {s.timeRange}
                    </div>
                    <div className="text-label text-ink-muted font-normal">
                      Người lập: {s.managerName}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <Badge
                        tone="brand"
                        icon={<ShieldCheck className="h-3 w-3" />}
                      >
                        <span className="num">Đã gửi {s.syncedAt}</span>
                      </Badge>
                      {openCount > 0 && s.status === 'handover_pending' && (
                        <Badge
                          tone="warning"
                          icon={<AlertTriangle className="h-3 w-3" />}
                        >
                          <span className="num">{openCount} việc chưa xong</span>
                        </Badge>
                      )}
                      {openCount > 0 && s.status === 'handover_accepted' && (
                        <Badge
                          tone="success"
                          icon={<CheckCircle2 className="h-3 w-3" />}
                        >
                          Đã nhận bàn giao
                        </Badge>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* Right column: Selected shift detail */}
        {selected ? (
          <div className="space-y-4">
            <div>
              <h2 className="text-h2 text-ink num">
                {selected.shiftName} · {selected.dateLabel}/2026
              </h2>
              <p className="text-ui text-ink-muted mt-0.5 num">
                Người lập: {selected.managerName} · Đã gửi nhóm Zalo lúc{' '}
                {selected.syncedAt}
              </p>
            </div>

            <Card title="Báo cáo ca" className="space-y-3">
              <div className="flex items-center justify-between py-1 border-b border-border/60">
                <span className="text-ui text-ink-muted">Doanh số ca</span>
                <span className="text-ui font-semibold text-ink num">
                  {formatVnd(selected.revenueVnd)}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-ui text-ink-muted">Đơn hoàn</span>
                <span className="text-ui font-semibold text-ink num">
                  {selected.returns}
                </span>
              </div>
            </Card>

            {selected.handoverItems.length > 0 && (
              <Card title="Việc chưa xong" className="space-y-3">
                <div className="space-y-3">
                  {selected.handoverItems.map((item, idx) => {
                    const [title, sub] = item.text.split(' — ');
                    return (
                      <div key={item.id} className="flex items-start gap-2.5">
                        <AlertTriangle className="h-4 w-4 text-warn-ink mt-0.5 shrink-0" />
                        <div>
                          <div className="text-ui font-medium text-ink">
                            {title ||
                              (idx === 0
                                ? 'Kiểm kệ sữa bột số 2'
                                : 'Đối chiếu 3 lon sữa cận date (HSD 15/12)')}
                          </div>
                          <div className="text-label text-warn-ink font-normal mt-0.5">
                            {sub ||
                              (idx === 0
                                ? 'Hoa đánh dấu: chưa kiểm được (khách đông)'
                                : 'Chưa kiểm · người lập: Hoa')}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="text-label text-ink-muted font-normal pt-1 leading-5">
                  Nhận bàn giao sẽ chuyển {selected.handoverItems.length} việc
                  sang ca của bạn, vẫn ở trạng thái chưa kiểm. Không đánh dấu
                  hoàn thành thay người khác.
                </p>

                {selected.status === 'handover_accepted' && (
                  <div className="rounded-[10px] border border-[#A7F3D0] bg-[#ECFDF5] p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-label text-[#065F46]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Đã nhận bàn giao</span>
                    </div>
                    <p className="text-ui text-[#065F46]">
                      Người bàn giao: {selected.managerName} (
                      {selected.shiftName}). Người nhận:{' '}
                      {selected.handoverAcceptedBy ?? user.name} (Ca 1). Hai việc
                      vẫn chưa hoàn thành cho đến khi có người kiểm và xác nhận.
                      Báo cáo gốc của {selected.managerName} không thay đổi.
                    </p>
                  </div>
                )}
              </Card>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {selected.handoverItems.length > 0 &&
                selected.status !== 'handover_accepted' && (
                  <Button
                    variant="primary"
                    onClick={() => setConfirmOpen(true)}
                  >
                    Nhận bàn giao
                  </Button>
                )}
              <Button
                variant="secondary"
                onClick={() => navigate('/shifts/current')}
              >
                Mở ca hiện tại
              </Button>
            </div>
          </div>
        ) : (
          <EmptyState
            kind="empty"
            title="Chưa chọn ca làm việc"
            description="Chọn một ca ở danh sách bên trái để xem chi tiết báo cáo và bàn giao."
          />
        )}
      </div>

      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        eyebrow="MẸ & BÉ BÌNH AN · BÀN GIAO CA"
        title="Xác nhận nhận bàn giao Ca 2?"
        description="Hai việc chưa kiểm sẽ chuyển sang Ca 1 của bạn ở trạng thái chưa kiểm. Báo cáo gốc của Hoa không thay đổi."
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={handleConfirmHandover}>
              Xác nhận nhận bàn giao
            </Button>
          </>
        }
      />
    </div>
  );
}
