import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertCircle,
  CheckCircle2,
  MinusCircle,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import {
  selectActiveUser,
  selectActiveWorkspace,
  selectIsShopeeDegraded,
  selectScopedSources,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';
import { DataOpsTabs } from './S34DataSourcesPage';

export function S08HealthPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const sources = selectScopedSources(state);
  const shopeeDegraded = selectIsShopeeDegraded(state);
  const reconnectShopee = useDemo((s) => s.reconnectShopee);
  const connectDataSource = useDemo((s) => s.connectDataSource);
  const openOverlay = useDemo((s) => s.openOverlay);

  const [techModalOpen, setTechModalOpen] = useState(false);

  if (!user.permissions.canViewFinance) {
    return (
      <div className="py-12">
        <EmptyState
          kind="no-permission"
          eyebrow="GIỚI HẠN QUYỀN TRUY CẬP"
          title="Giới hạn quyền truy cập"
          description="Tài khoản Quản lý cửa hàng chỉ xem được doanh thu ca, tồn kho và việc được giao. Mục này dành cho chủ cửa hàng hoặc điều phối dữ liệu."
          primaryAction={{
            label: 'Về Hôm nay',
            onClick: () => navigate('/home'),
          }}
        />
      </div>
    );
  }

  const kiotviet = sources.find((s) => s.key === 'kiotviet');
  const shopee = sources.find((s) => s.key === 'shopee');
  const tiktok = sources.find((s) => s.key === 'tiktok');

  const kiotvietDisconnected = kiotviet?.status === 'disconnected';
  const shopeeDisconnected = shopee?.status === 'disconnected';
  const shopeeRecovered = Boolean(
    shopee?.recoveredOrdersCount && shopee.recoveredOrdersCount > 0
  );
  const issueCount =
    (shopeeDegraded || shopeeDisconnected ? 1 : 0) +
    (kiotvietDisconnected ? 1 : 0);

  const handleReconnect = () => {
    reconnectShopee();
  };

  const handleOpenNotifications = () => {
    if (workspace.supportsActivityFeed) {
      navigate('/activity');
    } else {
      openOverlay({ type: 'info-modal', preset: 'no-sample-generic' });
    }
  };

  const syncHistoryRows = [
    kiotvietDisconnected
      ? {
          time: '08:15',
          source: 'KiotViet',
          status: 'Đã ngắt kết nối',
          tone: 'danger' as const,
        }
      : {
          time: '08:15',
          source: 'KiotViet',
          status: 'Thành công',
          tone: 'brand' as const,
        },
    shopee?.status === 'unused'
      ? null
      : shopeeDegraded
        ? {
            time: '08:15',
            source: 'Shopee',
            status: 'Thất bại',
            tone: 'danger' as const,
          }
        : shopeeDisconnected
          ? {
              time: '08:15',
              source: 'Shopee',
              status: 'Đã ngắt kết nối',
              tone: 'danger' as const,
            }
          : {
              time: '08:15',
              source: 'Shopee',
              status: 'Thành công',
              tone: 'brand' as const,
            },
    shopee?.status === 'unused' || (!shopeeDegraded && !shopeeRecovered)
      ? null
      : {
          time: '23:40',
          source: 'Shopee',
          status: shopeeDegraded ? 'Mất kết nối' : 'Đã khôi phục',
          tone: shopeeDegraded ? ('danger' as const) : ('success' as const),
        },
    shopee?.status === 'unused'
      ? null
      : {
          time: '23:30',
          source: 'Shopee',
          status: 'Thành công',
          tone: 'brand' as const,
        },
    {
      time: '23:15',
      source: 'KiotViet',
      status: 'Thành công',
      tone: 'brand' as const,
    },
  ].filter((r): r is NonNullable<typeof r> => Boolean(r));

  return (
    <div className="space-y-6">
      <DataOpsTabs active="health" />

      <PageHeader
        title="Sức khỏe kết nối"
        subtitle={
          issueCount > 0
            ? `${issueCount} nguồn cần xử lý · cập nhật 08:20`
            : 'Tất cả nguồn kết nối đang ổn định · cập nhật 08:15'
        }
        actions={
          <Button variant="secondary" onClick={handleOpenNotifications}>
            Xem thông báo
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.8fr_1fr] gap-6 items-start">
        {/* Left column */}
        <div className="space-y-4">
          {shopeeDegraded ? (
            <Card tone="danger" className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-danger shrink-0" />
                  <h2 className="text-h2 text-danger-ink">
                    Shopee mất kết nối từ 23:40
                  </h2>
                </div>
                <p className="text-ui text-danger-ink">
                  Phiên kết nối Shopee đã hết hạn sau 30 ngày.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-muted">
                <span>Ảnh hưởng:</span>
                <Badge tone="danger">Lãi ròng</Badge>
                <Badge tone="danger">Đơn hoàn</Badge>
                <Badge tone="danger">Tồn kho online</Badge>
                <span className="num">· 86 đơn chưa vào báo cáo</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  '1 Cấp quyền trên Shopee',
                  '2 Đồng bộ dữ liệu',
                  '3 Kiểm tra dữ liệu',
                  '4 Hoàn tất',
                ].map((stepLabel) => (
                  <div
                    key={stepLabel}
                    className="rounded-[8px] px-3 py-2 text-[12px] leading-4 flex items-center gap-1.5 bg-subtle text-ink-muted"
                  >
                    <MinusCircle className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{stepLabel}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" onClick={handleReconnect}>
                  Kết nối lại Shopee
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setTechModalOpen(true)}
                >
                  Xem chi tiết kỹ thuật
                </Button>
              </div>
            </Card>
          ) : (
            <Card
              tone={
                shopee?.status === 'unused' || shopeeDisconnected
                  ? 'default'
                  : 'brand'
              }
              className="flex-row items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h2 className="text-h3 text-ink">
                  {shopee?.name ?? 'Shopee Seller'}
                </h2>
                <p className="text-[12px] leading-4 text-ink-muted num">
                  {shopee?.status === 'unused'
                    ? `Không sử dụng tại ${workspace.name}`
                    : shopeeDisconnected
                      ? 'Đã ngắt kết nối · dữ liệu cũ giữ đến 08:15'
                      : shopeeRecovered
                        ? `Đã kết nối lại · Đồng bộ cuối ${shopee?.lastSyncAt ?? '08:15'} · đã bổ sung ${shopee?.recoveredOrdersCount} đơn`
                        : `Đang kết nối · Đồng bộ cuối ${shopee?.lastSyncAt ?? '08:15'} · ${shopee?.recordCountLabel ?? ''}`}
                </p>
              </div>
              {shopee?.status === 'unused' ? (
                <Badge tone="neutral">Không sử dụng</Badge>
              ) : shopeeDisconnected && shopee ? (
                <div className="flex items-center gap-2.5 shrink-0">
                  <Badge tone="neutral">Đã ngắt kết nối</Badge>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => connectDataSource(shopee.id)}
                  >
                    Kết nối lại
                  </Button>
                </div>
              ) : (
                <Badge
                  tone="success"
                  icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                >
                  Ổn định
                </Badge>
              )}
            </Card>
          )}

          {/* KiotViet POS */}
          <Card
            tone={kiotvietDisconnected ? 'warning' : 'default'}
            className="flex-row items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <h2 className="text-h3 text-ink">
                {kiotviet?.name ?? 'KiotViet POS'}
              </h2>
              <p className="text-[12px] leading-4 text-ink-muted num">
                {kiotvietDisconnected
                  ? 'Đã ngắt kết nối · dữ liệu cũ giữ đến 08:15'
                  : `Đồng bộ cuối ${kiotviet?.lastSyncAt ?? '08:15'} · độ phủ ${
                      workspace.supportsMultiBranchScope
                        ? '15/15 chi nhánh'
                        : '1/1 cửa hàng'
                    }`}
              </p>
            </div>
            {kiotvietDisconnected && kiotviet ? (
              <div className="flex items-center gap-2.5 shrink-0">
                <Badge tone="warning">Đã ngắt kết nối</Badge>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => connectDataSource(kiotviet.id)}
                >
                  Kết nối lại
                </Button>
              </div>
            ) : (
              <Badge tone="brand" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                Ổn định
              </Badge>
            )}
          </Card>

          {/* TikTok Shop */}
          <Card
            onClick={() => navigate('/data/sources')}
            className="flex-row items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <h2 className="text-h3 text-ink">
                {tiktok?.name ?? 'TikTok Shop'}
              </h2>
              <p className="text-[12px] leading-4 text-ink-muted">
                Quản lý nguồn ở trang Nguồn dữ liệu →
              </p>
            </div>
            <Badge tone="neutral">
              {tiktok?.status === 'unused' ? 'Không sử dụng' : 'Chưa kết nối'}
            </Badge>
          </Card>
        </div>

        {/* Right column: Sync history */}
        <Card title="Lịch sử đồng bộ" className="space-y-3">
          <div className="space-y-2.5">
            {syncHistoryRows.map((row, idx) => (
              <div
                key={`${row.time}-${row.source}-${idx}`}
                className="flex items-center justify-between gap-3 text-ui"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-ink-muted num w-11 shrink-0">
                    {row.time}
                  </span>
                  <span className="text-ink font-medium truncate">
                    {row.source}
                  </span>
                </div>
                <Badge tone={row.tone}>{row.status}</Badge>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-border/60">
            <button
              type="button"
              onClick={() => navigate('/data/quality')}
              className="text-ui font-medium text-brand hover:underline cursor-pointer"
            >
              Xem tất cả →
            </button>
          </div>
        </Card>
      </div>

      {/* Technical details dialog */}
      <Dialog
        open={techModalOpen}
        onOpenChange={setTechModalOpen}
        eyebrow="CHI TIẾT KỸ THUẬT · MÔ PHỎNG"
        title="Phiên OAuth Shopee hết hạn lúc 23:40"
        description="Mã lỗi: HTTP 401 (refresh_token_expired sau 30 ngày). Dữ liệu KiotViet POS và các đơn Shopee trước 23:40 vẫn nguyên vẹn."
        maxWidth="sm"
        footer={
          <Button variant="secondary" onClick={() => setTechModalOpen(false)}>
            Đóng
          </Button>
        }
      />
    </div>
  );
}
