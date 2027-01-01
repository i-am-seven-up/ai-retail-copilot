import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  History,
  Link2,
  ShieldCheck,
} from 'lucide-react';
import { clsx } from 'clsx';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { Tabs } from '../../components/Tabs';
import {
  selectActiveWorkspace,
  selectIsShopeeDegraded,
  selectScopedActivities,
  selectUnreadActivityCount,
} from '../../data/selectors';
import type { ActivityItem } from '../../data/types';
import { useDemo } from '../../store/useDemo';

function ActivityIcon({ item, shopeeDegraded }: { item: ActivityItem; shopeeDegraded: boolean }) {
  if (item.requiresShopeeConnected && shopeeDegraded) {
    return <AlertCircle className="h-4 w-4 text-danger shrink-0 mt-0.5" />;
  }
  switch (item.category) {
    case 'sync':
      return <ShieldCheck className="h-4 w-4 text-brand shrink-0 mt-0.5" />;
    case 'sku':
      return <Link2 className="h-4 w-4 text-warn-ink shrink-0 mt-0.5" />;
    case 'proposal':
      return <Link2 className="h-4 w-4 text-brand shrink-0 mt-0.5" />;
    case 'shift':
      return <History className="h-4 w-4 text-warn-ink shrink-0 mt-0.5" />;
    case 'task':
      return <ClipboardCheck className="h-4 w-4 text-brand shrink-0 mt-0.5" />;
  }
}

