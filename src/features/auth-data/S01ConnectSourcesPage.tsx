import { useNavigate } from 'react-router';
import {
  ArrowUpRight,
  Check,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import {
  selectActiveUser,
  selectScopedSkuPairs,
  selectScopedSources,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

export function S01ConnectSourcesPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const sources = selectScopedSources(state);
  const pairs = selectScopedSkuPairs(state);
  const openOverlay = useDemo((s) => s.openOverlay);
  const connectOnboardingSource = useDemo((s) => s.connectOnboardingSource);
  const pushToast = useDemo((s) => s.pushToast);

  const kiotviet = sources.find((s) => s.key === 'kiotviet');
  const shopee = sources.find((s) => s.key === 'shopee');
  const tiktok = sources.find((s) => s.key === 'tiktok');
  const sapo = sources.find((s) => s.key === 'sapo');

  const pendingPairsCount = pairs.filter((p) => p.status !== 'merged').length;
  const firstPair = pairs[0];

  const handleOpenCopilot = () => {
    if (user.id === 'tuan' || user.id === 'lan') {
      navigate('/copilot');
    } else {
      navigate('/home');
    }
  };

  if (!user.permissions.canManageData) {
    return (
      <div className="py-12">
        <EmptyState
          kind="no-permission"
          eyebrow="GIỚI HẠN QUYỀN TRUY CẬP"
          title="Giới hạn quyền truy cập"
          description="Tài khoản hiện tại không có quyền kết nối hoặc quản lý nguồn dữ liệu của cửa hàng."
          primaryAction={{
            label: 'Về Hôm nay',
            onClick: () => navigate('/home'),
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kết nối nguồn dữ liệu trong dưới 3 phút"
        subtitle="Chỉ đọc (Read-Only) • Không cần API Key • Tự động đồng bộ 90 ngày gần nhất"
      />

      {/* 3-step onboarding bar */}
      <div className="rounded-[10px] bg-brand-faint border border-brand/15 px-4 py-3 flex flex-wrap items-center gap-3 text-[12px] leading-4">
        <span className="font-semibold text-brand">01  Kết nối nguồn</span>
        <span className="text-brand">→</span>
        <button
          type="button"
          onClick={() => navigate('/sync/sku-mapper')}
          className="font-medium text-ink-muted hover:text-brand cursor-pointer"
        >
          02  Chuẩn hóa SKU
        </button>
        <span className="text-brand">→</span>
        <button
          type="button"
          onClick={() => navigate('/home')}
          className="font-medium text-ink-muted hover:text-brand cursor-pointer"
        >
          03  Nhận đề xuất từ AI
        </button>
      </div>

      {/* 2x2 Connector Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* KiotViet POS */}
        <Card className="justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-h3 text-ink">
                {kiotviet?.name ?? 'KiotViet POS'}
              </h2>
              <Check className="h-4 w-4 text-brand shrink-0" />
            </div>
            <p className="text-ui text-ink-muted">
              {kiotviet?.description ?? 'Dữ liệu bán hàng, giá vốn & tồn kho'}
            </p>
            <div>
              <Badge tone="brand" pill icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                Đã kết nối • 90 ngày ({kiotviet?.lastSyncAt ?? '08:15'})
              </Badge>
            </div>
          </div>
          <p className="text-[12px] leading-4 text-ink-muted num">
            {kiotviet?.recordCountLabel ?? '128.450 bản ghi đã đồng bộ'}
          </p>
        </Card>

        {/* Shopee Seller */}
        <Card className="justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-h3 text-ink">
                {shopee?.name ?? 'Shopee Seller'}
              </h2>
              {shopee?.status === 'degraded' ? (
                <ArrowUpRight className="h-4 w-4 text-danger shrink-0" />
              ) : (
                <Check className="h-4 w-4 text-brand shrink-0" />
              )}
            </div>
            <p className="text-ui text-ink-muted">
              {shopee?.description ?? 'Đơn hàng, phí sàn & hiệu quả quảng cáo'}
            </p>
            <div>
              {shopee?.status === 'degraded' ? (
                <Badge
                  tone="danger"
                  pill
                  onClick={() => navigate('/settings/health')}
                >
                  Mất kết nối từ 23:40
                </Badge>
              ) : shopee?.status === 'unused' ? (
                <Badge tone="neutral" pill>
                  Không sử dụng
                </Badge>
              ) : (
                <Badge
                  tone="brand"
                  pill
                  icon={<ShieldCheck className="h-3.5 w-3.5" />}
                >
                  Đã kết nối • 90 ngày ({shopee?.lastSyncAt ?? '08:15'})
                </Badge>
              )}
            </div>
          </div>
          <p className="text-[12px] leading-4 text-ink-muted num">
            {shopee?.recordCountLabel ?? '8.624 đơn hàng đã đồng bộ'}
          </p>
        </Card>

        {/* TikTok Shop */}
        <Card className="justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-h3 text-ink">
                {tiktok?.name ?? 'TikTok Shop'}
              </h2>
              <ArrowUpRight className="h-4 w-4 text-brand shrink-0" />
            </div>
            <p className="text-ui text-ink-muted">
              {tiktok?.description ?? 'Hợp nhất đơn hàng & chi phí livestream'}
            </p>
            <div className="pt-1">
              <Button
                variant="secondary"
                onClick={() =>
                  openOverlay({ type: 'info-modal', preset: 'no-sample-generic' })
                }
              >
                Kết nối 1 chạm (OAuth) →
              </Button>
            </div>
          </div>
          <p className="text-[12px] leading-4 text-ink-muted">
            Cấp quyền an toàn qua tài khoản TikTok
          </p>
        </Card>

        {/* Sapo / Haravan */}
        <Card className="justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-h3 text-ink">
                {sapo?.name ?? 'Sapo / Haravan'}
              </h2>
              {sapo?.status === 'connected' ? (
                <Check className="h-4 w-4 text-brand shrink-0" />
              ) : (
                <ArrowUpRight className="h-4 w-4 text-brand shrink-0" />
              )}
            </div>
            <p className="text-ui text-ink-muted">
              {sapo?.description ?? 'Kết nối thêm hệ thống quản lý bán hàng'}
            </p>
            <div className="pt-1">
              {sapo?.status === 'connected' ? (
                <Badge
                  tone="brand"
                  pill
                  icon={<ShieldCheck className="h-3.5 w-3.5" />}
                >
                  Đã kết nối • 90 ngày ({sapo.lastSyncAt ?? '08:15'})
                </Badge>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    if (!user.permissions.canManageData) return;
                    if (connectOnboardingSource('sapo')) {
                      pushToast(
                        'Đã kết nối Sapo / Haravan ở chế độ chỉ đọc (mô phỏng)',
                        'success'
                      );
                    }
                  }}
                >
                  Chưa kết nối
                </Button>
              )}
            </div>
          </div>
          <p className="text-[12px] leading-4 text-ink-muted">
            Sẵn sàng khi doanh nghiệp mở rộng
          </p>
        </Card>
      </div>

      {/* SKU Detection Highlight Banner */}
      <div className="rounded-[12px] border border-warn/45 bg-warn-bg p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-ui font-semibold text-warn-ink">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              Phát hiện {pendingPairsCount > 0 ? pendingPairsCount : 3} mã SKU trùng tên giữa KiotViet &amp; Shopee
            </span>
          </div>
          <p className="text-ui text-ink-muted">
            “{firstPair?.sourceName ?? 'Ao Thun Trang M'}” ↔ “
            {firstPair?.targetName ?? 'Áo phông basic trắng M'}”
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => navigate('/sync/sku-mapper')}
        >
          Gộp tự động (1 chạm)
        </Button>
      </div>

      {/* Bottom CTAs */}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="accent" onClick={handleOpenCopilot}>
          Mở Trợ lý AI Copilot →
        </Button>
        <Button variant="secondary" onClick={() => navigate('/home')}>
          Dùng thử Kho dữ liệu Mẫu (Demo Sandbox)
        </Button>
      </div>

      <p className="flex items-center gap-2 text-[12px] leading-4 text-ink-muted">
        <ShieldCheck className="h-4 w-4 text-ink-muted shrink-0" />
        <span>
          Dữ liệu của bạn luôn thuộc về bạn. Không thay đổi dữ liệu gốc trên hệ thống bán hàng.
        </span>
      </p>
    </div>
  );
}
