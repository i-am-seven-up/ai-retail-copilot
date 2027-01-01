import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { Badge } from '../../components/Badge';
import { BarRow } from '../../components/BarRow';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import { StatCard } from '../../components/StatCard';
import {
  computeFinance,
  formatTr,
  formatVnd,
  selectActiveUser,
  selectIsShopeeDegraded,
  selectScopedBranches,
  selectScopedFinance,
  selectScopedProposals,
  selectScopedShifts,
  selectScopedSkuPairs,
  selectScopedSkus,
  selectScopedTasks,
  selectSkuStockCount,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

export function S10HomePage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const openOverlay = state.openOverlay;
  const openProposalPreview = state.openProposalPreview;
  const sendCopilotPrompt = state.sendCopilotPrompt;
  const setBranchScope = state.setBranchScope;

  const [query, setQuery] = useState('');
  const [rationaleOpen, setRationaleOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handlePromptSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      navigate('/copilot');
      return;
    }
    sendCopilotPrompt(trimmed);
    setQuery('');
    navigate('/copilot');
  };

  // ── Non-finance store manager / shift staff ───────────────────────────────
  if (!user.permissions.canViewFinance) {
    if (state.activeWorkspaceId !== 'ws-binh-an') {
      const wsSkus = selectScopedSkus(state);
      const firstSku = wsSkus[0];
      const firstCount = firstSku
        ? selectSkuStockCount(firstSku, state.selectedBranchId)
        : 0;
      const wsName =
        state.workspaces.find((w) => w.id === state.activeWorkspaceId)?.name ??
        'Cửa hàng';

      return (
        <div className="space-y-6">
          <div className="space-y-1">
            <h1 className="text-h1 text-ink">
              {user.roleLabel} · {wsName}
            </h1>
            <p className="text-ui text-ink-muted">
              Phạm vi vận hành cửa hàng · Không hiển thị số liệu lãi lỗ, giá vốn hoặc quản trị
            </p>
          </div>

          <Card padding="lg" className="max-w-4xl space-y-4">
            <div className="text-label text-brand uppercase tracking-wide">
              TỒN KHO CẦN THEO DÕI
            </div>
            {firstSku ? (
              <div className="space-y-1.5">
                <h2 className="text-h2 text-ink num">
                  {firstSku.name} ({firstSku.code}) · Khả dụng {firstCount}{' '}
                  {firstSku.unit}
                </h2>
                <p className="text-ui text-ink-muted">
                  Bạn có thể kiểm tra số lượng tồn kho và xử lý công việc được giao trong phạm vi cửa hàng.
                </p>
              </div>
            ) : (
              <p className="text-ui text-ink-muted">
                Chưa có mặt hàng nào cần kiểm tra ngay.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button variant="primary" onClick={() => navigate('/inventory')}>
                Quản lý tồn kho
              </Button>
              <Button variant="secondary" onClick={() => navigate('/tasks')}>
                Việc của tôi
              </Button>
            </div>
          </Card>
        </div>
      );
    }

    const shifts = selectScopedShifts(state);
    const ca1 = shifts.find(
      (s) => s.dateLabel === '03/12' && s.shiftName === 'Ca 1'
    );
    const skus = selectScopedSkus(state);
    const suaBot = skus.find((s) => s.code === 'SUA-BOT-2');
    const suaBotCount = suaBot
      ? selectSkuStockCount(suaBot, state.selectedBranchId)
      : 12;

    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-h1 text-ink num">
            Ca 1: {formatVnd(ca1?.revenueVnd ?? 11_450_000)}
          </h1>
          <p className="text-ui text-ink-muted num">
            {ca1?.timeRange ?? '06:00–14:00'} · KiotViet đến{' '}
            {ca1?.syncedAt ?? '10:20'}
          </p>
        </div>

        <Card tone="warning" padding="lg" className="max-w-4xl space-y-4">
          <div className="inline-flex items-center gap-1.5 text-label text-warn-ink uppercase tracking-wide">
            <AlertTriangle className="h-4 w-4" />
            <span>NÊN KIỂM TRA</span>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-h2 text-ink num">
              Sữa bột số 2 còn {suaBotCount} lon (~3 ngày)
            </h2>
            <p className="text-ui text-ink-muted">
              Bán nhanh hơn thường lệ. Kiểm tra trên kệ và báo lại nếu số lượng khác.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant="primary"
              onClick={() => navigate('/actions/ACT-104')}
            >
              Xem trên kệ
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                openOverlay({ type: 'info-modal', preset: 'defer-task' })
              }
            >
              Để sau
            </Button>
          </div>
          <div>
            <button
              type="button"
              onClick={() => setRationaleOpen(true)}
              className="inline-flex items-center gap-1.5 text-ui font-medium text-brand hover:underline cursor-pointer"
            >
              <HelpCircle className="h-4 w-4" />
              <span>Vì sao đề xuất việc này?</span>
            </button>
          </div>
        </Card>

        <div className="space-y-3">
          <h2 className="text-ui font-semibold text-ink">Bạn đến để làm gì?</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/inventory')}
              className="rounded-[22px] bg-brand-tint text-brand px-4 py-2 text-ui font-medium hover:bg-brand-tint/80 transition-colors cursor-pointer"
            >
              Hàng sắp hết hạn?
            </button>
            <button
              type="button"
              onClick={() => navigate('/shifts/current')}
              className="rounded-[22px] bg-brand-tint text-brand px-4 py-2 text-ui font-medium hover:bg-brand-tint/80 transition-colors cursor-pointer"
            >
              Báo cáo ca
            </button>
          </div>
        </div>

        <Dialog
          open={rationaleOpen}
          onOpenChange={setRationaleOpen}
          eyebrow="GIẢI THÍCH ĐỀ XUẤT"
          title="Vì sao cần kiểm kệ Sữa bột số 2?"
          description="Số lượng bán thực tế trong 3 ngày qua tăng nhanh hơn mức trung bình ca sáng."
          footer={
            <>
              <Button
                variant="primary"
                onClick={() => {
                  setRationaleOpen(false);
                  navigate('/actions/ACT-104');
                }}
              >
                Mở việc kiểm kệ
              </Button>
              <Button
                variant="secondary"
                onClick={() => setRationaleOpen(false)}
              >
                Đóng
              </Button>
            </>
          }
        >
          <div className="rounded-[10px] bg-brand-faint border border-border p-4 space-y-2 text-ui">
            <div className="flex justify-between">
              <span className="text-ink-muted">Số lượng hệ thống KiotViet</span>
              <span className="font-semibold text-ink num">{suaBotCount} lon</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Tốc độ bán trung bình</span>
              <span className="font-semibold text-ink num">
                {suaBot?.dailyVelocity ?? 4} lon/ngày
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Số ngày bán còn lại ước tính</span>
              <span className="font-semibold text-warn-ink num">~3 ngày</span>
            </div>
          </div>
        </Dialog>
      </div>
    );
  }

  // ── KHÁNH (ws-hung operations coordinator) ──────────────────────────────────
  if (user.id === 'khanh') {
    const shopeeDegraded = selectIsShopeeDegraded(state);
    const unmappedCount = selectScopedSkuPairs(state).filter(
      (p) => p.status !== 'merged'
    ).length;
    const issueCount = (shopeeDegraded ? 1 : 0) + (unmappedCount > 0 ? 1 : 0);

    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-h1 text-ink num">{issueCount} việc cần xử lý</h1>
          <p className="text-ui text-ink-muted num">
            Xếp theo số tiền bị ảnh hưởng · cập nhật 07:45
          </p>
        </div>

        <Card padding="none" className="divide-y divide-border overflow-hidden">
          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              <span className="text-h2 text-ink-muted num w-5 shrink-0 pt-0.5">
                1
              </span>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  {shopeeDegraded ? (
                    <Badge
                      tone="danger"
                      pill
                      icon={<AlertCircle className="h-3.5 w-3.5" />}
                    >
                      Nghiêm trọng
                    </Badge>
                  ) : (
                    <Badge
                      tone="success"
                      pill
                      icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    >
                      Đã kết nối
                    </Badge>
                  )}
                  <h2 className="text-h3 text-ink">
                    {shopeeDegraded
                      ? 'Shopee mất kết nối từ 23:40'
                      : 'Shopee Seller đã đồng bộ lại (08:15)'}
                  </h2>
                </div>
                <p className="text-ui text-ink-muted num">
                  {shopeeDegraded
                    ? '86 đơn chưa vào báo cáo · lãi ròng và tồn kho online đang thiếu'
                    : 'Đã cập nhật đủ 86 đơn từ 23:40 vào báo cáo chuỗi và tồn kho'}
                </p>
              </div>
            </div>
            <Button
              variant={shopeeDegraded ? 'primary' : 'secondary'}
              onClick={() => navigate('/settings/health')}
            >
              {shopeeDegraded ? 'Kết nối lại' : 'Kiểm tra sức khỏe'}
            </Button>
          </div>

          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              <span className="text-h2 text-ink-muted num w-5 shrink-0 pt-0.5">
                2
              </span>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  {unmappedCount > 0 ? (
                    <Badge
                      tone="warning"
                      pill
                      icon={<AlertTriangle className="h-3.5 w-3.5" />}
                    >
                      Cần chú ý
                    </Badge>
                  ) : (
                    <Badge
                      tone="success"
                      pill
                      icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    >
                      Đã khớp đủ
                    </Badge>
                  )}
                  <h2 className="text-h3 text-ink num">
                    {unmappedCount > 0
                      ? `${unmappedCount} cặp mã hàng chưa khớp`
                      : 'Đã khớp mã hàng giữa KiotViet & Shopee'}
                  </h2>
                </div>
                <p className="text-ui text-ink-muted num">
                  {unmappedCount > 0
                    ? 'Ảnh hưởng 128 đơn / 7 ngày · 41,2 tr ₫ giá trị liên quan'
                    : 'Có thể xem lại lịch sử gộp hoặc hoàn tác nếu cần'}
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => navigate('/sync/sku-mapper')}
            >
              {unmappedCount > 0 ? 'Xem và gộp' : 'Xem ánh xạ'}
            </Button>
          </div>
        </Card>

        <div className="space-y-3">
          <h2 className="text-ui font-semibold text-ink">Bạn đến để làm gì?</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/actions')}
              className="rounded-[22px] bg-brand-tint text-brand px-4 py-2 text-ui font-medium hover:bg-brand-tint/80 transition-colors cursor-pointer"
            >
              Việc đang chờ tôi
            </button>
            <button
              type="button"
              onClick={() => navigate('/data/quality')}
              className="rounded-[22px] bg-brand-tint text-brand px-4 py-2 text-ui font-medium hover:bg-brand-tint/80 transition-colors cursor-pointer"
            >
              Lịch sử đồng bộ
            </button>
          </div>
        </div>

        <form onSubmit={handlePromptSubmit} className="relative">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Hỏi bằng tiếng Việt, không cần dấu…"
            className="w-full h-12 rounded-[10px] border border-border bg-surface pl-4 pr-20 text-ui text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-label text-ink-muted pointer-events-none">
            Ctrl+K
          </span>
        </form>
      </div>
    );
  }

  // ── HƯNG (ws-hung chain executive) ─────────────────────────────────────────
  if (user.id === 'hung') {
    const chainFin = computeFinance(
      selectScopedFinance(state, '2026-11', 'all')
    );
    const bienHoaFin = computeFinance(
      selectScopedFinance(state, '2026-11', 'br-hung-bh')
    );
    const branches = selectScopedBranches(state);
    const topIds = ['br-hung-q1', 'br-hung-td', 'br-hung-dn'];
    const topBranches = topIds.map((id) => {
      const b = branches.find((item) => item.id === id);
      const fin = computeFinance(selectScopedFinance(state, '2026-11', id));
      return {
        id,
        name: b?.name ?? id,
        netProfitVnd: fin.netProfitVnd,
      };
    });

    const bhMargin =
      bienHoaFin.revenueVnd > 0
        ? Math.round((bienHoaFin.netProfitVnd / bienHoaFin.revenueVnd) * 100)
        : -8;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-h1 text-ink num">
              Chuỗi lãi {formatTr(chainFin.netProfitVnd)} tháng 11
            </h1>
            <p className="text-ui text-ink-muted num">
              01–30/11 · 15 chi nhánh · KiotViet và Shopee
            </p>
          </div>
          {state.selectedBranchId !== 'all' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setBranchScope('all')}
            >
              Về phạm vi toàn chuỗi
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Card tone="danger" padding="lg" className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-1.5 text-label text-danger uppercase tracking-wide">
              <AlertCircle className="h-4 w-4" />
              <span>CẦN XEM</span>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-h2 text-ink num">
                CN Biên Hòa lỗ {formatTr(Math.abs(bienHoaFin.netProfitVnd))} ·
                biên lãi {bhMargin < 0 ? `−${Math.abs(bhMargin)}%` : `${bhMargin}%`}
              </h2>
              <p className="text-ui text-ink-muted">
                Lệch nhiều nhất so với trung bình chuỗi: xả hàng bán chậm (−72 tr ₫).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                variant="primary"
                onClick={() => navigate('/analytics/branches/br-hung-bh')}
              >
                Xem vì sao
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  openOverlay({ type: 'info-modal', preset: 'defer-task' })
                }
              >
                Để sau
              </Button>
            </div>
            <div>
              <button
                type="button"
                onClick={() => setRationaleOpen(true)}
                className="inline-flex items-center gap-1.5 text-ui font-medium text-brand hover:underline cursor-pointer"
              >
                <HelpCircle className="h-4 w-4" />
                <span>Vì sao đề xuất việc này?</span>
              </button>
            </div>
          </Card>

          <Card title="Chi nhánh lãi nhiều nhất" className="lg:col-span-5">
            <div className="divide-y divide-border/70">
              {topBranches.map((br) => (
                <button
                  key={br.id}
                  type="button"
                  onClick={() => navigate(`/analytics/branches/${br.id}`)}
                  className="w-full py-3 flex items-center justify-between text-left hover:bg-brand-faint rounded-[6px] px-1 -mx-1 transition-colors cursor-pointer"
                >
                  <span className="text-ui text-ink-muted">{br.name}</span>
                  <span className="text-ui font-semibold text-ink num">
                    {formatTr(br.netProfitVnd, { signed: true })}
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-3">
          <h2 className="text-ui font-semibold text-ink">Bạn đến để làm gì?</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/chain')}
              className="rounded-[22px] bg-brand-tint text-brand px-4 py-2 text-ui font-medium hover:bg-brand-tint/80 transition-colors cursor-pointer"
            >
              Nơi nào lãi nhất?
            </button>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="rounded-[22px] bg-brand-tint text-brand px-4 py-2 text-ui font-medium hover:bg-brand-tint/80 transition-colors cursor-pointer"
            >
              In báo cáo tháng
            </button>
          </div>
        </div>

        <form onSubmit={handlePromptSubmit} className="relative">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Hỏi bằng tiếng Việt, không cần dấu…"
            className="w-full h-12 rounded-[10px] border border-border bg-surface pl-4 pr-20 text-ui text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-label text-ink-muted pointer-events-none">
            Ctrl+K
          </span>
        </form>

        <Dialog
          open={rationaleOpen}
          onOpenChange={setRationaleOpen}
          eyebrow="GIẢI THÍCH ĐỀ XUẤT"
          title="Vì sao CN Biên Hòa cần xem ngay?"
          description="Chi nhánh có doanh thu cao (412 tr ₫) nhưng chi phí sàn Shopee và quảng cáo vượt biên lợi nhuận gộp."
          footer={
            <>
              <Button
                variant="primary"
                onClick={() => {
                  setRationaleOpen(false);
                  navigate('/analytics/branches/br-hung-bh');
                }}
              >
                Mở chẩn đoán CN Biên Hòa
              </Button>
              <Button
                variant="secondary"
                onClick={() => setRationaleOpen(false)}
              >
                Đóng
              </Button>
            </>
          }
        >
          <div className="rounded-[10px] bg-danger-bg/60 border border-danger/20 p-4 space-y-2 text-ui">
            <div className="flex justify-between">
              <span className="text-ink-muted">Doanh thu tháng 11</span>
              <span className="font-semibold text-ink num">
                {formatTr(bienHoaFin.revenueVnd)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Phí nền tảng Shopee</span>
              <span className="font-semibold text-danger num">
                −{formatTr(bienHoaFin.platformFeeVnd)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Chi phí quảng cáo</span>
              <span className="font-semibold text-danger num">
                −{formatTr(bienHoaFin.adsVnd)}
              </span>
            </div>
            <div className="flex justify-between border-t border-danger/20 pt-2">
              <span className="font-semibold text-ink">Lợi nhuận ròng</span>
              <span className="font-bold text-danger num">
                {formatTr(bienHoaFin.netProfitVnd)}
              </span>
            </div>
          </div>
        </Dialog>
      </div>
    );
  }

  // ── CHỊ LAN (ws-binh-an store owner) ───────────────────────────────────────
  if (user.id === 'lan') {
    const novFin = computeFinance(selectScopedFinance(state, '2026-11'));
    const yestFin = computeFinance(selectScopedFinance(state, '2026-12-02'));
    const ca1 = selectScopedShifts(state).find(
      (s) => s.dateLabel === '03/12' && s.shiftName === 'Ca 1'
    );
    const pendingTasks = selectScopedTasks(state).length;

    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-h1 text-ink">
            Chào Chị Lan · Mini-mart Mẹ & Bé Bình An
          </h1>
          <p className="text-ui text-ink-muted num">
            KiotViet POS đồng bộ lúc 08:15 · Kỳ 01–30/11/2026
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            label="Doanh thu tháng 11"
            value={formatTr(novFin.revenueVnd)}
            delta={`${novFin.orders.toLocaleString('vi-VN')} đơn`}
            deltaTone="neutral"
            ctaLabel="Phân tích doanh số"
            onCtaClick={() => navigate('/analytics/sales')}
          />
          <StatCard
            label="Lãi ròng tháng 11"
            value={formatTr(novFin.netProfitVnd, { signed: true })}
            delta={`Hôm qua ${formatTr(yestFin.netProfitVnd, { signed: true })}`}
            deltaTone="success"
            ctaLabel="Phân tích lợi nhuận"
            onCtaClick={() => navigate('/analytics/profit')}
          />
          <StatCard
            label="Ca 1 hôm nay (Mai)"
            value={formatVnd(ca1?.revenueVnd ?? 11_450_000)}
            meta={`${pendingTasks} việc kiểm kệ đang theo dõi`}
            ctaLabel="Mở báo cáo ca"
            onCtaClick={() => navigate('/shifts/current')}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card
            title="Quản trị cửa hàng & nhân sự"
            subtitle="Quản lý quyền truy cập của Mai, Trần Hoa và lời mời tham gia"
          >
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button
                variant="primary"
                onClick={() => navigate('/settings/members')}
              >
                Thành viên và quyền
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate('/settings/business')}
              >
                Cài đặt doanh nghiệp
              </Button>
            </div>
          </Card>

          <Card
            title="Tồn kho & Việc đã giao"
            subtitle="Theo dõi tồn kho Sữa bột số 2 và các việc kiểm kệ trong ca"
          >
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button variant="secondary" onClick={() => navigate('/inventory')}>
                Quản lý tồn kho
              </Button>
              <Button variant="secondary" onClick={() => navigate('/actions')}>
                Việc đã giao
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // ── TUẤN (ws-tuan owner, canonical default) ────────────────────────────────
  const finYesterday = computeFinance(selectScopedFinance(state, '2026-12-02'));
  const skus = selectScopedSkus(state);
  const slowSkus = skus.filter((s) => s.isSlowMoving);
  const totalSlowCap = slowSkus.reduce((sum, s) => sum + s.tiedCapitalVnd, 0);
  const maxSlowCap = Math.max(
    1,
    ...slowSkus.map((s) => s.tiedCapitalVnd)
  );
  const activeWorkCount = Math.max(
    1,
    selectScopedProposals(state).filter((p) => p.status !== 'draft').length || 1
  );

  const slowMeta: Record<string, { status: string; tone: 'danger' | 'warning' | 'brand' }> = {
    'AO-TRANG': { status: 'Nguy cấp', tone: 'danger' },
    'QUAN-KAKI': { status: 'Theo dõi', tone: 'warning' },
    'SOMI-LINEN': { status: 'Ổn định', tone: 'brand' },
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-h1 text-ink">
          Chào Tuấn, hôm nay có 1 việc đáng làm
        </h1>
        <p className="text-ui text-ink-muted num">
          Lãi ròng hôm qua {formatTr(finYesterday.netProfitVnd)} · KiotViet +
          Shopee đến 08:15
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card tone="warning" padding="lg" className="lg:col-span-7 space-y-4">
          <div className="inline-flex items-center gap-1.5 text-label text-warn-ink uppercase tracking-wide">
            <Sparkles className="h-4 w-4" />
            <span>VIỆC ĐÁNG LÀM NHẤT LÚC NÀY</span>
          </div>

          <h2 className="text-h2 text-ink num">
            {slowSkus.length} mã hàng tồn đang giữ {formatTr(totalSlowCap)}
          </h2>

          <div className="space-y-2.5">
            {slowSkus.map((sku) => {
              const info = slowMeta[sku.code] ?? {
                status: 'Theo dõi',
                tone: 'warning' as const,
              };
              const pct = Math.round((sku.tiedCapitalVnd / maxSlowCap) * 100);
              return (
                <BarRow
                  key={sku.id}
                  label={sku.name}
                  valueText={`${formatTr(sku.tiedCapitalVnd)} · ${info.status}`}
                  percent={pct}
                  tone={info.tone}
                  onClick={() => navigate(`/inventory/sku/${sku.code}`)}
                />
              );
            })}
          </div>

          <p className="text-ui text-ink-muted">
            Xả 10% trong tuần, dự kiến thu về +14 tr ₫, vẫn trên mức lãi tối
            thiểu bạn đặt (15%).
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant="accent"
              onClick={() => openProposalPreview('PLAN-204')}
            >
              Xem kịch bản xả kho
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                openOverlay({ type: 'info-modal', preset: 'defer-task' })
              }
            >
              Để sau
            </Button>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setRationaleOpen(true)}
              className="inline-flex items-center gap-1.5 text-ui font-medium text-brand hover:underline cursor-pointer"
            >
              <HelpCircle className="h-4 w-4" />
              <span>Vì sao đề xuất việc này?</span>
            </button>
          </div>
        </Card>

        <Card title="Hôm nay của bạn" className="lg:col-span-5 space-y-3">
          <div className="divide-y divide-border/70">
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-ui text-ink-muted">Đơn mới hôm nay</span>
              <span className="text-ui font-semibold text-ink num">46</span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-ui text-ink-muted">Đơn hoàn</span>
              <span className="text-ui font-semibold text-ink num">2</span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-ui text-ink-muted">Việc đang chạy</span>
              <span className="text-ui font-semibold text-ink num">
                {activeWorkCount}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/briefing')}
            className="inline-flex items-center gap-1 text-ui font-semibold text-brand hover:underline cursor-pointer pt-1"
          >
            <span>Xem bản tin 8:00 đầy đủ</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </Card>
      </div>

      <div className="space-y-3">
        <h2 className="text-ui font-semibold text-ink">Bạn đến để làm gì?</h2>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/analytics/sales')}
            className="rounded-[22px] bg-brand-tint text-brand px-4 py-2 text-ui font-medium hover:bg-brand-tint/80 transition-colors cursor-pointer"
          >
            Hôm qua lãi bao nhiêu?
          </button>
          <button
            type="button"
            onClick={() => navigate('/inventory')}
            className="rounded-[22px] bg-brand-tint text-brand px-4 py-2 text-ui font-medium hover:bg-brand-tint/80 transition-colors cursor-pointer"
          >
            Hàng nào sắp hết?
          </button>
          <button
            type="button"
            onClick={() => {
              sendCopilotPrompt('Ads nào đang lỗ?');
              navigate('/copilot');
            }}
            className="rounded-[22px] bg-brand-tint text-brand px-4 py-2 text-ui font-medium hover:bg-brand-tint/80 transition-colors cursor-pointer"
          >
            Ads nào đang lỗ?
          </button>
        </div>
      </div>

      <form onSubmit={handlePromptSubmit} className="relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hỏi bằng tiếng Việt, không cần dấu…"
          className="w-full h-12 rounded-[10px] border border-border bg-surface pl-4 pr-20 text-ui text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
        />
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-label text-ink-muted pointer-events-none">
          Ctrl+K
        </span>
      </form>

      <Dialog
        open={rationaleOpen}
        onOpenChange={setRationaleOpen}
        eyebrow="GIẢI THÍCH ĐỀ XUẤT · PLAN-204"
        title="Vì sao đề xuất xả 10% nhóm hàng tồn chậm?"
        description="Ba mã hàng này đã tồn trên 45 ngày tại Cửa hàng Quận 7, chiếm phần lớn vốn đọng của cửa hàng."
        footer={
          <>
            <Button
              variant="accent"
              onClick={() => {
                setRationaleOpen(false);
                openProposalPreview('PLAN-204');
              }}
            >
              Xem kịch bản xả kho
            </Button>
            <Button
              variant="secondary"
              onClick={() => setRationaleOpen(false)}
            >
              Đóng
            </Button>
          </>
        }
      >
        <div className="rounded-[10px] bg-brand-faint border border-border p-4 space-y-2 text-ui">
          {slowSkus.map((s) => (
            <div key={s.id} className="flex justify-between gap-3">
              <span className="text-ink-muted">
                {s.name} ({s.branchStock['br-tuan-q7'] ?? 0} {s.unit} ·{' '}
                {s.stockAgeDays} ngày)
              </span>
              <span className="font-semibold text-ink num">
                {formatTr(s.tiedCapitalVnd)}
              </span>
            </div>
          ))}
          <div className="flex justify-between gap-3 border-t border-border pt-2">
            <span className="font-semibold text-ink">Tổng vốn đang giữ</span>
            <span className="font-bold text-brand num">
              {formatTr(totalSlowCap)}
            </span>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
