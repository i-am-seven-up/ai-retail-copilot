import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertCircle,
  Lock,
  MinusCircle,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { Tabs } from '../../components/Tabs';
import {
  selectActiveUser,
  selectActiveWorkspace,
  selectScopedSources,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';
import type { DataSource } from '../../data/types';

export type DataOpsTabKey = 'sources' | 'health' | 'quality' | 'mapper';

const DATA_OPS_TAB_ROUTES: Record<DataOpsTabKey, string> = {
  sources: '/data/sources',
  health: '/settings/health',
  quality: '/data/quality',
  mapper: '/sync/sku-mapper',
};

export function DataOpsTabs({ active }: { active: DataOpsTabKey }) {
  const navigate = useNavigate();

  return (
    <Tabs
      value={active}
      onValueChange={(val) => {
        const key = val as DataOpsTabKey;
        navigate(DATA_OPS_TAB_ROUTES[key]);
      }}
      items={[
        { value: 'sources', label: 'Nguồn dữ liệu' },
        { value: 'health', label: 'Sức khỏe kết nối' },
        { value: 'quality', label: 'Chất lượng & lịch sử' },
        { value: 'mapper', label: 'Khớp mã hàng' },
      ]}
    />
  );
}

export function S34DataSourcesPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const sources = selectScopedSources(state);
  const openOverlay = useDemo((s) => s.openOverlay);
  const disconnectDataSource = useDemo((s) => s.disconnectDataSource);
  const connectDataSource = useDemo((s) => s.connectDataSource);

  const [permSource, setPermSource] = useState<DataSource | null>(null);
  const [disconnectSource, setDisconnectSource] = useState<DataSource | null>(
    null
  );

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

  const renderSourceStatusBadge = (src: DataSource) => {
    if (src.status === 'connected') {
      return (
        <Badge tone="brand" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
          Đã kết nối
        </Badge>
      );
    }
    if (src.status === 'degraded') {
      return (
        <Badge tone="danger" icon={<AlertCircle className="h-3.5 w-3.5" />}>
          Mất kết nối từ 23:40
        </Badge>
      );
    }
    if (src.status === 'unused') {
      return (
        <Badge tone="neutral" icon={<MinusCircle className="h-3.5 w-3.5" />}>
          Không sử dụng
        </Badge>
      );
    }
    return (
      <Badge tone="neutral" icon={<MinusCircle className="h-3.5 w-3.5" />}>
        {src.statusDetail === 'Đã ngắt kết nối' ? 'Đã ngắt kết nối' : 'Chưa kết nối'}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <DataOpsTabs active="sources" />

      <PageHeader
        title="Nguồn dữ liệu"
        subtitle="Chỉ đọc dữ liệu · không thay đổi giá hay tồn kho trên POS và sàn"
        actions={
          <Button
            variant="primary"
            onClick={() =>
              openOverlay({ type: 'info-modal', preset: 'no-sample-generic' })
            }
          >
            Thêm nguồn
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {sources.map((src) => (
          <Card
            key={src.id}
            title={src.name}
            headerRight={renderSourceStatusBadge(src)}
            className="justify-between gap-4"
          >
            <div className="space-y-1.5">
              <p className="text-ui text-ink-muted">{src.description}</p>
              <p className="text-[12px] leading-4 text-ink-muted num">
                {src.status === 'connected'
                  ? `Kết nối bởi ${user.name} · Đồng bộ ${src.lastSyncAt ?? '08:15'}`
                  : src.status === 'degraded'
                  ? 'Khắc phục ở Sức khỏe kết nối →'
                  : src.recordCountLabel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {src.status === 'connected' && (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPermSource(src)}
                  >
                    Xem quyền
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setDisconnectSource(src)}
                  >
                    Ngắt kết nối
                  </Button>
                </>
              )}
              {src.status === 'degraded' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/settings/health')}
                >
                  Khắc phục
                </Button>
              )}
              {src.status === 'disconnected' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (src.key === 'kiotviet' || src.key === 'shopee') {
                      connectDataSource(src.id);
                    } else {
                      openOverlay({
                        type: 'info-modal',
                        preset: 'no-sample-generic',
                      });
                    }
                  }}
                >
                  Kết nối
                </Button>
              )}
              {src.status === 'unused' && (
                <span className="text-[12px] text-ink-muted">
                  Không sử dụng tại {workspace.name}
                </span>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Access permissions info card */}
      <Card>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => navigate('/help')}
            className="text-h3 text-ink hover:text-brand cursor-pointer text-left"
          >
            Quyền truy cập là gì?
          </button>
          <div className="flex flex-wrap items-center gap-6 text-ui text-ink">
            <span className="inline-flex items-center gap-2">
              <Lock className="h-4 w-4 text-brand" />
              <span>Chỉ đọc</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand" />
              <span>Không lưu mật khẩu sàn</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-brand" />
              <span>Thu hồi bất cứ lúc nào</span>
            </span>
          </div>
        </div>
      </Card>

      {/* Permission summary modal */}
      <Dialog
        open={Boolean(permSource)}
        onOpenChange={(open) => {
          if (!open) setPermSource(null);
        }}
        eyebrow="CHỈ ĐỌC (READ-ONLY)"
        title={`Quyền truy cập · ${permSource?.name ?? ''}`}
        description="AI Retail Copilot chỉ đọc dữ liệu đơn hàng, tồn kho và phí sàn để tổng hợp báo cáo. Hệ thống không ghi ngược giá bán hoặc tồn kho lên POS/sàn."
        maxWidth="sm"
        footer={
          <Button variant="secondary" onClick={() => setPermSource(null)}>
            Đóng
          </Button>
        }
      />

      {/* Disconnect confirmation modal (131-11067) */}
      <Dialog
        open={Boolean(disconnectSource)}
        onOpenChange={(open) => {
          if (!open) setDisconnectSource(null);
        }}
        title={`Ngắt kết nối ${disconnectSource?.name ?? ''}?`}
        maxWidth="sm"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDisconnectSource(null)}
            >
              Hủy
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (disconnectSource) {
                  disconnectDataSource(disconnectSource.id);
                }
                setDisconnectSource(null);
              }}
            >
              Ngắt kết nối
            </Button>
          </>
        }
      >
        <ul className="space-y-2 text-ui text-ink">
          <li className="flex items-start gap-2">
            <MinusCircle className="h-4 w-4 text-ink-muted shrink-0 mt-0.5" />
            <span>Dừng nhận dữ liệu mới từ lúc xác nhận</span>
          </li>
          <li className="flex items-start gap-2">
            <MinusCircle className="h-4 w-4 text-ink-muted shrink-0 mt-0.5" />
            <span>
              Dữ liệu cũ đến 08:15 hôm nay vẫn được giữ theo chính sách lưu trữ
            </span>
          </li>
          <li className="flex items-start gap-2">
            <MinusCircle className="h-4 w-4 text-ink-muted shrink-0 mt-0.5" />
            <span>
              Ảnh hưởng: báo cáo lãi, tồn kho {workspace.name} sẽ ngừng cập nhật
            </span>
          </li>
        </ul>
      </Dialog>
    </div>
  );
}
