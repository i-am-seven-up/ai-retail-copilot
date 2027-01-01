import { useEffect, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router';
import { AlertTriangle, Lock, ShieldCheck } from 'lucide-react';
import { clsx } from 'clsx';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import { FormField } from '../../components/FormField';
import { PageHeader } from '../../components/PageHeader';
import { selectActiveUser } from '../../data/selectors';
import { useDemo } from '../../store/useDemo';
import type { UserPreferences } from '../../data/types';

function arePreferencesEqual(a: UserPreferences, b: UserPreferences): boolean {
  return (
    a.language === b.language &&
    a.fontSize === b.fontSize &&
    a.highContrast === b.highContrast &&
    a.notifications.zaloShiftClosing === b.notifications.zaloShiftClosing &&
    a.notifications.assignedTasks === b.notifications.assignedTasks &&
    a.notifications.storeLowStock === b.notifications.storeLowStock
  );
}

const FONT_SIZE_LABELS: Record<UserPreferences['fontSize'], string> = {
  default: 'Mặc định 14px',
  large: 'Lớn 16px',
  xlarge: 'Rất lớn 18px',
};

interface SwitchRowProps {
  id: string;
  label: string;
  checked: boolean;
  onToggle: () => void;
}

function SwitchRow({ id, label, checked, onToggle }: SwitchRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <label htmlFor={id} className="text-ui text-ink cursor-pointer">
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={clsx(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
          checked ? 'bg-sidebar' : 'bg-border'
        )}
      >
        <span
          className={clsx(
            'inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5'
          )}
        />
      </button>
    </div>
  );
}

