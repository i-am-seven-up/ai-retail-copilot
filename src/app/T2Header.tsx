import { useLocation, useNavigate } from 'react-router';
import {
  AlertCircle,
  Bell,
  ChevronDown,
  ShieldCheck,
  Store,
  User,
} from 'lucide-react';
import { clsx } from 'clsx';
import {
  selectActiveBranchLabel,
  selectActiveUser,
  selectActiveWorkspace,
  selectIsShopeeDegraded,
  selectScopedSources,
  selectUnreadActivityCount,
} from '../data/selectors';
import { useDemo } from '../store/useDemo';
import { ROUTE_MANIFEST } from './routeManifest';

function matchRouteMeta(pathname: string) {
  const exact = ROUTE_MANIFEST.find((r) => r.path === pathname);
  if (exact) return exact;
  return ROUTE_MANIFEST.find((r) => {
    if (!r.path.includes(':')) return false;
    const prefix = r.path.split('/:')[0];
    return pathname.startsWith(`${prefix}/`);
  });
}

export function T2Header() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const branchLabel = selectActiveBranchLabel(state);
  const shopeeDegraded = selectIsShopeeDegraded(state);
  const sources = selectScopedSources(state);
  const disconnectedSource = sources.find(
    (s) =>
      (s.key === 'kiotviet' || s.key === 'shopee') &&
      s.status === 'disconnected'
  );
  const unreadCount = selectUnreadActivityCount(state);
  const openOverlay = useDemo((s) => s.openOverlay);

  const meta = matchRouteMeta(pathname);
  const breadcrumbText = meta?.breadcrumb ?? 'Không gian làm việc';
  const compactLabel = meta?.title ?? 'Hôm nay';
  const isMai = user.id === 'mai';

  const handleScopeClick = () => {
    openOverlay({ type: 'scope-switcher' });
  };

  const handleBellClick = () => {
    if (user.id === 'khanh') {
      navigate('/activity');
    } else if (user.id === 'mai') {
      navigate('/shifts/history');
    } else if (user.id === 'tuan') {
      openOverlay({ type: 'info-modal', preset: 'no-sample-tuan' });
    } else {
      openOverlay({ type: 'info-modal', preset: 'no-sample-generic' });
    }
  };

  const handleStatusPillClick = () => {
    if (shopeeDegraded || disconnectedSource) {
      navigate(user.permissions.canViewFinance ? '/settings/health' : '/home');
      return;
    }
    if (user.id === 'tuan') {
      openOverlay({ type: 'evidence', evidenceId: 'ev-tuan-revenue' });
    } else if (user.id === 'mai') {
      if (workspace.id === 'ws-binh-an') {
        openOverlay({ type: 'evidence', evidenceId: 'ev-binhan-suabot' });
      } else if (workspace.id === 'ws-tuan') {
        openOverlay({ type: 'evidence', evidenceId: 'ev-tuan-stock' });
      } else {
        openOverlay({ type: 'info-modal', preset: 'no-sample-generic' });
      }
    } else {
      navigate('/data/sources');
    }
  };

  return (
    <header
      data-testid="t2-header"
      className="h-16 bg-surface border-b border-border px-6 flex items-center justify-between gap-4 shrink-0"
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Breadcrumb */}
        <span
          className={clsx(
            'text-ui text-ink-muted truncate',
            isMai && 'max-[1099px]:hidden'
          )}
        >
          {breadcrumbText}
        </span>
        {isMai && (
          <span className="hidden max-[1099px]:inline text-ui text-ink-muted font-medium truncate">
            {compactLabel}
          </span>
        )}

        {/* Scope Chip */}
        <button
          type="button"
          onClick={handleScopeClick}
          className="inline-flex items-center gap-2 rounded-[8px] border border-border bg-surface px-3 py-1.5 text-ui font-medium text-ink hover:bg-brand-faint transition-colors cursor-pointer shrink-0"
        >
          <Store className="h-4 w-4 text-brand shrink-0" />
          <span className="truncate max-w-[240px]">
            {workspace.supportsMultiBranchScope
              ? `${workspace.name} · ${branchLabel}`
              : workspace.id === 'ws-binh-an'
              ? workspace.name
              : `${workspace.name} · ${branchLabel}`}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-ink-muted shrink-0" />
        </button>

        {/* Notification Bell */}
        <button
          type="button"
          aria-label="Thông báo"
          onClick={handleBellClick}
          className="relative inline-flex items-center justify-center h-9 w-9 rounded-[8px] text-ink-muted hover:bg-subtle hover:text-ink transition-colors cursor-pointer shrink-0"
        >
          <Bell className="h-4 w-4" />
          {user.id === 'khanh' && unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center px-1 num">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Status / Verified Pill */}
        {shopeeDegraded ? (
          <button
            type="button"
            onClick={handleStatusPillClick}
            className={clsx(
              'inline-flex items-center gap-1.5 rounded-[22px] px-3 py-1 text-[12px] leading-4 font-semibold cursor-pointer transition-opacity hover:opacity-90 shrink-0',
              user.id === 'khanh'
                ? 'bg-danger-bg text-danger'
                : 'bg-warn-bg text-warn-ink'
            )}
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="num">
              {user.id === 'khanh'
                ? 'Shopee mất kết nối · 23:40'
                : 'Dữ liệu một phần · Shopee đến 23:40'}
            </span>
          </button>
        ) : disconnectedSource ? (
          <button
            type="button"
            onClick={handleStatusPillClick}
            className="inline-flex items-center gap-1.5 rounded-[22px] bg-warn-bg text-warn-ink px-3 py-1 text-[12px] leading-4 font-semibold cursor-pointer transition-opacity hover:opacity-90 shrink-0"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{disconnectedSource.name} đã ngắt kết nối</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStatusPillClick}
            className="inline-flex items-center gap-1.5 rounded-[22px] bg-brand-tint text-brand px-3 py-1 text-[12px] leading-4 font-semibold cursor-pointer hover:opacity-90 transition-opacity shrink-0"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span className="num">
              {isMai ? 'Đã xác thực · 10:20' : 'Đã xác thực · 08:15'}
            </span>
          </button>
        )}
      </div>

      {/* Right side: Demo badge + User chip */}
      <div className="flex items-center gap-2.5 shrink-0">
        <span className="hidden md:inline-flex items-center rounded-full bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-muted">
          Bản demo · Dữ liệu mẫu
        </span>
        <button
          type="button"
          onClick={() => navigate('/account/preferences')}
          title="Hồ sơ và tùy chọn cá nhân"
          className="inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink hover:bg-brand-faint transition-colors cursor-pointer"
        >
          <User className="h-3.5 w-3.5 text-brand" />
          <span>{user.name}</span>
        </button>
      </div>
    </header>
  );
}
