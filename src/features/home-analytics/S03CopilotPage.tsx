import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Bookmark, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { BarRow } from '../../components/BarRow';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { StatCard } from '../../components/StatCard';
import {
  computeFinance,
  formatTr,
  selectActiveUser,
  selectActiveWorkspace,
  selectScopedCopilotThreads,
  selectScopedFinance,
  selectScopedSavedInsights,
  selectScopedSkus,
  selectSkuStockCount,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

const SUGGESTED_QUESTIONS = [
  'Doanh thu hôm nay',
  'Sản phẩm nào đang ế?',
  'Chi phí sàn Shopee tuần này',
  'Mã nào sắp hết hàng?',
  'Tổng hợp ca 1 hôm nay',
];

export function S03CopilotPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const threads = selectScopedCopilotThreads(state);
  const savedInsights = selectScopedSavedInsights(state);

  const sendCopilotPrompt = state.sendCopilotPrompt;
  const openOverlay = state.openOverlay;
  const openProposalPreview = state.openProposalPreview;
  const toggleSavedInsight = state.toggleSavedInsight;

  const [promptInput, setPromptInput] = useState('');
  const threadParam = searchParams.get('thread');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q && q.trim() && user.permissions.canViewFinance) {
      sendCopilotPrompt(q.trim(), threadParam ?? undefined);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('q');
      setSearchParams(nextParams, { replace: true });
    }
  }, [
    searchParams,
    sendCopilotPrompt,
    setSearchParams,
    threadParam,
    user.permissions.canViewFinance,
  ]);

  if (!user.permissions.canViewFinance) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="GIỚI HẠN QUYỀN TRUY CẬP"
        title="Giới hạn quyền truy cập"
        description="AI Copilot phân tích lãi lỗ và vốn tồn kho chỉ mở cho chủ cửa hàng hoặc điều hành chuỗi."
        primaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    );
  }

  const finYesterday = computeFinance(selectScopedFinance(state, '2026-12-02'));
  const finNov = computeFinance(selectScopedFinance(state, '2026-11'));
  const hasYesterday = finYesterday.revenueVnd > 0;
  const activeFin = hasYesterday ? finYesterday : finNov;

  const skus = selectScopedSkus(state);
  const slowSkus = skus.filter((s) => s.isSlowMoving);
  const totalSlowCap = slowSkus.reduce((sum, s) => sum + s.tiedCapitalVnd, 0);
  const totalSlowUnits = slowSkus.reduce(
    (sum, s) => sum + selectSkuStockCount(s, state.selectedBranchId),
    0
  );
  const maxSlowCap = Math.max(1, ...slowSkus.map((s) => s.tiedCapitalVnd));

  const currentThread =
    (threadParam ? threads.find((t) => t.id === threadParam) : undefined) ??
    threads[0];
  const isTuanWorkspace = workspace.id === 'ws-tuan';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = promptInput.trim();
    if (!trimmed) return;
    const usedThreadId = sendCopilotPrompt(trimmed, currentThread?.id);
    if (!threadParam && usedThreadId) {
      setSearchParams({ thread: usedThreadId }, { replace: true });
    }
    setPromptInput('');
  };

  const slowMeta: Record<string, { status: string; tone: 'danger' | 'warning' | 'brand' }> = {
    'AO-TRANG': { status: 'Nguy cấp', tone: 'danger' },
    'QUAN-KAKI': { status: 'Theo dõi', tone: 'warning' },
    'SOMI-LINEN': { status: 'Ổn định', tone: 'brand' },
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trợ lý AI Copilot"
        subtitle="Hiểu số liệu. Quyết định nhanh. Tự tin vận hành."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => navigate('/copilot/history')}
            >
              Lịch sử hội thoại
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate('/copilot/saved')}
            >
              Thông tin đã lưu
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label={hasYesterday ? 'Lãi ròng hôm qua' : 'Lãi ròng tháng 11'}
          value={formatTr(activeFin.netProfitVnd)}
          delta={hasYesterday ? '+12% tuần trước' : `${activeFin.orders} đơn`}
          deltaTone="success"
        />
        <StatCard
          label="Vốn đọng tồn kho"
          value={formatTr(totalSlowCap)}
          delta={`${slowSkus.length} SKU > 45 ngày`}
          deltaTone="danger"
        />
        <StatCard
          label="ROI AI tuần này"
          value="4,5 giờ"
          delta="Bảo vệ 14 tr ₫"
          deltaTone="warning"
        />
      </div>

      {/* Conversation messages */}
      <div className="space-y-4">
        {currentThread?.messages.map((msg, idx) => {
          if (msg.role === 'user') {
            const displayPrompt =
              isTuanWorkspace && idx === 0
                ? 'hang nao ton nhieu & can tien ads nhat tuan nay?'
                : msg.text;
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-xl rounded-[12px] bg-brand text-white px-4 py-2.5 text-ui">
                  {displayPrompt}
                </div>
              </div>
            );
          }

          // Special rich card for Tuấn's initial thread message (matching 131-6782.png)
          if (isTuanWorkspace && msg.id === 'msg-t2') {
            const insightId = msg.insightId ?? 'ins-tuan-1';
            const isSaved = savedInsights.some((i) => i.id === insightId);
            return (
              <Card key={msg.id} padding="lg" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-label text-brand">
                    <Sparkles className="h-4 w-4" />
                    <span>Phân tích tồn kho &amp; quảng cáo</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    iconLeft={<Bookmark className="h-3.5 w-3.5" />}
                    onClick={() =>
                      toggleSavedInsight(insightId, {
                        title: 'Phân tích tồn kho & quảng cáo',
                        summary: `${workspace.name} · ${slowSkus.length} mã hàng đọng · ${totalSlowUnits} cái · AI Copilot`,
                        valueLabel: formatTr(totalSlowCap),
                        sourceLabel: 'Ảnh chụp',
                        originTo: '/copilot',
                      })
                    }
                  >
                    {isSaved ? 'Đã lưu' : 'Lưu thông tin'}
                  </Button>
                </div>

                <h2 className="text-h2 text-ink num">
                  {slowSkus.length} mã hàng đang đọng {formatTr(totalSlowCap)} (
                  {totalSlowUnits} cái) và lỗ -12% ROI quảng cáo
                </h2>

                <div className="space-y-2.5">
                  {slowSkus.map((sku) => {
                    const info = slowMeta[sku.code] ?? {
                      status: 'Theo dõi',
                      tone: 'warning' as const,
                    };
                    const pct = Math.round(
                      (sku.tiedCapitalVnd / maxSlowCap) * 100
                    );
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

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button
                    variant="accent"
                    iconLeft={<Sparkles className="h-4 w-4" />}
                    onClick={() => openProposalPreview('PLAN-204')}
                  >
                    Xem kịch bản xả kho giảm 10% →
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex-1 min-w-[260px] justify-start"
                    iconLeft={<ShieldCheck className="h-4 w-4 text-brand" />}
                    onClick={() =>
                      openOverlay({
                        type: 'evidence',
                        evidenceId: 'ev-tuan-revenue',
                      })
                    }
                  >
                    Đã xác thực: KiotViet + Shopee (08:15) • Soi số liệu
                  </Button>
                </div>
              </Card>
            );
          }

          const customInsightId = msg.insightId ?? `ins-${msg.id}`;
          const isSaved = savedInsights.some((i) => i.id === customInsightId);

          return (
            <Card key={msg.id} padding="md" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-label text-brand">
                  <Sparkles className="h-4 w-4" />
                  <span>AI Copilot · {msg.time}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  iconLeft={<Bookmark className="h-3.5 w-3.5" />}
                  onClick={() =>
                    toggleSavedInsight(customInsightId, {
                      title: msg.text.slice(0, 64),
                      summary: `${workspace.name} · AI Copilot · ${msg.time}`,
                      valueLabel: msg.metrics?.[0]?.value ?? 'Ảnh chụp',
                      sourceLabel: 'Ảnh chụp',
                      originTo: '/copilot',
                    })
                  }
                >
                  {isSaved ? 'Đã lưu' : 'Lưu thông tin'}
                </Button>
              </div>

              <p className="text-ui text-ink num">{msg.text}</p>

              {msg.metrics && msg.metrics.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {msg.metrics.map((m) => (
                    <Badge
                      key={m.label}
                      tone={m.tone ?? 'brand'}
                      pill
                      className="num"
                    >
                      {m.label}: {m.value}
                    </Badge>
                  ))}
                </div>
              )}

              {(msg.ctaLabel || msg.verifiedBadge) && (
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {msg.ctaLabel && msg.ctaAction && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        if (msg.ctaAction?.kind === 'overlay') {
                          openOverlay(msg.ctaAction.overlay);
                        } else if (msg.ctaAction?.kind === 'route') {
                          navigate(msg.ctaAction.to);
                        }
                      }}
                    >
                      {msg.ctaLabel}
                    </Button>
                  )}
                  {msg.verifiedBadge && (
                    <Button
                      variant="secondary"
                      size="sm"
                      iconLeft={<ShieldCheck className="h-4 w-4 text-brand" />}
                      onClick={() =>
                        openOverlay({
                          type: 'evidence',
                          evidenceId: 'ev-tuan-revenue',
                        })
                      }
                    >
                      {msg.verifiedBadge}
                    </Button>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* 5 Suggested prompts */}
      <div className="flex flex-wrap items-center gap-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendCopilotPrompt(q, currentThread?.id)}
            className="rounded-[10px] border border-brand/30 bg-brand-faint px-3.5 py-2 text-ui font-medium text-brand hover:bg-brand-tint transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Prompt input */}
      <form onSubmit={handleSubmit} className="flex items-center gap-3">
        <input
          type="text"
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          placeholder="Hỏi tự nhiên bằng tiếng Việt (hỗ trợ không dấu & từ lóng: “bom hàng”, “cắn ads”)…"
          className="flex-1 h-12 rounded-[10px] border border-border bg-surface px-4 text-ui text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
        />
        <Button type="submit" variant="primary" className="h-12 px-5">
          Gửi ↑
        </Button>
      </form>

      <p className="text-label text-ink-muted font-normal">
        AI chỉ đề xuất. Mọi quyết định &amp; thay đổi dữ liệu đều do bạn kiểm
        soát.
      </p>
    </div>
  );
}
