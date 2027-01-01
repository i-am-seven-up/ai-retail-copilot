import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useDemo } from '../../store/useDemo';
import {
  canApproveProposal,
  getProposalStatusLabel,
  getTaskStatusLabel,
  selectActionByParam,
  selectActiveUser,
  selectProposalById,
} from '../../data/selectors';
import { PageHeader } from '../../components/PageHeader';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { Timeline } from '../../components/Timeline';
import { EmptyState } from '../../components/EmptyState';
import { Dialog } from '../../components/Dialog';
import { FormField } from '../../components/FormField';

export function S29ActionDetailPage() {
  const navigate = useNavigate();
  const { id = '' } = useParams<{ id: string }>();
  const state = useDemo();
  const activeUser = selectActiveUser(state);
  const proposal = selectProposalById(state, id);
  const task = selectActionByParam(state, id);
  const personas = state.personas;

  const openOverlay = useDemo((s) => s.openOverlay);
  const openProposalPreview = useDemo((s) => s.openProposalPreview);
  const decideProposal = useDemo((s) => s.decideProposal);
  const acknowledgeTask = useDemo((s) => s.acknowledgeTask);
  const confirmStockCount = useDemo((s) => s.confirmStockCount);

  const [decisionOpen, setDecisionOpen] = useState(false);
  const [countModalOpen, setCountModalOpen] = useState(false);
  const [acceptModalOpen, setAcceptModalOpen] = useState(false);
  const [countedInput, setCountedInput] = useState<string>('');

  const getPersonaName = (roleId: string) =>
    personas.find((p) => p.id === roleId)?.name ?? roleId;

  if (!proposal && !task) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Chi tiết việc đã giao"
          backAction={{ label: 'Về theo dõi hành động', to: '/actions' }}
        />
        <EmptyState
          kind="empty"
          title="Không tìm thấy đề xuất hoặc công việc"
          description="Mã mục này không thuộc không gian làm việc hiện tại."
          primaryAction={{
            label: 'Về theo dõi hành động',
            onClick: () => navigate('/actions'),
          }}
        />
      </div>
    );
  }

  // MODE A: Proposal detail (PLAN-201, PLAN-202, PLAN-203, PLAN-204)
  if (proposal) {
    if (!activeUser.permissions.canViewFinance) {
      return (
        <EmptyState
          kind="no-permission"
          eyebrow="GIỚI HẠN QUYỀN TRUY CẬP"
          title="Giới hạn quyền truy cập"
          description="Vai trò hiện tại không có quyền xem chi tiết đề xuất tài chính."
          primaryAction={{
            label: 'Về Hôm nay',
            onClick: () => navigate('/home'),
          }}
        />
      );
    }

    const canApprove = canApproveProposal(activeUser, proposal);
    const isCreator = proposal.createdBy === activeUser.id;
    const creatorName = getPersonaName(proposal.createdBy);
    const approverText = proposal.designatedApprover
      ? `Phụ trách duyệt: ${getPersonaName(proposal.designatedApprover)}`
      : 'Người duyệt: chưa chỉ định';

    const displayHeadline =
      proposal.id === 'PLAN-201'
        ? `SER-C30 · ${proposal.totalUnits} hộp · CN Biên Hòa`
        : proposal.id === 'PLAN-202'
          ? `Chuyển ${proposal.totalUnits} hộp SER-C30 · CN Biên Hòa → CN Quận 7`
          : proposal.id === 'PLAN-203'
            ? 'Combo Kem chống nắng + Tẩy trang Micellar 400ml · Toàn chuỗi'
            : '3 mã hàng đọng · 480 cái · Tuấn Fashion';

    const impactText =
      proposal.id === 'PLAN-204'
        ? 'Giảm giá đề xuất: 10% · Vốn đang đọng: 62,4 tr ₫.'
        : proposal.id === 'PLAN-203'
          ? 'Tồn tẩy trang: 480 cái · Vốn đọng 62,4 tr ₫ · Dự kiến AOV +18%.'
          : proposal.impactSummary;

    const statusTone =
      proposal.status === 'approved'
        ? 'success'
        : proposal.status === 'returned'
          ? 'danger'
          : proposal.status === 'pending'
            ? 'brand'
            : 'neutral';

    return (
      <div className="space-y-6">
        <PageHeader
          title="Chi tiết việc đã giao"
          subtitle={`${proposal.id} · ${proposal.typeLabel}`}
        />

        <Card padding="lg">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={statusTone}>{getProposalStatusLabel(proposal)}</Badge>
              <Badge tone="neutral">Thực hiện: Chưa thực hiện</Badge>
            </div>
            <h2 className="text-h2 text-sidebar">{displayHeadline}</h2>
            <p className="text-ui text-ink-muted num">
              {creatorName} · Người tạo đề xuất | {approverText} | Phiên bản v1
            </p>
          </div>
        </Card>

        <Card title="Tác động và bằng chứng">
          <div className="space-y-2">
            <p className="text-ui font-medium text-ink num">{impactText}</p>
            <p className="text-ui text-ink-muted">
              Quan sát thực tế: chưa có. Chưa ghi nhận thực hiện hay hoàn thành.
            </p>
          </div>
        </Card>

        <Card title="Dòng thời gian">
          <div className="space-y-4">
            <Timeline
              items={proposal.history.map((h) => ({
                id: h.id,
                time: h.time,
                actor: h.actor,
                title: h.action,
                detail: h.note,
                tone: 'brand',
              }))}
            />
            {proposal.decidedBy === null && (
              <p className="text-ui text-ink-muted">Chưa có quyết định duyệt</p>
            )}
          </div>
        </Card>

        <div className="flex flex-wrap items-center gap-3">
          {canApprove && (
            <Button variant="primary" onClick={() => setDecisionOpen(true)}>
              Duyệt đề xuất
            </Button>
          )}

          {isCreator && proposal.id !== 'PLAN-203' && (
            <Button
              variant="primary"
              onClick={() => {
                if (proposal.id === 'PLAN-204') {
                  openProposalPreview('PLAN-204');
                } else {
                  navigate(
                    proposal.type === 'transfer'
                      ? '/inventory/transfers'
                      : '/inventory/replenish'
                  );
                }
              }}
            >
              Điều chỉnh đề xuất
            </Button>
          )}

          {proposal.id === 'PLAN-204' && (
            <>
              <Button
                variant="secondary"
                onClick={() =>
                  openOverlay({ type: 'evidence', evidenceId: 'ev-tuan-stock' })
                }
              >
                Xem bằng chứng tồn kho
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate('/inventory')}
              >
                Nguồn dữ liệu đã xác thực
              </Button>
            </>
          )}

          {(proposal.id === 'PLAN-201' || proposal.id === 'PLAN-202') && (
            <Button
              variant="secondary"
              onClick={() =>
                openOverlay({ type: 'evidence', evidenceId: 'ev-hung-serc30' })
              }
            >
              Nguồn tồn tại Biên Hòa
            </Button>
          )}

          {proposal.id === 'PLAN-203' && (
            <Button
              variant="secondary"
              onClick={() =>
                openOverlay({ type: 'evidence', evidenceId: 'ev-hung-micellar' })
              }
            >
              Nguồn tồn kho
            </Button>
          )}

          <Button
            variant="ghost"
            className="bg-subtle text-brand hover:bg-brand-tint"
            onClick={() => navigate('/actions')}
          >
            Về theo dõi hành động
          </Button>
        </div>

        <p className="text-label text-ink-muted font-normal">
          Không có đơn mua, thay đổi giá hay chuyển kho thực tế. Chỉ một bản ghi minh họa trong phiên.
        </p>

        <Dialog
          open={decisionOpen}
          onOpenChange={setDecisionOpen}
          title="Quyết định duyệt đề xuất"
          description={`${proposal.id} · ${displayHeadline}`}
          footer={
            <>
              <Button
                variant="primary"
                onClick={() => {
                  decideProposal(proposal.id, 'approved');
                  setDecisionOpen(false);
                }}
              >
                Duyệt đề xuất
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  decideProposal(proposal.id, 'returned');
                  setDecisionOpen(false);
                }}
              >
                Trả về chỉnh sửa
              </Button>
              <Button
                variant="ghost"
                onClick={() => setDecisionOpen(false)}
              >
                Hủy
              </Button>
            </>
          }
        >
          <p className="text-ui text-ink-muted">
            {activeUser.name} · Có quyền duyệt trong phạm vi mẫu. Quyết định chỉ thay đổi bản ghi đề xuất nội bộ và giữ nguyên trạng thái chưa thực hiện.
          </p>
        </Dialog>
      </div>
    );
  }

  // MODE B: Stock-count task detail (ACT-104 for Mai & Khánh)
  const currentTask = task!;
  const assigneeName = getPersonaName(currentTask.assigneeId);
  const isWaitingEvidence = currentTask.status === 'waiting_evidence';
  const isAcknowledged =
    Boolean(currentTask.acknowledgedAt) ||
    currentTask.history.some((h) => h.action.includes('nhận việc'));
  const isKhanh = activeUser.id === 'khanh';

  const timelineItems = [
    {
      id: 'step-1',
      time: '07:45',
      title: '01 · Đã phân công',
      detail: `${assigneeName} được giao đối chiếu số tồn tại ${currentTask.branchLabel}.`,
      tone: 'brand' as const,
    },
    {
      id: 'step-2',
      time:
        isAcknowledged || isWaitingEvidence
          ? (currentTask.acknowledgedAt ?? '08:15')
          : 'Chờ',
      title:
        isAcknowledged || isWaitingEvidence
          ? '02 · Đã nhận việc'
          : '02 · Chờ xác nhận đã nhận',
      detail:
        isAcknowledged || isWaitingEvidence
          ? `${currentTask.acknowledgedBy ?? assigneeName} đã nhận phạm vi và yêu cầu kiểm đếm.`
          : `Chưa có bản ghi xác nhận của ${assigneeName}.`,
      tone:
        isAcknowledged || isWaitingEvidence
          ? ('brand' as const)
          : ('neutral' as const),
    },
    {
      id: 'step-3',
      time: isWaitingEvidence ? '08:15' : 'Chờ',
      title: isWaitingEvidence ? '03 · Đã xác nhận hoàn tất' : '03 · Chờ hoàn tất',
      detail: isWaitingEvidence
        ? 'Mô phỏng xác nhận của người phụ trách. Số liệu quan sát chưa có.'
        : 'Chưa ghi nhận hoàn tất hoặc kết quả quan sát.',
      tone: isWaitingEvidence ? ('warning' as const) : ('neutral' as const),
    },
  ];

  const handleConfirmCount = () => {
    const parsed = Number(countedInput || currentTask.expectedQty);
    const validQty =
      Number.isFinite(parsed) && parsed >= 0 ? parsed : currentTask.expectedQty;
    confirmStockCount(currentTask.id, validQty);
    setCountModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`THEO DÕI HÀNH ĐỘNG / ${currentTask.code}`}
        title="Chi tiết việc đã giao"
        subtitle={`${currentTask.title} · ${currentTask.branchLabel}`}
      />

      {isWaitingEvidence && (
        <div
          role="status"
          className="rounded-[12px] border border-warn/40 bg-warn-bg px-5 py-4 space-y-1"
        >
          <div className="text-h3 text-warn-ink">
            Hoàn tất thao tác, chưa có kết quả quan sát
          </div>
          <p className="text-ui text-ink-muted">
            {assigneeName} đã xác nhận hoàn tất kiểm đếm trong mô phỏng. Chưa có số đếm độc lập hoặc dữ liệu cập nhật để đối chiếu.
          </p>
        </div>
      )}

      <Card padding="lg">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-h2 text-ink">{currentTask.title}</h2>
            <Badge tone="warning">{getTaskStatusLabel(currentTask)}</Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-1">
            <div>
              <div className="text-label text-ink-muted">Mã hành động</div>
              <div className="text-ui font-medium text-ink num">
                {currentTask.code}
              </div>
            </div>
            <div>
              <div className="text-label text-ink-muted">Người phụ trách</div>
              <div className="text-ui font-medium text-ink">{assigneeName}</div>
            </div>
            <div>
              <div className="text-label text-ink-muted">Hạn kiểm tra</div>
              <div className="text-ui font-medium text-ink num">08:00</div>
            </div>
            <div>
              <div className="text-label text-ink-muted">Phiên bản</div>
              <div className="text-ui font-medium text-ink">v1 · Giao việc</div>
            </div>
            <div>
              <div className="text-label text-ink-muted">Đầu mối theo dõi</div>
              <div className="text-ui font-medium text-ink">
                {currentTask.assignedByLabel}
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-4">
          <Card title="Mục tiêu và kết quả quan sát">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="text-label text-ink-muted">Kỳ vọng kiểm đếm</div>
                <div className="text-h3 text-ink num">
                  {currentTask.expectedQty} {currentTask.unit}
                </div>
                <p className="text-ui text-ink-muted">
                  Mốc đối chiếu, không phải số đếm thực tế.
                </p>
              </div>
              <div className="space-y-1">
                <div className="text-label text-ink-muted">Kết quả thực tế</div>
                <div className="text-h3 text-ink num">
                  {isWaitingEvidence && currentTask.countedQty !== null
                    ? `${currentTask.countedQty} ${currentTask.unit} · Chưa đối chiếu`
                    : 'Chưa quan sát'}
                </div>
                <p className="text-ui text-ink-muted">
                  {isWaitingEvidence
                    ? 'Đã ghi nhận xác nhận kiểm đếm mô phỏng.'
                    : 'Chưa có bản ghi kiểm đếm tại cửa hàng.'}
                </p>
              </div>
            </div>
          </Card>

          <Card title="Bằng chứng tham chiếu">
            <div className="space-y-3">
              <div className="text-ui font-medium text-ink">
                KiotViet · {currentTask.branchLabel} · {currentTask.skuCode}
              </div>
              <p className="text-ui text-ink-muted num">
                08:00 · tồn khả dụng {currentTask.expectedQty} {currentTask.unit} · dữ liệu mẫu. Không thay thế kiểm đếm tại cửa hàng.
              </p>
              <div>
                <Button
                  variant="secondary"
                  onClick={() =>
                    openOverlay({
                      type: 'evidence',
                      evidenceId: currentTask.evidenceId,
                    })
                  }
                >
                  Xem bằng chứng nguồn
                </Button>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Dòng thời gian">
            <Timeline items={timelineItems} />
          </Card>

          <Card tone="brand" padding="md">
            <div className="space-y-1.5">
              <h3 className="text-h3 text-brand">Phạm vi thao tác</h3>
              <p className="text-ui text-ink-muted">
                {assigneeName} có thể xác nhận kiểm đếm trong phạm vi được giao. Duyệt tài chính không thuộc quyền này.
              </p>
              <p className="text-ui text-ink-muted">
                Duyệt tài chính: không áp dụng cho công việc này.
              </p>
            </div>
          </Card>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => navigate('/actions')}>
          Về theo dõi hành động
        </Button>

        {!isWaitingEvidence ? (
          <>
            <Button
              variant="secondary"
              onClick={() =>
                openOverlay({ type: 'info-modal', preset: 'no-sample-generic' })
              }
            >
              Yêu cầu điều chỉnh
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setCountedInput(String(currentTask.expectedQty));
                setCountModalOpen(true);
              }}
            >
              Xác nhận kiểm đếm
            </Button>
            {!isAcknowledged && activeUser.id === currentTask.assigneeId && (
              <Button
                variant="secondary"
                onClick={() => setAcceptModalOpen(true)}
              >
                Nhận việc
              </Button>
            )}
          </>
        ) : (
          <>
            <Button
              variant="primary"
              onClick={() => navigate('/settings/health')}
            >
              Kiểm tra tình trạng nguồn
            </Button>
            <Button
              variant="ghost"
              className="bg-subtle text-brand hover:bg-brand-tint"
              onClick={() => navigate(isKhanh ? '/home' : '/tasks')}
            >
              {isKhanh ? 'Về Hôm nay' : 'Về việc của tôi'}
            </Button>
          </>
        )}
      </div>

      <Dialog
        open={countModalOpen}
        onOpenChange={setCountModalOpen}
        title="Xác nhận hoàn tất kiểm đếm?"
        description={`Tôi đã kiểm đếm ${currentTask.skuCode} tại ${currentTask.branchLabel}. Thao tác này chỉ ghi nhận xác nhận của tôi trong mô phỏng, không cập nhật tồn kho và không xác minh số đếm.`}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setCountModalOpen(false)}
            >
              Hủy
            </Button>
            <Button variant="primary" onClick={handleConfirmCount}>
              Tôi đã kiểm đếm
            </Button>
          </>
        }
      >
        <FormField
          label={`Số lượng thực tế trên kệ (${currentTask.unit})`}
          htmlFor="counted-qty-input"
          hint={`Mốc hệ thống: ${currentTask.expectedQty} ${currentTask.unit}`}
        >
          <input
            id="counted-qty-input"
            type="number"
            min={0}
            value={countedInput}
            onChange={(e) => setCountedInput(e.target.value)}
            className="h-11 w-full rounded-[8px] border border-border bg-surface px-3 text-ui text-ink num focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
        </FormField>
      </Dialog>

      <Dialog
        open={acceptModalOpen}
        onOpenChange={setAcceptModalOpen}
        eyebrow={`${currentTask.code} · ${currentTask.branchLabel.toUpperCase()}`}
        title="Xác nhận đã nhận việc"
        description={`${activeUser.name} xác nhận đã nhận việc ${currentTask.title.toLowerCase()}. Việc vẫn chưa hoàn tất và chưa có số đếm thực tế.`}
        footer={
          <>
            <Button
              variant="primary"
              onClick={() => {
                acknowledgeTask(currentTask.id);
                setAcceptModalOpen(false);
              }}
            >
              Xác nhận nhận việc
            </Button>
            <Button
              variant="secondary"
              onClick={() => setAcceptModalOpen(false)}
            >
              Hủy
            </Button>
          </>
        }
      />
    </div>
  );
}