export function S33ActivityPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const workspace = selectActiveWorkspace(state);
  const activities = selectScopedActivities(state);
  const unreadCount = selectUnreadActivityCount(state);
  const shopeeDegraded = selectIsShopeeDegraded(state);
  const markAllActivitiesRead = useDemo((s) => s.markAllActivitiesRead);
  const openOverlay = useDemo((s) => s.openOverlay);

  const [tab, setTab] = useState<'all' | 'unread' | 'actionable'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [timeFilter, setTimeFilter] = useState<'7d' | 'today'>('7d');
  const [revealedRevokedIds, setRevealedRevokedIds] = useState<string[]>([]);

  if (!workspace.supportsActivityFeed) {
    return (
      <EmptyState
        kind="no-sample"
        eyebrow={`${workspace.name.toUpperCase()} · BẢN MẪU`}
        title="Phần này chưa có dữ liệu mẫu"
        description="Thông báo và nhật ký hoạt động của cửa hàng này chưa có dữ liệu mẫu. Không hiển thị dữ liệu của chuỗi khác."
        primaryAction={{ label: 'Về Hôm nay', onClick: () => navigate('/home') }}
      />
    );
  }

  const revokedFault = state.activeQaFaults.includes('revoked_permission');

  const filtered = activities.filter((item) => {
    if (tab === 'unread' && !item.unread) return false;
    if (tab === 'actionable' && !item.actionLabel && !item.overlayAction) {
      return false;
    }
    if (categoryFilter !== 'all' && item.category !== categoryFilter) {
      return false;
    }
    if (timeFilter === 'today' && item.id === 'act-hung-6') {
      return false;
    }
    return true;
  });

  const todayItems = filtered.filter((i) => i.id !== 'act-hung-6');
  const yesterdayItems = filtered.filter((i) => i.id === 'act-hung-6');

  const renderStatusBadge = (item: ActivityItem) => {
    if (item.requiresShopeeConnected) {
      if (shopeeDegraded) {
        return (
          <Badge tone="danger" icon={<AlertCircle className="h-3 w-3" />}>
            Đang xảy ra
          </Badge>
        );
      }
      return (
        <Badge tone="brand" icon={<CheckCircle2 className="h-3 w-3" />}>
          Đã giải quyết
        </Badge>
      );
    }
    if (item.id === 'act-hung-6') {
      return (
        <Badge tone="brand" icon={<CheckCircle2 className="h-3 w-3" />}>
          Đã giải quyết
        </Badge>
      );
    }
    if (item.restricted) {
      return (
        <Badge tone="warning" icon={<AlertTriangle className="h-3 w-3" />}>
          Chờ bạn nhận
        </Badge>
      );
    }
    return (
      <Badge tone="warning" icon={<AlertTriangle className="h-3 w-3" />}>
        Đang mở
      </Badge>
    );
  };

  const renderItem = (item: ActivityItem) => {
    const isRevokedShown =
      item.restricted && (revokedFault || revealedRevokedIds.includes(item.id));

    return (
      <div
        key={item.id}
        className={clsx(
          'px-5 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-l-[3px]',
          item.unread ? 'border-l-brand bg-surface' : 'border-l-transparent bg-surface'
        )}
      >
        <div className="flex items-start gap-3 min-w-0">
          <ActivityIcon item={item} shopeeDegraded={shopeeDegraded} />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-ui font-semibold text-ink">
                {item.title}
              </span>
              {item.unread && (
                <Badge tone="brand">Mới</Badge>
              )}
            </div>
            <p className="text-label text-ink-muted font-normal">
              {item.detail}
            </p>
            {isRevokedShown && (
              <div className="mt-2 rounded-[8px] border border-warn/40 bg-warn-bg px-3 py-2 text-ui text-warn-ink">
                Bạn không còn quyền xem việc này (quyền thay đổi 02/12). Nội dung đã được ẩn.
              </div>
            )}
          </div>
        </div>

        <div className="flex sm:flex-col items-end justify-between sm:items-end gap-1.5 shrink-0">
          <span className="text-label text-ink-muted font-normal num">
            {item.time}
          </span>
          {renderStatusBadge(item)}

          {!isRevokedShown && (item.actionLabel || item.overlayAction) && (
            <div className="flex flex-col items-end gap-1 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  if (item.restricted) {
                    setRevealedRevokedIds((prev) =>
                      prev.includes(item.id) ? prev : [...prev, item.id]
                    );
                    return;
                  }
                  if (item.overlayAction) {
                    openOverlay(item.overlayAction);
                    return;
                  }
                  if (item.actionTo) {
                    navigate(item.actionTo);
                  }
                }}
                className="text-ui font-medium text-brand hover:underline cursor-pointer"
              >
                {item.actionLabel}
              </button>

              {item.secondaryLabel && item.secondaryTo && (
                <button
                  type="button"
                  onClick={() => navigate(item.secondaryTo!)}
                  className="text-ui font-medium text-brand hover:underline cursor-pointer"
                >
                  {item.secondaryLabel}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Thông báo và hoạt động"
        subtitle="Những gì đã xảy ra khi bạn vắng mặt"
        actions={
          <Button variant="secondary" onClick={markAllActivitiesRead}>
            Đánh dấu tất cả đã đọc
          </Button>
        }
      />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-auto">
              <Tabs
                value={tab}
                onValueChange={(v) =>
                  setTab(v as 'all' | 'unread' | 'actionable')
                }
                items={[
                  { value: 'all', label: 'Tất cả' },
                  { value: 'unread', label: 'Chưa đọc', count: unreadCount },
                  { value: 'actionable', label: 'Cần xử lý' },
                ]}
              />
            </div>

            <select
              aria-label="Lọc theo loại thông báo"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 rounded-[8px] border border-border bg-surface px-3 text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              <option value="all">Loại: Tất cả</option>
              <option value="sync">Loại: Đồng bộ</option>
              <option value="sku">Loại: Mã hàng</option>
              <option value="proposal">Loại: Đề xuất</option>
              <option value="shift">Loại: Ca làm</option>
              <option value="task">Loại: Việc được giao</option>
            </select>

            <select
              aria-label="Lọc theo thời gian"
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value as '7d' | 'today')}
              className="h-9 rounded-[8px] border border-border bg-surface px-3 text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              <option value="7d">Thời gian: 7 ngày</option>
              <option value="today">Thời gian: Hôm nay</option>
            </select>
          </div>

          <span className="text-label text-ink-muted font-normal">
            Đánh dấu đã đọc không giải quyết sự cố.
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          kind="empty"
          title="Không có thông báo nào"
          description={
            tab === 'unread'
              ? 'Bạn đã đọc hết các thông báo hiện có.'
              : 'Không có thông báo nào khớp bộ lọc đang chọn.'
          }
          primaryAction={{
            label: 'Xem tất cả',
            onClick: () => {
              setTab('all');
              setCategoryFilter('all');
              setTimeFilter('7d');
            },
          }}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          {todayItems.length > 0 && (
            <>
              <div className="bg-subtle/60 px-5 py-2.5 border-b border-border text-label text-ink-muted num">
                Hôm nay · 03/12
              </div>
              <div className="divide-y divide-border/70">
                {todayItems.map(renderItem)}
              </div>
            </>
          )}

          {yesterdayItems.length > 0 && (
            <>
              <div className="bg-subtle/60 px-5 py-2.5 border-y border-border text-label text-ink-muted num">
                Hôm qua · 02/12
              </div>
              <div className="divide-y divide-border/70">
                {yesterdayItems.map(renderItem)}
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
