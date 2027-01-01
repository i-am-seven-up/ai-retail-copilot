import type React from 'react';
import { useNavigate } from 'react-router';
import { Lock, ShieldCheck } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Drawer } from '../../components/Drawer';
import { EmptyState } from '../../components/EmptyState';
import { ZaloIcon } from '../../components/ZaloIcon';
import {
  computeFinance,
  formatVnd,
  selectActiveBranchLabel,
  selectActiveUser,
  selectEvidenceById,
  selectLockedBranchId,
  selectScopedFinance,
  selectSkuByParam,
  selectSkuStockCount,
} from '../../data/selectors';
import type { OverlayState } from '../../data/types';
import { useDemo } from '../../store/useDemo';

export function S04EvidenceDrawer() {
  const navigate = useNavigate();
  const state = useDemo();
  const activeOverlay = state.activeOverlay;
  const closeOverlay = state.closeOverlay;
  const pushToast = state.pushToast;

  if (activeOverlay?.type !== 'evidence') {
    return null;
  }

  const user = selectActiveUser(state);
  const evidence = selectEvidenceById(state, activeOverlay.evidenceId);

  if (!evidence) {
    return (
      <Drawer
        open
        onOpenChange={(open) => {
          if (!open) closeOverlay();
        }}
        eyebrow="CHỨNG THỰC DỮ LIỆU GỐC"
        title="Không tìm thấy bằng chứng"
        footer={
          <Button variant="secondary" onClick={closeOverlay}>
            Đóng
          </Button>
        }
      >
        <EmptyState
          kind="no-sample"
          title="Chưa có dữ liệu mẫu cho mục này"
          description="Bản mẫu chỉ lưu bằng chứng thuộc không gian làm việc hiện tại."
        />
      </Drawer>
    );
  }

  if (evidence.kind === 'revenue' && user.permissions.canViewFinance) {
    const fin = computeFinance(selectScopedFinance(state, '2026-12-02'));
    const isTuanRevenue = evidence.id === 'ev-tuan-revenue' && fin.revenueVnd > 0;

    const revStr = isTuanRevenue ? formatVnd(fin.revenueVnd) : evidence.rows[0]?.value ?? '0 ₫';
    const feeStr = isTuanRevenue ? `-${formatVnd(fin.platformFeeVnd)}` : evidence.rows[1]?.value ?? '0 ₫';
    const adsStr = isTuanRevenue ? `-${formatVnd(fin.adsVnd)}` : evidence.rows[2]?.value ?? '0 ₫';
    const cogsStr = isTuanRevenue ? `-${formatVnd(fin.cogsVnd)}` : evidence.rows[3]?.value ?? '0 ₫';
    const netStr = isTuanRevenue ? formatVnd(fin.netProfitVnd) : evidence.totalValue ?? '0 ₫';

    const rawNoUnit = (n: number) => Math.abs(Math.round(n)).toLocaleString('vi-VN');

    return (
      <Drawer
        open
        onOpenChange={(open) => {
          if (!open) closeOverlay();
        }}
        width={420}
        eyebrow={evidence.subtitle}
        title="Chứng thực dữ liệu gốc"
        subtitle={`Đồng bộ lúc ${evidence.syncedAt} hôm nay · API Chỉ đọc • 0% Ảo giác số liệu`}
        footer={
          <>
            <Button
              variant="primary"
              className="flex-1"
              iconLeft={<ZaloIcon size={18} />}
              onClick={() => {
                pushToast('Đã sao chép tóm tắt đã xác thực để gửi qua Zalo (mô phỏng)', 'success');
                closeOverlay();
              }}
            >
              Chia sẻ tóm tắt đã xác thực qua Zalo
            </Button>
            <Button variant="secondary" onClick={closeOverlay}>
              Đóng
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="space-y-3">
            <h3 className="text-h3 text-ink">Từ đơn hàng đến lãi ròng</h3>
            <Badge tone="brand" pill icon={<ShieldCheck className="h-3.5 w-3.5" />}>
              {evidence.sourceSystem}
            </Badge>
          </div>

          <div className="divide-y divide-border/70 border-y border-border/70">
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-ui text-ink-muted">
                Doanh thu gộp ({isTuanRevenue ? fin.orders : 142} đơn)
              </span>
              <span className="text-ui font-medium text-ink num">{revStr}</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-ui text-ink-muted">Phí sàn Shopee (11,2%)</span>
              <span className="text-ui font-medium text-ink num">{feeStr}</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-ui text-ink-muted">Chi phí Ads (TikTok + Meta)</span>
              <span className="text-ui font-medium text-danger num">{adsStr}</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-ui text-ink-muted">Giá vốn hàng bán (KiotViet)</span>
              <span className="text-ui font-medium text-ink num">{cogsStr}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-label text-brand uppercase tracking-wide">
              LÃI RÒNG THỰC TẾ
            </div>
            <div className="text-h2 text-brand font-bold num">{netStr}</div>
            {isTuanRevenue && (
              <p className="text-label text-ink-muted font-normal num">
                {rawNoUnit(fin.revenueVnd)} − {rawNoUnit(fin.platformFeeVnd)} −{' '}
                {rawNoUnit(fin.adsVnd)} − {rawNoUnit(fin.cogsVnd)} ={' '}
                {rawNoUnit(fin.netProfitVnd)} ₫
              </p>
            )}
          </div>

          <div className="rounded-[12px] bg-brand-faint border border-brand/20 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-ui font-semibold text-brand">
              <Lock className="h-4 w-4 shrink-0" />
              <span>Bảo mật dữ liệu độc lập</span>
            </div>
            <p className="text-ui text-ink-muted">
              Số liệu cửa hàng không bao giờ chia sẻ giữa các tài khoản.
            </p>
          </div>
        </div>
      </Drawer>
    );
  }

  // Stock reference evidence (Mai / Khánh / Hưng / Tuấn)
  const isMai = !user.permissions.canViewFinance;
  const lockedBranchId = selectLockedBranchId(state);
  const activeBranchLabel = selectActiveBranchLabel(state);
  const linkedSku = evidence.skuCode
    ? selectSkuByParam(state, evidence.skuCode)
    : undefined;
  const stockCount = linkedSku
    ? selectSkuStockCount(linkedSku, lockedBranchId ?? state.selectedBranchId)
    : null;

  return (
    <Drawer
      open
      onOpenChange={(open) => {
        if (!open) closeOverlay();
      }}
      width={420}
      eyebrow="CHỨNG THỰC DỮ LIỆU GỐC"
      title="Tồn kho tham chiếu"
      subtitle={
        isMai && linkedSku
          ? `${linkedSku.code} · ${linkedSku.name}`
          : evidence.title
      }
      footer={
        <>
          <Button variant="secondary" onClick={closeOverlay}>
            Đóng
          </Button>
          {evidence.skuCode && (
            <Button
              variant="primary"
              onClick={() => {
                const targetCode = evidence.skuCode;
                closeOverlay();
                if (targetCode) {
                  navigate(`/inventory/sku/${targetCode}`);
                }
              }}
            >
              Chi tiết SKU
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="text-ui text-ink-muted num">
          {lockedBranchId ? activeBranchLabel : (evidence.branchLabel ?? evidence.subtitle)} · {evidence.sourceSystem} ·{' '}
          {evidence.syncedAt}
        </div>

        <Badge tone="brand" pill icon={<ShieldCheck className="h-3.5 w-3.5" />}>
          Có bản ghi nguồn
        </Badge>

        {isMai && linkedSku ? (
          <div className="rounded-[12px] bg-brand-faint border border-brand/20 p-4 space-y-2">
            <div className="text-h3 text-brand num">
              {stockCount ?? 12} {linkedSku.unit} khả dụng
            </div>
            <p className="text-ui text-ink-muted">
              Chỉ đọc · 1 nguồn tồn kho. Không phải kết quả kiểm đếm của Mai.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-[12px] bg-brand-faint border border-brand/20 p-4 space-y-2">
              {linkedSku && evidence.id === 'ev-hung-serc30' ? (
                <div className="text-h3 text-brand num">
                  {linkedSku.branchStock['br-hung-bh'] ?? 20} đơn vị khả dụng
                </div>
              ) : (
                <div className="text-h3 text-brand">{evidence.subtitle}</div>
              )}
              <p className="text-ui text-ink-muted">
                Chỉ đọc · 1 nguồn tồn kho. Không phải kết quả kiểm đếm tại cửa hàng.
              </p>
            </div>

            <div className="rounded-[12px] border border-border divide-y divide-border/70">
              {evidence.rows.map((row) => (
                <div
                  key={row.label}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <span className="text-ui text-ink-muted">{row.label}</span>
                  <span className="text-ui font-medium text-ink num">
                    {row.value}
                  </span>
                </div>
              ))}
              {evidence.totalLabel && evidence.totalValue && user.permissions.canViewFinance && (
                <div className="px-4 py-3 bg-subtle/50 flex items-center justify-between gap-3">
                  <span className="text-ui font-semibold text-ink">
                    {evidence.totalLabel}
                  </span>
                  <span className="text-ui font-bold text-brand num">
                    {evidence.totalValue}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
}

export const overlays: Partial<Record<OverlayState['type'], React.ComponentType>> = {
  evidence: S04EvidenceDrawer,
};
