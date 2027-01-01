import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import { EmptyState } from '../../components/EmptyState';
import { FormField } from '../../components/FormField';
import { PageHeader } from '../../components/PageHeader';
import { ZaloIcon } from '../../components/ZaloIcon';
import {
  formatVnd,
  selectActiveUser,
  selectScopedShifts,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

export function S06CurrentShiftPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const shifts = selectScopedShifts(state);
  const saveShiftDraft = useDemo((s) => s.saveShiftDraft);
  const compileAndSendShift = useDemo((s) => s.compileAndSendShift);
  const openOverlay = useDemo((s) => s.openOverlay);

  const ca1 =
    shifts.find((s) => s.dateLabel === '03/12' && s.shiftName === 'Ca 1') ??
    shifts[0];

  const [draftOpen, setDraftOpen] = useState(false);
  const [draftNotes, setDraftNotes] = useState(ca1?.notes ?? '');

  if (!user.permissions.canManageShifts || !ca1) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="PHÂN QUYỀN CA LÀM VIỆC"
        title="Chức năng dành cho quản lý ca tại cửa hàng"
        description="Vai trò hiện tại không quản lý ca bán hàng trực tiếp tại cửa hàng Mẹ & Bé Bình An."
        primaryAction={{ label: 'Về Hôm nay', onClick: () => navigate('/home') }}
      />
    );
  }

  const isSent = ca1.status === 'sent';
  const greetingName = user.id === 'mai' ? 'Mai' : user.name;

  const handleSaveDraftClick = () => {
    saveShiftDraft(draftNotes);
    setDraftOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trợ lý Bàn giao Ca — Cửa hàng Mẹ & Bé Bình An"
        subtitle={`Chào ${greetingName}  •  ${ca1.shiftName}: ${ca1.timeRange}  •  Thứ Năm, ${ca1.dateLabel}`}
        actions={
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDraftNotes(ca1.notes);
                  saveShiftDraft(ca1.notes);
                  setDraftOpen(true);
                }}
              >
                Bản nháp ca
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/shifts/history')}
              >
                Lịch sử ca
              </Button>
            </div>
            <Button variant="primary" onClick={compileAndSendShift}>
              Tổng hợp Ca 1 hôm nay (1 chạm)
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5 items-start">
        {/* Left Card: Ca 1 Report */}
        <Card
          title="Báo cáo Ca 1 đã sẵn sàng"
          headerRight={
            isSent ? (
              <Badge tone="success" pill icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                Đã gửi Nhóm Zalo
              </Badge>
            ) : undefined
          }
          className="space-y-4"
        >
          <div className="rounded-[8px] bg-brand-tint px-3 py-2 flex items-center gap-2 text-label text-brand">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="num">
              Tự động tổng hợp từ KiotViet POS • {ca1.syncedAt}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4 py-2">
            <div>
              <div className="text-h2 text-ink num">{ca1.orders}</div>
              <div className="text-label text-ink-muted font-normal mt-0.5">
                Đơn hoàn tất
              </div>
            </div>
            <div>
              <div className="text-h2 text-danger num">{ca1.returns}</div>
              <div className="text-label text-ink-muted font-normal mt-0.5">
                Đơn hoàn
              </div>
            </div>
            <div>
              <div className="text-h2 text-ink num">
                {formatVnd(ca1.revenueVnd)}
              </div>
              <div className="text-label text-ink-muted font-normal mt-0.5">
                Doanh thu ca
              </div>
            </div>
          </div>

          <div className="rounded-[10px] bg-brand-faint border border-border/70 p-4 space-y-3">
            <div className="flex items-center gap-2 text-label text-brand">
              <ZaloIcon size={16} />
              <span>Xem trước tin nhắn Zalo</span>
            </div>

            <div className="text-ui font-semibold text-ink num">
              Báo cáo ca 1 • Mẹ &amp; Bé Bình An
              <br />
              {ca1.dateLabel} | {ca1.timeRange} | Quản lý: {ca1.managerName}
            </div>

            <ul className="space-y-1 text-ui text-ink-muted num list-none pl-0">
              <li>
                • Hoàn tất: {ca1.orders} đơn | Đơn hoàn: {ca1.returns}
              </li>
              <li>• Doanh thu ca: {formatVnd(ca1.revenueVnd)}</li>
              <li>• Tiền mặt &amp; chuyển khoản: khớp 100%</li>
              <li>• Cần nhập sữa bột số 2: còn 12 lon</li>
              <li>• Ưu tiên trưng bày Bỉm Size M, lô 12/2026</li>
            </ul>

            <div className="pt-1 flex items-center gap-1.5 text-label text-brand num">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>AI Verified • KiotViet POS • {ca1.syncedAt}</span>
            </div>
          </div>

          <Button
            variant="primary"
            className="w-full"
            iconLeft={<ZaloIcon size={18} />}
            onClick={compileAndSendShift}
          >
            {isSent
              ? 'Đã gửi Báo cáo Ca lên Nhóm Zalo Quản lý (gửi lại)'
              : 'Gửi Báo cáo Ca đã xác thực lên Nhóm Zalo Quản lý'}
          </Button>
        </Card>

        {/* Right Card: Priorities */}
        <Card title="Việc cần làm tại cửa hàng" className="space-y-3.5">
          <p className="text-label text-ink-muted font-normal">
            3 mục ưu tiên • 2 việc Hoa bàn giao chưa kiểm:{' '}
            <button
              type="button"
              onClick={() => navigate('/shifts/history')}
              className="text-brand font-semibold hover:underline cursor-pointer"
            >
              xem Lịch sử ca
            </button>
          </p>

          <button
            type="button"
            onClick={() => navigate('/actions/ACT-104')}
            className="w-full text-left rounded-[10px] bg-danger-bg border border-danger/20 p-3.5 flex items-start gap-3 hover:border-danger/50 transition-colors cursor-pointer"
          >
            <AlertCircle className="h-4 w-4 text-danger mt-0.5 shrink-0" />
            <div>
              <div className="text-ui font-semibold text-danger">
                Sữa bột số 2 — Còn 12 lon
              </div>
              <div className="text-ui text-danger/90 mt-0.5">
                Báo nhập hàng hôm nay
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/inventory/sku/BIM-M')}
            className="w-full text-left rounded-[10px] bg-warn-bg border border-warn/30 p-3.5 flex items-start gap-3 hover:border-warn transition-colors cursor-pointer"
          >
            <AlertTriangle className="h-4 w-4 text-warn-ink mt-0.5 shrink-0" />
            <div>
              <div className="text-ui font-semibold text-warn-ink">
                Bỉm Size M (Lô 12/2026)
              </div>
              <div className="text-ui text-warn-ink/90 mt-0.5">
                Cận date 30 ngày • Ưu tiên trưng bày
              </div>
            </div>
          </button>

          <div className="rounded-[10px] bg-brand-faint border border-brand/20 p-3.5 flex items-start gap-3">
            <CheckCircle2 className="h-4 w-4 text-brand mt-0.5 shrink-0" />
            <div>
              <div className="text-ui font-semibold text-brand">
                Đối soát tiền mặt &amp; chuyển khoản
              </div>
              <div className="text-ui text-brand/90 mt-0.5">POS khớp 100%</div>
            </div>
          </div>

          <p className="text-label text-ink-muted font-normal pt-1 leading-5">
            Mọi số liệu đều lấy trực tiếp từ POS.
            <br />
            {greetingName} không cần nhập lại hoặc đếm báo cáo.
          </p>
        </Card>
      </div>

      {/* Bottom Banner */}
      <Card className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-h3 text-ink">
            Từ một ca bán hàng đến toàn cửa hàng
          </h3>
          <p className="text-ui text-ink-muted mt-1">
            Chủ cửa hàng có thể xem lãi lỗ và ROI ngay trong cùng nền tảng.
          </p>
        </div>
        <Button
          variant="secondary"
          iconRight={<ArrowRight className="h-4 w-4" />}
          onClick={() =>
            openOverlay({ type: 'info-modal', preset: 'no-sample-generic' })
          }
        >
          Xem tổng quan cửa hàng
        </Button>
      </Card>

      {/* Draft Notes Modal */}
      <Dialog
        open={draftOpen}
        onOpenChange={setDraftOpen}
        eyebrow="MẸ & BÉ BÌNH AN · CA 1 · 03/12"
        title="Ghi chú bản nháp ca"
        description="Bản nháp đã được lưu cục bộ. Bạn có thể cập nhật ghi chú trước khi gửi lên nhóm Zalo."
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDraftOpen(false)}>
              Đóng
            </Button>
            <Button variant="primary" onClick={handleSaveDraftClick}>
              Lưu ghi chú nháp
            </Button>
          </>
        }
      >
        <FormField label="Ghi chú cuối ca" htmlFor="shift-draft-notes">
          <textarea
            id="shift-draft-notes"
            rows={3}
            value={draftNotes}
            onChange={(e) => setDraftNotes(e.target.value)}
            className="w-full rounded-[8px] border border-border bg-surface px-3 py-2 text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
        </FormField>
      </Dialog>
    </div>
  );
}