export function S16PreferencesPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const preferencesSaved = useDemo((s) => s.preferencesSaved);
  const preferencesDraft = useDemo((s) => s.preferencesDraft);
  const setPreferencesDraft = useDemo((s) => s.setPreferencesDraft);
  const commitPreferencesDraft = useDemo((s) => s.commitPreferencesDraft);
  const discardPreferencesDraft = useDemo((s) => s.discardPreferencesDraft);
  const triggerSessionExpiry = useDemo((s) => s.triggerSessionExpiry);

  const isSessionExpired =
    state.authStage === 'expired' ||
    state.activeQaFaults.includes('session_expired');

  const [fullName, setFullName] = useState(
    user.id === 'mai' ? 'Nguyễn Thị Mai' : user.name
  );
  const [email, setEmail] = useState(
    user.id === 'mai' ? 'mai.nguyen@email.com' : ''
  );
  const [expiredDialogDismissed, setExpiredDialogDismissed] = useState(false);

  useEffect(() => {
    setFullName(user.id === 'mai' ? 'Nguyễn Thị Mai' : user.name);
    setEmail(user.id === 'mai' ? 'mai.nguyen@email.com' : '');
  }, [user.id, user.name]);

  useEffect(() => {
    if (isSessionExpired) {
      setExpiredDialogDismissed(false);
    }
  }, [isSessionExpired]);

  const isDirty = !arePreferencesEqual(preferencesDraft, preferencesSaved);

  const blocker = useBlocker(
    ({ nextLocation }) => isDirty && nextLocation.pathname !== '/login'
  );

  const handleReauth = () => {
    triggerSessionExpiry('/account/preferences');
    navigate('/login?mode=reauth');
  };

  const handleSave = () => {
    if (isSessionExpired) {
      setExpiredDialogDismissed(false);
      return;
    }
    commitPreferencesDraft();
  };

  const previewFontClass =
    preferencesDraft.fontSize === 'xlarge'
      ? 'text-[18px]'
      : preferencesDraft.fontSize === 'large'
      ? 'text-[16px]'
      : 'text-[14px]';

  const previewTitle =
    state.activeWorkspaceId === 'ws-binh-an'
      ? 'Ca 1 hôm nay'
      : !user.permissions.canViewFinance
        ? 'Tồn kho đang theo dõi'
        : state.activeWorkspaceId === 'ws-tuan'
          ? 'Doanh thu hôm qua'
          : 'Doanh thu tháng 11';

  const previewValue =
    state.activeWorkspaceId === 'ws-binh-an'
      ? '11.450.000 ₫'
      : !user.permissions.canViewFinance
        ? '4 mã hàng'
        : state.activeWorkspaceId === 'ws-tuan'
          ? '88.400.000 ₫'
          : '5,82 tỷ ₫';

  const previewNote =
    state.activeWorkspaceId === 'ws-binh-an'
      ? '2 đơn hoàn · 2 món cần chú ý'
      : !user.permissions.canViewFinance
        ? 'Chỉ hiển thị số lượng tồn kho'
        : state.activeWorkspaceId === 'ws-tuan'
          ? '142 đơn · 2 đơn hoàn'
          : 'Toàn chuỗi · 15 chi nhánh';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hồ sơ và tùy chọn"
        subtitle="Chỉ áp dụng cho bạn · không thay đổi cài đặt của cửa hàng"
      />

      {isSessionExpired && (
        <div className="rounded-[10px] border border-warn/40 bg-warn-bg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-ui text-warn-ink">
            <Lock className="h-4 w-4 shrink-0" />
            <span>
              Phiên đã hết hạn. Đăng nhập lại để lưu; thay đổi của bạn vẫn được giữ trên máy này.
            </span>
          </div>
          <Button variant="primary" size="sm" onClick={handleReauth}>
            Đăng nhập lại
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
        {/* Left column */}
        <div className="space-y-5">
          {/* Profile Card */}
          <Card title="Hồ sơ" className="space-y-4">
            <FormField label="Họ tên" htmlFor="pref-fullname" required>
              <input
                id="pref-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-11 px-3 rounded-[8px] border border-border bg-surface text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </FormField>

            <div className="space-y-1.5">
              <span className="block text-label text-ink font-semibold">
                Số điện thoại
              </span>
              <div className="flex items-center justify-between gap-3 h-11 px-3 rounded-[8px] border border-border bg-surface">
                <span className="text-ui text-ink num">{user.maskedPhone}</span>
                <Badge
                  tone="brand"
                  icon={<ShieldCheck className="h-3.5 w-3.5" />}
                >
                  Đã xác minh
                </Badge>
              </div>
            </div>

            <FormField label="Email (không bắt buộc)" htmlFor="pref-email">
              <input
                id="pref-email"
                type="email"
                value={email}
                placeholder="email@cuahang.vn"
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3 rounded-[8px] border border-border bg-surface text-ui text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </FormField>
          </Card>

          {/* Display Card */}
          <Card title="Hiển thị" className="space-y-4">
            <div className="space-y-2">
              <div className="text-ui font-medium text-ink">Ngôn ngữ</div>
              <div className="inline-flex rounded-[8px] border border-border bg-subtle p-1 gap-1">
                {(
                  [
                    { value: 'vi', label: 'Tiếng Việt' },
                    { value: 'en', label: 'English' },
                  ] as const
                ).map((opt) => {
                  const active = preferencesDraft.language === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setPreferencesDraft({ language: opt.value })
                      }
                      className={clsx(
                        'px-3.5 py-1.5 rounded-[6px] text-ui font-medium transition-colors cursor-pointer',
                        active
                          ? 'bg-surface text-brand border border-brand/50 shadow-xs'
                          : 'text-ink-muted hover:text-ink'
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-ui font-medium text-ink">Cỡ chữ</div>
              <div className="inline-flex flex-wrap rounded-[8px] border border-border bg-subtle p-1 gap-1">
                {(
                  [
                    { value: 'default', label: 'Mặc định 14px' },
                    { value: 'large', label: 'Lớn 16px' },
                    { value: 'xlarge', label: 'Rất lớn 18px' },
                  ] as const
                ).map((opt) => {
                  const active = preferencesDraft.fontSize === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setPreferencesDraft({ fontSize: opt.value })
                      }
                      className={clsx(
                        'px-3.5 py-1.5 rounded-[6px] text-ui font-medium transition-colors cursor-pointer',
                        active
                          ? 'bg-surface text-brand border border-brand/50 shadow-xs'
                          : 'text-ink-muted hover:text-ink'
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <SwitchRow
              id="pref-high-contrast"
              label="Tăng độ tương phản"
              checked={preferencesDraft.highContrast}
              onToggle={() =>
                setPreferencesDraft({
                  highContrast: !preferencesDraft.highContrast,
                })
              }
            />
          </Card>

          {/* Notifications Card */}
          <Card title="Thông báo của tôi" className="space-y-3">
            <SwitchRow
              id="pref-notif-zalo"
              label="Nhắc chốt ca qua Zalo"
              checked={preferencesDraft.notifications.zaloShiftClosing}
              onToggle={() =>
                setPreferencesDraft({
                  notifications: {
                    zaloShiftClosing:
                      !preferencesDraft.notifications.zaloShiftClosing,
                  },
                })
              }
            />
            <SwitchRow
              id="pref-notif-tasks"
              label="Việc được giao cho tôi"
              checked={preferencesDraft.notifications.assignedTasks}
              onToggle={() =>
                setPreferencesDraft({
                  notifications: {
                    assignedTasks:
                      !preferencesDraft.notifications.assignedTasks,
                  },
                })
              }
            />
            <SwitchRow
              id="pref-notif-lowstock"
              label="Hàng sắp hết ở cửa hàng tôi"
              checked={preferencesDraft.notifications.storeLowStock}
              onToggle={() =>
                setPreferencesDraft({
                  notifications: {
                    storeLowStock:
                      !preferencesDraft.notifications.storeLowStock,
                  },
                })
              }
            />
            <p className="text-[12px] leading-4 text-ink-muted pt-1">
              Ngưỡng cảnh báo và giờ yên lặng của cửa hàng do quản trị viên đặt.
            </p>
          </Card>
        </div>

        {/* Right column: Preview */}
        <Card className="space-y-3">
          <div className="text-label text-ink-muted uppercase tracking-wide">
            XEM TRƯỚC
          </div>
          <div className="text-h3 text-ink">{previewTitle}</div>
          <div className="text-kpi text-ink num">{previewValue}</div>
          <p className={clsx('text-ink-muted num', previewFontClass)}>
            {previewNote}
          </p>
        </Card>
      </div>

      {/* Unsaved Changes Bar */}
      {isDirty && (
        <div className="rounded-[12px] border border-warn/45 bg-warn-bg px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-ui font-medium text-warn-ink">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Bạn có thay đổi chưa lưu</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="secondary" onClick={discardPreferencesDraft}>
              Hủy thay đổi
            </Button>
            <Button variant="primary" onClick={handleSave}>
              Lưu thay đổi
            </Button>
          </div>
        </div>
      )}

      {/* Unsaved leave confirmation dialog (131:10390) */}
      <Dialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => {
          if (!open && blocker.state === 'blocked') {
            blocker.reset();
          }
        }}
        title="Bạn có thay đổi chưa lưu"
        description={
          preferencesDraft.fontSize !== preferencesSaved.fontSize
            ? `Cỡ chữ đã đổi sang ${FONT_SIZE_LABELS[preferencesDraft.fontSize]}. Lưu trước khi rời trang?`
            : 'Bạn đã thay đổi tùy chọn cá nhân. Lưu trước khi rời trang?'
        }
        maxWidth="sm"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                if (blocker.state === 'blocked') blocker.reset();
              }}
            >
              Ở lại
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                discardPreferencesDraft();
                if (blocker.state === 'blocked') blocker.proceed();
              }}
            >
              Bỏ thay đổi
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (isSessionExpired) {
                  if (blocker.state === 'blocked') blocker.reset();
                  setExpiredDialogDismissed(false);
                  return;
                }
                commitPreferencesDraft();
                if (blocker.state === 'blocked') blocker.proceed();
              }}
            >
              Lưu
            </Button>
          </>
        }
      />

      {/* Session expired dialog (131:10559) */}
      <Dialog
        open={isSessionExpired && !expiredDialogDismissed}
        onOpenChange={(open) => {
          if (!open) setExpiredDialogDismissed(true);
        }}
        title="Phiên đã hết hạn"
        description="Đăng nhập lại để lưu. Thay đổi của bạn vẫn được giữ trên máy này."
        maxWidth="sm"
        footer={
          <Button variant="primary" onClick={handleReauth}>
            Đăng nhập lại
          </Button>
        }
      />
    </div>
  );
}
