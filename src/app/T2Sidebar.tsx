import { useLocation, useNavigate } from 'react-router';
import {
  AlertCircle,
  BarChart3,
  Box,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Database,
  FileText,
  Home,
  MessageSquare,
  MinusCircle,
  Settings,
  Sparkles,
} from 'lucide-react';
import { clsx } from 'clsx';
import { ROLE_NAV, type NavIconKey, type RoleNavItem } from '../data/constants';
import {
  selectActiveUser,
  selectActiveWorkspace,
  selectScopedSources,
} from '../data/selectors';
import { useDemo } from '../store/useDemo';

const NAV_ICONS: Record<NavIconKey, React.ComponentType<{ className?: string }>> = {
  home: Home,
  copilot: MessageSquare,
  analytics: BarChart3,
  inventory: Box,
  actions: ClipboardCheck,
  reports: FileText,
  shifts: FileText,
  tasks: ClipboardCheck,
  data: Database,
  settings: Settings,
};

function isNavItemActive(pathname: string, item: RoleNavItem): boolean {
  if (!item.matchPrefixes) return false;
  return item.matchPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function T2Sidebar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const sources = selectScopedSources(state).filter((s) =>
    ['kiotviet', 'shopee', 'tiktok'].includes(s.key)
  );
  const openOverlay = useDemo((s) => s.openOverlay);

  const navItems = ROLE_NAV[user.id];
  const isMai = user.id === 'mai';

  const handleNavClick = (item: RoleNavItem) => {
    if (item.modalPreset) {
      openOverlay({ type: 'info-modal', preset: item.modalPreset });
      return;
    }
    if (item.to) {
      navigate(item.to);
    }
  };

  const handleSourceClick = () => {
    if (user.id === 'khanh') {
      navigate('/settings/health');
    } else if (user.id === 'tuan') {
      navigate('/onboarding/sources');
    } else {
      openOverlay({ type: 'info-modal', preset: 'no-sample-generic' });
    }
  };

  return (
    <aside
      data-testid="t2-sidebar"
      className={clsx(
        'bg-sidebar text-white flex flex-col justify-between shrink-0 select-none',
        'w-[240px]',
        isMai && 'max-[1099px]:w-[72px]'
      )}
    >
      <div>
        {/* Brand */}
        <button
          type="button"
          onClick={() => navigate('/home')}
          aria-label="AI Retail Copilot"
          className={clsx(
            'w-full flex items-center gap-2.5 px-4 pt-5 pb-4 text-left cursor-pointer hover:opacity-90',
            isMai && 'max-[1099px]:justify-center max-[1099px]:px-2'
          )}
        >
          <Sparkles className="h-5 w-5 text-white shrink-0" />
          <div className={clsx('min-w-0', isMai && 'max-[1099px]:hidden')}>
            <div className="text-[15px] leading-5 font-semibold text-white truncate">
              AI Retail Copilot
            </div>
            <div className="text-[11px] leading-4 text-white/70 truncate">
              Nền tảng Dữ liệu Bán lẻ
            </div>
          </div>
        </button>

        {/* Nav items */}
        <nav aria-label="Điều hướng chính" className="px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            const active = isNavItemActive(pathname, item);
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNavClick(item)}
                className={clsx(
                  'w-full flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] leading-5 transition-colors cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
                  active
                    ? 'bg-white/15 text-white font-medium'
                    : 'text-white/80 hover:bg-white/10 hover:text-white',
                  isMai && 'max-[1099px]:justify-center max-[1099px]:px-0'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className={clsx('truncate', isMai && 'max-[1099px]:hidden')}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Live Sources + User Footer */}
      <div className={clsx('p-3 space-y-3', isMai && 'max-[1099px]:hidden')}>
        <button
          type="button"
          onClick={handleSourceClick}
          className="w-full text-left rounded-[10px] bg-source-tile p-3 hover:bg-[#1b4480] transition-colors cursor-pointer"
        >
          <div className="text-[10px] font-semibold tracking-wider text-white/65 uppercase mb-2">
            NGUỒN DỮ LIỆU LIVE
          </div>
          <div className="space-y-1.5">
            {sources.map((src) => {
              const shortName =
                src.key === 'kiotviet'
                  ? 'KiotViet'
                  : src.key === 'shopee'
                  ? 'Shopee'
                  : 'TikTok Shop';
              return (
                <div
                  key={src.id}
                  className="flex items-center justify-between gap-2 text-[11px] leading-4"
                >
                  <span className="text-white font-medium truncate">
                    {shortName}
                  </span>
                  <span className="inline-flex items-center gap-1 text-white/80 shrink-0 num">
                    {src.status === 'connected' ? (
                      <CheckCircle2 className="h-3 w-3 text-[#93C5FD]" />
                    ) : src.status === 'degraded' ? (
                      <AlertCircle className="h-3 w-3 text-warn" />
                    ) : (
                      <MinusCircle className="h-3 w-3 text-white/50" />
                    )}
                    <span>{src.statusDetail}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </button>

        <div className="px-1 pb-1">
          <div className="text-[12px] leading-4 font-medium text-white truncate">
            {user.name} · {user.roleLabel}
          </div>
          <button
            type="button"
            onClick={() => openOverlay({ type: 'scope-switcher' })}
            className="mt-0.5 inline-flex items-center gap-1 text-[11px] leading-4 text-white/75 hover:text-white cursor-pointer"
          >
            <span className="truncate">{workspace.name} · Đổi cửa hàng</span>
            <ChevronDown className="h-3 w-3 shrink-0" />
          </button>
        </div>
      </div>
    </aside>
  );
}
