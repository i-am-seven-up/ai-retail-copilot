import { useNavigate } from 'react-router';
import {
  AlertCircle,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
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

export function S05BriefingPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const branches = selectScopedBranches(state);
  const pushToast = state.pushToast;
  const openOverlay = state.openOverlay;
  const sendCopilotPrompt = state.sendCopilotPrompt;

  if (!user.permissions.canViewFinance) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="GIỚI HẠN QUYỀN TRUY CẬP"
        title="Giới hạn quyền truy cập"
        description="Bản tin tài chính tổng hợp chỉ hiển thị cho vai trò có quyền xem lãi lỗ cửa hàng."
        primaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    );
  }

  const finYesterday = computeFinance(selectScopedFinance(state, '2026-12-02'));
  const finNov = computeFinance(selectScopedFinance(state, '2026-11'));
  const activeFin = finYesterday.revenueVnd > 0 ? finYesterday : finNov;
  const primaryBranch = branches[0]?.id ?? 'br-tuan-q7';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bản tin Giao ban 08:00 Sáng"
        subtitle={`Thứ Năm, 03/12  •  ${workspace.name}  •  Dữ liệu đã xác thực từ KiotViet & Shopee`}
        actions={
          <Button
            variant="primary"
            onClick={() =>
              pushToast(
                'Đã gửi bản tin giao ban 08:00 vào Zalo OA (mô phỏng)',
                'success'
              )
            }
          >
            Gửi bản tin này vào Zalo OA
          </Button>
        }
      />

      <Card className="border-l-4 border-l-brand space-y-3" padding="lg">
        <div className="text-label text-brand">
          Chào {user.name}, đây là 3 điều cần biết sáng nay
        </div>
        <p className="text-body-lg text-ink num">
          Hôm qua bán {activeFin.orders.toLocaleString('vi-VN')} đơn (
          {activeFin.returns} đơn hoàn), lãi ròng{' '}
          {formatTr(activeFin.netProfitVnd)} (+12% so với tuần trước). Cần nhập
          gấp Quần jean nam size 32 và kiểm tra cửa hàng Quận 7.
        </p>
        <div className="flex flex-wrap items-center gap-5 pt-1 text-label">
          <button
            type="button"
            onClick={() => {
              if (workspace.id === 'ws-tuan') {
                openOverlay({
                  type: 'evidence',
                  evidenceId: 'ev-tuan-revenue',
                });
              } else {
                navigate('/analytics/sales');
              }
            }}
            className="inline-flex items-center gap-1.5 text-brand hover:underline cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>2 nguồn dữ liệu đã xác thực</span>
          </button>
          <span className="inline-flex items-center gap-1.5 text-danger">
            <AlertCircle className="h-4 w-4" />
            <span>1 cảnh báo nguy cấp</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-warn-ink">
            <AlertTriangle className="h-4 w-4" />
            <span>1 việc cần chú ý</span>
          </span>
        </div>
      </Card>

      <div className="rounded-[12px] border border-accent/40 bg-warn-bg p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-label text-warn-ink">
            <Sparkles className="h-4 w-4" />
            <span>AI đang tạo giá trị cho bạn</span>
          </div>
          <p className="text-ui text-warn-ink num">
            AI Copilot đã giúp bạn tiết kiệm 4,5 giờ làm báo cáo và bảo vệ 14,0
            tr ₫ doanh thu tránh đứt hàng tuần này.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() =>
            pushToast(
              'Gói AI Premium (mô phỏng): Đã ghi nhận yêu cầu nâng cấp cho cửa hàng.',
              'brand'
            )
          }
        >
          Nâng cấp gói AI Premium
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-[12px] border border-danger/40 bg-danger-bg p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-label text-danger">
              <AlertCircle className="h-4 w-4" />
              <span>Nguy cấp: Sắp hết hàng trong 3 ngày</span>
            </div>
            <h2 className="text-h3 text-danger-ink">
              Quần jean nam size 32 · Cửa hàng Quận 7
            </h2>
            <p className="text-ui text-danger-ink/90 num">
              Chỉ còn 12 cái, tốc độ bán 4 cái/ngày.
              <br />
              Đặt hàng hôm nay để tránh mất doanh thu.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => {
                sendCopilotPrompt('Mã nào sắp hết hàng?');
                navigate('/copilot');
              }}
              className="text-ui font-semibold text-brand hover:underline cursor-pointer"
            >
              Mở AI Chat tính số lượng nhập →
            </button>
          </div>
        </div>

        <div className="rounded-[12px] border border-accent/40 bg-warn-bg p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-label text-warn-ink">
              <AlertTriangle className="h-4 w-4" />
              <span>Cần chú ý: Doanh thu cửa hàng Quận 7 giảm 30%</span>
            </div>
            <h2 className="text-h3 text-warn-ink">
              Cửa hàng Quận 7 · Doanh thu bất thường
            </h2>
            <p className="text-ui text-warn-ink/90 num">
              Thấp hơn trung bình Thứ Tư 4 tuần qua (tỷ lệ đơn hoàn tăng 8%).
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => navigate(`/analytics/branches/${primaryBranch}`)}
              className="text-ui font-semibold text-brand hover:underline cursor-pointer"
            >
              Hỏi AI nguyên nhân gốc →
            </button>
          </div>
        </div>
      </div>

      <Card className="flex flex-row flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h2 className="text-h3 text-ink">Tiếp theo: Theo dõi việc đã giao</h2>
          <p className="text-ui text-ink-muted">
            Xem việc đang chờ duyệt và kết quả đã ghi nhận.
          </p>
        </div>
        <Button variant="secondary" onClick={() => navigate('/actions')}>
          Mở Việc đã giao →
        </Button>
      </Card>

      <p className="text-label text-ink-muted font-normal num">
        Bản tin được tạo lúc 08:00 • Đồng bộ gần nhất 08:15 • Chỉ đọc dữ liệu gốc
      </p>
    </div>
  );
}
