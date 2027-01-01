import React from 'react';
import { useNavigate } from 'react-router';
import { Dialog } from '../../components/Dialog';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { useDemo } from '../../store/useDemo';
import { selectProposalById } from '../../data/selectors';
import type { OverlayState } from '../../data/types';

export function S09ProposalDialog() {
  const navigate = useNavigate();
  const activeOverlay = useDemo((s) => s.activeOverlay);
  const closeOverlay = useDemo((s) => s.closeOverlay);
  const recordProposal = useDemo((s) => s.recordProposal);
  const proposal = useDemo((s) =>
    activeOverlay?.type === 'proposal-preview'
      ? selectProposalById(s, activeOverlay.proposalId)
      : undefined
  );

  if (activeOverlay?.type !== 'proposal-preview' || !proposal) {
    return null;
  }

  const previewProposal = activeOverlay.draftPatch
    ? { ...proposal, ...activeOverlay.draftPatch }
    : proposal;

  const isRecorded = activeOverlay.step === 'recorded';
  const isClearance = previewProposal.type === 'clearance';
  const isTransfer = previewProposal.type === 'transfer';

  if (isRecorded) {
    return (
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) closeOverlay();
        }}
        eyebrow="ĐÃ GHI NHẬN"
        title="Đã ghi nhận đề xuất"
        description={
          isClearance
            ? '3 mã hàng đọng · Tuấn Fashion · Đã ghi nhận · Chờ duyệt'
            : `${previewProposal.id} · ${previewProposal.title} · Đã ghi nhận · Chờ duyệt`
        }
        footer={
          <>
            <Button
              variant="primary"
              onClick={() => {
                closeOverlay();
                navigate(
                  previewProposal.id === 'PLAN-204'
                    ? '/actions'
                    : `/actions/${previewProposal.id}`
                );
              }}
            >
              Mở theo dõi
            </Button>
            <Button variant="secondary" onClick={closeOverlay}>
              Đóng
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Đã ghi nhận · Chờ duyệt</Badge>
            <span className="text-label text-ink-muted num">{previewProposal.id}</span>
          </div>
          <p className="text-ui text-ink-muted">
            {isClearance
              ? 'Bản mô phỏng · Chưa cập nhật giá hoặc thực hiện xả hàng.'
              : 'Bản mô phỏng · Không tạo đơn mua và không thay đổi tồn kho thực tế.'}
          </p>
        </div>
      </Dialog>
    );
  }

  const previewTitle = isClearance
    ? 'Xem trước kịch bản xả hàng'
    : isTransfer
      ? 'Xem trước đề xuất chuyển kho'
      : 'Xem trước đề xuất nhập hàng';

  const previewHeadline = isClearance
    ? '3 mã hàng đọng · Tuấn Fashion · Giảm giá đề xuất 10%'
    : isTransfer
      ? `Chuyển ${previewProposal.totalUnits} hộp SER-C30 · CN Biên Hòa → CN Quận 7`
      : `SER-C30 · ${previewProposal.totalUnits} hộp · CN Biên Hòa`;

  const previewDetail = isClearance
    ? 'Số lượng 480 · Mô phỏng tác động biên lợi nhuận · Chờ người duyệt'
    : previewProposal.impactSummary;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) closeOverlay();
      }}
      eyebrow="BẢN XEM TRƯỚC · MÔ PHỎNG"
      title={previewTitle}
      description={previewHeadline}
      footer={
        <>
          <Button
            variant={isClearance ? 'accent' : 'primary'}
            onClick={() =>
              recordProposal(previewProposal.id, activeOverlay.draftPatch)
            }
          >
            {isClearance ? 'Gửi đề xuất để duyệt' : 'Ghi nhận đề xuất'}
          </Button>
          <Button variant="secondary" onClick={closeOverlay}>
            {isClearance ? 'Đóng' : 'Hủy'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-ui text-ink-muted num">{previewDetail}</p>
        <div className="rounded-[8px] border border-warn/40 bg-warn-bg px-3.5 py-2.5 text-label text-warn-ink font-medium">
          Chỉ ghi nhận đề xuất nội bộ chờ duyệt. Không tạo đơn mua, thay đổi giá hoặc điều chuyển tồn kho thực tế.
        </div>
      </div>
    </Dialog>
  );
}

export const overlays: Partial<Record<OverlayState['type'], React.ComponentType>> = {
  'proposal-preview': S09ProposalDialog,
};
