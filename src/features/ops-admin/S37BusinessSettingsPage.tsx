import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertTriangle, HelpCircle, Sparkles } from 'lucide-react';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { FormField } from '../../components/FormField';
import { PageHeader } from '../../components/PageHeader';
import { Tabs } from '../../components/Tabs';
import {
  selectActiveBusinessSettings,
  selectActiveUser,
  selectActiveWorkspace,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

export function S37BusinessSettingsPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const settings = selectActiveBusinessSettings(state);
  const updateBusinessThreshold = useDemo((s) => s.updateBusinessThreshold);

  const effectiveLowStockDays = Number.isFinite(settings.lowStockThresholdDays)
    ? settings.lowStockThresholdDays
    : workspace.id === 'ws-binh-an'
      ? 3
      : 7;
  const effectiveSlowStockDays = Number.isFinite(settings.slowStockThresholdDays)
    ? settings.slowStockThresholdDays
    : 45;
  const effectiveMinProfitMarginPct = Number.isFinite(settings.minProfitMarginPct)
    ? settings.minProfitMarginPct
    : workspace.id === 'ws-binh-an'
      ? 12
      : 15;

  const [thresholdText, setThresholdText] = useState(
    String(effectiveLowStockDays)
  );
  const [slowDaysText, setSlowDaysText] = useState(
    String(effectiveSlowStockDays)
  );
  const [minMarginText, setMinMarginText] = useState(
    String(effectiveMinProfitMarginPct)
  );
  const [taxCode, setTaxCode] = useState('');
  const [notifyZalo, setNotifyZalo] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(false);
  const [notifyInApp, setNotifyInApp] = useState(true);
  const [quietHours, setQuietHours] = useState('22:00–07:00');
  const [briefingTarget, setBriefingTarget] = useState('Chủ cửa hàng, Quản lý');

  const [thresholdError, setThresholdError] = useState<string | undefined>();
  const [slowDaysError, setSlowDaysError] = useState<string | undefined>();
  const [minMarginError, setMinMarginError] = useState<string | undefined>();
  const [conflictError, setConflictError] = useState<string | undefined>();

  useEffect(() => {
    setThresholdText(String(effectiveLowStockDays));
    setSlowDaysText(String(effectiveSlowStockDays));
    setMinMarginText(String(effectiveMinProfitMarginPct));
  }, [
    effectiveLowStockDays,
    effectiveSlowStockDays,
    effectiveMinProfitMarginPct,
    workspace.id,
  ]);

  if (!user.permissions.canAdminWorkspace) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="PHÂN QUYỀN QUẢN TRỊ"
        title="Chỉ chủ cửa hàng mới có quyền cài đặt doanh nghiệp"
        description="Vai trò hiện tại không có quyền thay đổi ngưỡng cảnh báo và quy tắc vận hành cửa hàng."
        primaryAction={{ label: 'Về Hôm nay', onClick: () => navigate('/home') }}
      />
    );
  }

  const hasConflictFault = state.activeQaFaults.includes('settings_conflict_v5');
  const parsedThreshold = Number(thresholdText);
  const parsedSlowDays = Number(slowDaysText);
  const parsedMinMargin = Number(minMarginText);
  const isThresholdChanged =
    thresholdText.trim() !== String(effectiveLowStockDays);
  const isSlowDaysChanged =
    slowDaysText.trim() !== String(effectiveSlowStockDays);
  const isMinMarginChanged =
    minMarginText.trim() !== String(effectiveMinProfitMarginPct);
  const hasAnyThresholdChange =
    isThresholdChanged || isSlowDaysChanged || isMinMarginChanged;

  const handleThresholdChange = (val: string) => {
    setThresholdText(val);
    setConflictError(undefined);
    const num = Number(val);
    if (val.trim() === '' || !Number.isFinite(num) || num < 1) {
      setThresholdError('Ngưỡng cảnh báo phải từ 1 ngày trở lên');
    } else {
      setThresholdError(undefined);
    }
  };

  const handleSlowDaysChange = (val: string) => {
    setSlowDaysText(val);
    setConflictError(undefined);
    const num = Number(val);
    if (val.trim() === '' || !Number.isFinite(num) || num < 1) {
      setSlowDaysError('Ngưỡng hàng tồn chậm phải từ 1 ngày trở lên');
    } else {
      setSlowDaysError(undefined);
    }
  };

  const handleMinMarginChange = (val: string) => {
    setMinMarginText(val);
    setConflictError(undefined);
    const num = Number(val);
    if (val.trim() === '' || !Number.isFinite(num) || num < 0 || num > 100) {
      setMinMarginError('Biên lãi tối thiểu phải từ 0% đến 100%');
    } else {
      setMinMarginError(undefined);
    }
  };

  const handleSave = () => {
    const num = Number(thresholdText);
    const slowNum = Number(slowDaysText);
    const marginNum = Number(minMarginText);
    let hasErr = false;

    if (thresholdText.trim() === '' || !Number.isFinite(num) || num < 1) {
      setThresholdError('Ngưỡng cảnh báo phải từ 1 ngày trở lên');
      hasErr = true;
    } else {
      setThresholdError(undefined);
    }
    if (slowDaysText.trim() === '' || !Number.isFinite(slowNum) || slowNum < 1) {
      setSlowDaysError('Ngưỡng hàng tồn chậm phải từ 1 ngày trở lên');
      hasErr = true;
    } else {
      setSlowDaysError(undefined);
    }
    if (
      minMarginText.trim() === '' ||
      !Number.isFinite(marginNum) ||
      marginNum < 0 ||
      marginNum > 100
    ) {
      setMinMarginError('Biên lãi tối thiểu phải từ 0% đến 100%');
      hasErr = true;
    } else {
      setMinMarginError(undefined);
    }

    if (hasErr) return;

    const res = updateBusinessThreshold(num, {
      slowStockThresholdDays: slowNum,
      minProfitMarginPct: marginNum,
    });
    if (!res.ok) {
      setConflictError(res.error);
    } else {
      setConflictError(undefined);
    }
  };

  const handleResetFields = () => {
    setThresholdText(String(effectiveLowStockDays));
    setSlowDaysText(String(effectiveSlowStockDays));
    setMinMarginText(String(effectiveMinProfitMarginPct));
    setThresholdError(undefined);
    setSlowDaysError(undefined);
    setMinMarginError(undefined);
    setConflictError(undefined);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-auto">
          <Tabs
            value="business"
            onValueChange={(val) => {
              if (val === 'members') navigate('/settings/members');
            }}
            items={[
              { value: 'members', label: 'Thành viên và quyền' },
              { value: 'business', label: 'Cài đặt doanh nghiệp' },
            ]}
          />
        </div>

        <button
          type="button"
          onClick={() => navigate('/account/preferences')}
          className="text-ui font-medium text-brand hover:underline cursor-pointer"
        >
          Tùy chọn cá nhân của bạn
        </button>
      </div>

      <PageHeader
        title="Cài đặt doanh nghiệp"
        subtitle={`Áp dụng cho mọi thành viên của ${workspace.name} · chính sách v${settings.policyVersion} (${settings.updatedAt})`}
      />

      {(conflictError || hasConflictFault) && (
        <div
          role="alert"
          className="rounded-[12px] border border-danger/40 bg-danger-bg px-4 py-3 flex items-start gap-3 text-ui text-danger-ink"
        >
          <AlertTriangle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-danger">
              Xung đột phiên bản chính sách
            </div>
            <p className="mt-0.5">
              {conflictError ??
                'Một phiên khác của Chị Lan đã lưu phiên bản v5 lúc 09:20 trong khi bạn đang sửa'}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5 items-start">
        <div className="space-y-5">
          {/* Business Info */}
          <Card title="Thông tin doanh nghiệp" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Tên doanh nghiệp" htmlFor="biz-name">
                <input
                  id="biz-name"
                  type="text"
                  readOnly
                  value={workspace.legalTitle}
                  className="h-11 w-full rounded-[8px] border border-border bg-subtle/40 px-3 text-ui text-ink focus:outline-none"
                />
              </FormField>
              <FormField label="Múi giờ" htmlFor="biz-tz">
                <input
                  id="biz-tz"
                  type="text"
                  readOnly
                  value="GMT+7 (TP.HCM)"
                  className="h-11 w-full rounded-[8px] border border-border bg-subtle/40 px-3 text-ui text-ink focus:outline-none"
                />
              </FormField>
            </div>
            <FormField
              label="Mã số thuế (không bắt buộc)"
              htmlFor="biz-tax"
            >
              <input
                id="biz-tax"
                type="text"
                value={taxCode}
                onChange={(e) => setTaxCode(e.target.value)}
                placeholder="Chưa nhập"
                className="h-11 w-full rounded-[8px] border border-border bg-surface px-3 text-ui text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </FormField>
          </Card>

          {/* Thresholds */}
          <Card title="Ngưỡng cảnh báo" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_170px] gap-3 items-start pb-4 border-b border-border/60">
              <div>
                <label
                  htmlFor="threshold-low-stock"
                  className="text-ui font-semibold text-ink block"
                >
                  Cảnh báo sắp hết hàng khi còn ≤
                </label>
                <p className="text-label text-ink-muted font-normal mt-0.5">
                  Hiện có 4 mã sẽ được cảnh báo
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center rounded-[8px] border border-border bg-surface px-3 h-11 focus-within:ring-2 focus-within:ring-brand/30">
                  <input
                    id="threshold-low-stock"
                    type="number"
                    min={0}
                    value={thresholdText}
                    onChange={(e) => handleThresholdChange(e.target.value)}
                    className="w-full text-ui text-ink num focus:outline-none bg-transparent"
                  />
                  <span className="text-ui text-ink-muted shrink-0 ml-2">
                    ngày bán
                  </span>
                </div>
                {thresholdError && (
                  <p role="alert" className="text-label text-danger font-medium">
                    {thresholdError}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_170px] gap-3 items-start pb-4 border-b border-border/60">
              <div>
                <label
                  htmlFor="threshold-slow-stock"
                  className="text-ui font-semibold text-ink block"
                >
                  Cảnh báo hàng tồn chậm khi không bán &gt;
                </label>
                <p className="text-label text-ink-muted font-normal mt-0.5 num">
                  {settings.slowMovingCount} mã hàng bán chậm
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center rounded-[8px] border border-border bg-surface px-3 h-11 focus-within:ring-2 focus-within:ring-brand/30">
                  <input
                    id="threshold-slow-stock"
                    type="number"
                    min={1}
                    value={slowDaysText}
                    onChange={(e) => handleSlowDaysChange(e.target.value)}
                    className="w-full text-ui text-ink num focus:outline-none bg-transparent"
                  />
                  <span className="text-ui text-ink-muted shrink-0 ml-2">
                    ngày
                  </span>
                </div>
                {slowDaysError && (
                  <p role="alert" className="text-label text-danger font-medium">
                    {slowDaysError}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_170px] gap-3 items-start pb-2">
              <div>
                <label
                  htmlFor="threshold-min-margin"
                  className="text-ui font-semibold text-ink block"
                >
                  Biên lãi tối thiểu khi đề xuất xả hàng
                </label>
                <p className="text-label text-ink-muted font-normal mt-0.5">
                  Đề xuất xả không đi dưới mức này
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center rounded-[8px] border border-border bg-surface px-3 h-11 focus-within:ring-2 focus-within:ring-brand/30">
                  <input
                    id="threshold-min-margin"
                    type="number"
                    min={0}
                    max={100}
                    value={minMarginText}
                    onChange={(e) => handleMinMarginChange(e.target.value)}
                    className="w-full text-ui text-ink num focus:outline-none bg-transparent"
                  />
                  <span className="text-ui text-ink-muted shrink-0 ml-2">%</span>
                </div>
                {minMarginError && (
                  <p role="alert" className="text-label text-danger font-medium">
                    {minMarginError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-border/60">
              <Button variant="primary" onClick={handleSave}>
                Lưu thay đổi
              </Button>
              <Button variant="secondary" onClick={handleResetFields}>
                Khôi phục
              </Button>
            </div>
          </Card>

          {/* Notification Rules */}
          <Card title="Quy tắc thông báo" className="space-y-4">
            <div className="flex flex-wrap items-center gap-6">
              <label className="inline-flex items-center gap-2 text-ui text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyZalo}
                  onChange={(e) => setNotifyZalo(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-brand"
                />
                <span>Zalo OA</span>
              </label>
              <label className="inline-flex items-center gap-2 text-ui text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-brand"
                />
                <span>Email</span>
              </label>
              <label className="inline-flex items-center gap-2 text-ui text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyInApp}
                  onChange={(e) => setNotifyInApp(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-brand"
                />
                <span>Trong ứng dụng</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Giờ yên lặng" htmlFor="quiet-hours">
                <input
                  id="quiet-hours"
                  type="text"
                  value={quietHours}
                  onChange={(e) => setQuietHours(e.target.value)}
                  className="h-11 w-full rounded-[8px] border border-border bg-surface px-3 text-ui text-ink num focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </FormField>
              <FormField label="Bản tin 8:00 gửi cho" htmlFor="briefing-target">
                <select
                  id="briefing-target"
                  value={briefingTarget}
                  onChange={(e) => setBriefingTarget(e.target.value)}
                  className="h-11 w-full rounded-[8px] border border-border bg-surface px-3 text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
                >
                  <option value="Chủ cửa hàng, Quản lý">
                    Chủ cửa hàng, Quản lý
                  </option>
                  <option value="Chỉ Chủ cửa hàng">Chỉ Chủ cửa hàng</option>
                </select>
              </FormField>
            </div>
          </Card>

          {/* Plan & ROI */}
          <Card title="Gói dịch vụ và ROI" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-ui font-semibold text-ink num">
                AI Premium · 790.000 ₫/tháng
              </span>
              <span className="text-label text-ink-muted font-normal num">
                Gia hạn 01/01/2027
              </span>
            </div>

            <div className="rounded-[10px] border border-warn/40 bg-warn-bg p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-ui font-semibold text-warn-ink">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span className="num">
                  Ước tính tiết kiệm tháng 11: 6,5 giờ công
                </span>
              </div>
              <p className="text-label text-warn-ink font-normal">
                Cách tính: số báo cáo tự động × thời gian làm tay trung bình bạn
                khai báo (40 phút). Đây là ước tính, chưa phải số đo.
              </p>
            </div>
          </Card>
        </div>

        {/* Right Column: Impact of changes */}
        <Card title="Tác động của thay đổi" className="space-y-3">
          {hasAnyThresholdChange &&
          !thresholdError &&
          !slowDaysError &&
          !minMarginError &&
          Number.isFinite(parsedThreshold) &&
          Number.isFinite(parsedSlowDays) &&
          Number.isFinite(parsedMinMargin) ? (
            <div className="space-y-2">
              {isThresholdChanged && (
                <p className="text-ui text-ink num">
                  Ngưỡng cảnh báo sắp hết hàng sẽ đổi từ{' '}
                  <strong>{effectiveLowStockDays} ngày</strong> thành{' '}
                  <strong>{Math.round(parsedThreshold)} ngày bán</strong>.
                </p>
              )}
              {isSlowDaysChanged && (
                <p className="text-ui text-ink num">
                  Ngưỡng cảnh báo hàng tồn chậm sẽ đổi từ{' '}
                  <strong>{effectiveSlowStockDays} ngày</strong> thành{' '}
                  <strong>{Math.round(parsedSlowDays)} ngày</strong>.
                </p>
              )}
              {isMinMarginChanged && (
                <p className="text-ui text-ink num">
                  Biên lãi tối thiểu khi xả hàng sẽ đổi từ{' '}
                  <strong>{effectiveMinProfitMarginPct}%</strong> thành{' '}
                  <strong>{parsedMinMargin}%</strong>.
                </p>
              )}
              <p className="text-label text-ink-muted font-normal">
                Khi bấm “Lưu thay đổi”, chính sách sẽ tăng lên phiên bản v
                {settings.policyVersion + 1} và áp dụng ngay cho toàn bộ thành viên{' '}
                {workspace.name}.
              </p>
            </div>
          ) : (
            <p className="text-ui text-ink-muted">Chưa có thay đổi.</p>
          )}

          <button
            type="button"
            onClick={() => navigate('/help')}
            className="inline-flex items-center gap-1.5 text-ui font-medium text-brand hover:underline cursor-pointer"
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span>Cần trợ giúp về ngưỡng?</span>
          </button>
        </Card>
      </div>
    </div>
  );
}
