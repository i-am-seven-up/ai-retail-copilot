import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useDemo } from '../../store/useDemo';
import {
  canApproveProposal,
  getProposalStatusLabel,
  getTaskStatusLabel,
  selectActiveUser,
  selectScopedProposals,
  selectScopedTasks,
} from '../../data/selectors';
import { PageHeader } from '../../components/PageHeader';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { EmptyState } from '../../components/EmptyState';

export function S30TasksPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const activeUser = selectActiveUser(state);
  const tasks = selectScopedTasks(state);
  const proposals = selectScopedProposals(state);
  const personas = state.personas;
  const openOverlay = useDemo((s) => s.openOverlay);

  const [tab, setTab] = useState<'mine' | 'approvals' | 'done'>('mine');

  const getPersonaName = (id: string) =>
    personas.find((p) => p.id === id)?.name ?? id;

  // Hưng view (135-11611)
  if (activeUser.id === 'hung') {
    const approvable = proposals.filter(
      (p) => p.designatedApprover === 'hung' || canApproveProposal(activeUser, p)
    );
    const plan203 = approvable[0];

    return (
      <div className="space-y-6">
        <PageHeader
          title="Việc của tôi & Chờ duyệt"
          subtitle="Chờ duyệt · Hưng · Điều hành Hưng Beauty"
        />

        {plan203 ? (
          <Card padding="lg">
            <div className="space-y-3">
              <h2 className="text-h3 text-sidebar">
                Đề xuất trong phạm vi được cấp quyền
              </h2>
              <p className="text-ui font-medium text-ink">
                Combo Kem chống nắng + Tẩy trang Micellar 400ml · Toàn chuỗi
              </p>
              <div className="text-ui font-semibold text-sidebar">
                {plan203.id} · {plan203.typeLabel}
              </div>
              <div>
                <Badge
                  tone={
                    plan203.status === 'approved'
                      ? 'success'
                      : plan203.status === 'returned'
                        ? 'danger'
                        : 'warning'
                  }
                >
                  {getProposalStatusLabel(plan203)}
                </Badge>
              </div>
              <p className="text-ui text-ink-muted num">
                Người đề xuất: {getPersonaName(plan203.createdBy)}  |  Phụ trách duyệt: {plan203.designatedApprover ? getPersonaName(plan203.designatedApprover) : 'Chưa chỉ định'}  |  Hạn xem xét mẫu: {plan203.dueLabel ?? 'Chưa đặt'}
              </p>
              <div className="pt-1">
                <Button
                  variant="primary"
                  onClick={() => navigate(`/actions/${plan203.id}`)}
                >
                  Mở đề xuất
                </Button>
              </div>
            </div>
          </Card>
        ) : (
          <EmptyState
            kind="empty"
            title="Không có đề xuất chờ duyệt"
            description="Hiện không có đề xuất nào từ các điều phối viên cần bạn xem xét."
          />
        )}

        <div>
          <Button
            variant="ghost"
            className="bg-subtle text-brand hover:bg-brand-tint"
            onClick={() => navigate('/home')}
          >
            Về trang chủ Hưng
          </Button>
        </div>

        <p className="text-label text-ink-muted font-normal">
          Phê duyệt trong mẫu không tạo giao dịch. Nhân viên cửa hàng không có quyền phê duyệt từ danh sách việc của họ.
        </p>
      </div>
    );
  }

  // Mai / Lan / Khánh / Tuấn view (135-7074 layout)
  const myPendingTasks = tasks.filter(
    (t) => t.assigneeId === activeUser.id && t.status === 'ready'
  );
  const doneTasks = tasks.filter(
    (t) => t.assigneeId === activeUser.id && t.status !== 'ready'
  );
  const allAssignedTasks = tasks.filter((t) => t.assigneeId === activeUser.id);
  const approvableProposals = proposals.filter((p) =>
    canApproveProposal(activeUser, p)
  );

  const visibleTasks =
    tab === 'mine'
      ? myPendingTasks.length > 0
        ? myPendingTasks
        : allAssignedTasks
      : tab === 'done'
        ? doneTasks
        : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`CÔNG VIỆC / ${state.activeWorkspaceId === 'ws-binh-an' ? 'MẸ & BÉ BÌNH AN' : state.activeWorkspaceId === 'ws-hung' ? 'HƯNG BEAUTY' : 'TUẤN FASHION'}`}
        title="Việc của tôi & Chờ duyệt"
        subtitle="Xử lý việc được giao trong phạm vi cửa hàng; quyền duyệt được kiểm tra riêng."
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={tab === 'mine' ? 'primary' : 'secondary'}
          aria-pressed={tab === 'mine'}
          onClick={() => setTab('mine')}
        >
          Việc của tôi · {myPendingTasks.length}
        </Button>
        <Button
          variant={tab === 'approvals' ? 'primary' : 'secondary'}
          aria-pressed={tab === 'approvals'}
          onClick={() => setTab('approvals')}
        >
          Chờ duyệt{approvableProposals.length > 0 ? ` · ${approvableProposals.length}` : ''}
        </Button>
        <Button
          variant={tab === 'done' ? 'primary' : 'secondary'}
          aria-pressed={tab === 'done'}
          onClick={() => setTab('done')}
        >
          Đã xử lý{doneTasks.length > 0 ? ` · ${doneTasks.length}` : ''}
        </Button>
      </div>

      {tab === 'approvals' ? (
        approvableProposals.length > 0 ? (
          <div className="space-y-3">
            {approvableProposals.map((p) => (
              <Card key={p.id} padding="md">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-h3 text-ink">
                      {p.id} · {p.title}
                    </div>
                    <p className="text-ui text-ink-muted">
                      Người đề xuất: {getPersonaName(p.createdBy)} · {p.branchLabel}
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    onClick={() => navigate(`/actions/${p.id}`)}
                  >
                    Mở đề xuất
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            kind="no-permission"
            title="Không có đề xuất tài chính trong quyền duyệt"
            description={
              activeUser.permissions.canApprove
                ? 'Hiện chưa có đề xuất nào từ thành viên khác đang chờ bạn duyệt.'
                : 'Quản lý cửa hàng không có quyền duyệt đề xuất tài chính. Các công việc kiểm đếm được theo dõi tại mục Việc của tôi.'
            }
            primaryAction={{
              label: 'Về Việc của tôi',
              onClick: () => setTab('mine'),
            }}
          />
        )
      ) : (
        <Card
          title={`Việc được giao cho ${activeUser.name}`}
          subtitle={
            visibleTasks.length > 0
              ? `${visibleTasks.length} việc đang theo dõi trong phạm vi cửa hàng`
              : 'Chưa có việc nào trong mục này'
          }
        >
          {visibleTasks.length === 0 ? (
            <p className="text-ui text-ink-muted py-2">
              {tab === 'done'
                ? 'Chưa có việc kiểm đếm nào được xác nhận hoàn tất trong ca.'
                : 'Hiện không có công việc nào được giao.'}
            </p>
          ) : (
            <div className="divide-y divide-border/70">
              <div className="grid grid-cols-12 gap-3 pb-2 text-label text-ink-muted">
                <div className="col-span-5">Công việc</div>
                <div className="col-span-2">Người phụ trách</div>
                <div className="col-span-1">Hạn</div>
                <div className="col-span-2">Trạng thái</div>
                <div className="col-span-2 text-right">Thao tác</div>
              </div>
              {visibleTasks.map((t) => (
                <div
                  key={t.id}
                  className="grid grid-cols-12 gap-3 py-3.5 items-center"
                >
                  <div className="col-span-5 min-w-0">
                    <div className="text-h3 text-ink truncate">{t.title}</div>
                    <div className="text-ui text-ink-muted truncate num">
                      {t.code} · {t.branchLabel} · Ưu tiên thường
                    </div>
                  </div>
                  <div className="col-span-2 text-ui text-ink">
                    {getPersonaName(t.assigneeId)}
                  </div>
                  <div className="col-span-1 text-ui text-ink num">08:00</div>
                  <div className="col-span-2">
                    <Badge
                      tone={t.status === 'ready' ? 'warning' : 'brand'}
                    >
                      {getTaskStatusLabel(t)}
                    </Badge>
                  </div>
                  <div className="col-span-2 flex justify-end">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate(`/actions/${t.code}`)}
                    >
                      Xem việc
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card padding="md">
          <div className="space-y-2.5">
            <h3 className="text-h3 text-ink">Cần kiểm tra tại cửa hàng</h3>
            <p className="text-ui text-ink-muted">
              {tasks[0]
                ? `${tasks[0].skuCode} · đối chiếu mốc tồn khả dụng ${tasks[0].expectedQty} ${tasks[0].unit} trên KiotViet lúc 08:00.`
                : 'Đối chiếu số tồn khả dụng thực tế trên kệ với KiotViet.'}
            </p>
            <div>
              <Button
                variant="secondary"
                onClick={() =>
                  openOverlay({
                    type: 'evidence',
                    evidenceId:
                      tasks[0]?.evidenceId ??
                      (activeUser.workspaceId === 'ws-binh-an'
                        ? 'ev-binhan-suabot'
                        : 'ev-hung-serc30'),
                  })
                }
              >
                Xem bằng chứng nguồn
              </Button>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <div className="space-y-2.5">
            <h3 className="text-h3 text-ink">Duyệt trong phạm vi quyền hạn</h3>
            <p className="text-ui text-ink-muted">
              Việc kiểm đếm có thể xác nhận hoàn tất. Việc duyệt đề xuất tài chính cần người có thẩm quyền.
            </p>
            <div>
              <Button
                variant="secondary"
                onClick={() => setTab('approvals')}
              >
                Xem quyền duyệt
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <div className="rounded-[12px] border border-warn/40 bg-warn-bg px-5 py-4 space-y-1">
        <div className="text-h3 text-warn-ink">Phân biệt trạng thái</div>
        <p className="text-ui text-ink-muted">
          Đã phân công không có nghĩa là đã hoàn tất. Kết quả thực tế chỉ xuất hiện khi có bằng chứng đối chiếu.
        </p>
      </div>
    </div>
  );
}
