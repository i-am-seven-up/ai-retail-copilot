import { useNavigate } from 'react-router';
import { CheckSquare } from 'lucide-react';
import { useDemo } from '../../store/useDemo';
import {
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
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';

interface ActionRow {
  id: string;
  code: string;
  title: string;
  owner: string;
  due: string;
  result: string;
  tone: 'brand' | 'success' | 'warning' | 'danger' | 'neutral';
  to: string;
}

export function S12ActionsPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const activeUser = selectActiveUser(state);
  const proposals = selectScopedProposals(state);
  const tasks = selectScopedTasks(state);
  const personas = state.personas;
  const openOverlay = useDemo((s) => s.openOverlay);

  const getPersonaName = (id: string) =>
    personas.find((p) => p.id === id)?.name ?? id;

  const isHung = activeUser.id === 'hung';
  const isKhanh = activeUser.id === 'khanh';
  const isMaiOrLan = activeUser.id === 'mai' || activeUser.id === 'lan';

  const rows: ActionRow[] = [];

  if (isMaiOrLan) {
    for (const t of tasks) {
      rows.push({
        id: t.id,
        code: t.code,
        title: t.title,
        owner: getPersonaName(t.assigneeId),
        due: '08:00',
        result:
          t.status === 'waiting_evidence' ? 'Chờ bằng chứng' : 'Chưa quan sát',
        tone: t.status === 'waiting_evidence' ? 'warning' : 'neutral',
        to: `/actions/${t.code}`,
      });
    }
    if (activeUser.id === 'lan') {
      for (const p of proposals) {
        rows.push({
          id: p.id,
          code: p.id,
          title: p.title,
          owner: getPersonaName(p.createdBy),
          due: p.dueLabel ?? 'Chưa đặt',
          result: getProposalStatusLabel(p),
          tone:
            p.status === 'approved'
              ? 'success'
              : p.status === 'pending'
                ? 'brand'
                : 'neutral',
          to: `/actions/${p.id}`,
        });
      }
    }
  } else if (isKhanh) {
    for (const t of tasks) {
      rows.push({
        id: t.id,
        code: t.code,
        title: t.title,
        owner: getPersonaName(t.assigneeId),
        due: '08:00',
        result:
          t.status === 'waiting_evidence' ? 'Chờ bằng chứng' : 'Chưa quan sát',
        tone: t.status === 'waiting_evidence' ? 'warning' : 'neutral',
        to: `/actions/${t.code}`,
      });
    }
    for (const p of proposals) {
      rows.push({
        id: p.id,
        code: p.id,
        title: p.title,
        owner: getPersonaName(p.createdBy),
        due: p.dueLabel ? p.dueLabel.split(' · ')[0] : 'Chưa đặt',
        result: getProposalStatusLabel(p),
        tone:
          p.status === 'approved'
            ? 'success'
            : p.status === 'pending'
              ? 'brand'
              : p.status === 'returned'
                ? 'danger'
                : 'neutral',
        to: `/actions/${p.id}`,
      });
    }
  } else {
    for (const p of proposals) {
      rows.push({
        id: p.id,
        code: p.id,
        title: p.title,
        owner: getPersonaName(p.createdBy),
        due: p.dueLabel ? p.dueLabel.split(' · ')[0] : 'Chưa đặt',
        result:
          p.status === 'draft' && isHung
            ? 'Chờ duyệt'
            : getProposalStatusLabel(p),
        tone:
          p.status === 'approved'
            ? 'success'
            : p.status === 'pending'
              ? 'brand'
              : p.status === 'returned'
                ? 'danger'
                : 'neutral',
        to: isHung && p.id === 'PLAN-203' ? '/tasks' : `/actions/${p.id}`,
      });
    }
  }

  // Determine highlight card content matching design-ref
  const primaryTask = tasks[0];
  const hungPrimaryProposal =
    proposals.find((p) => p.id === 'PLAN-202' && p.status === 'pending') ??
    proposals.find((p) => p.id === 'PLAN-201') ??
    proposals[0];
  const tuanPrimaryProposal = proposals[0];

  const columns: DataTableColumn<ActionRow>[] = [
    {
      key: 'code',
      header: 'Mã',
      render: (row) => (
        <span className="font-semibold text-brand num">{row.code}</span>
      ),
    },
    {
      key: 'owner',
      header: 'Người phụ trách',
      render: (row) => <span className="text-ink">{row.owner}</span>,
    },
    {
      key: 'due',
      header: 'Hạn kiểm tra',
      render: (row) => <span className="text-ink num">{row.due}</span>,
    },
    {
      key: 'result',
      header: 'Kết quả',
      render: (row) => <Badge tone={row.tone}>{row.result}</Badge>,
    },
  ];

  const renderHighlightCard = () => {
    if ((isMaiOrLan || isKhanh) && primaryTask) {
      const waiting = primaryTask.status === 'waiting_evidence';
      return (
        <Card padding="lg">
          <div className="space-y-2">
            <h2 className="text-h2 text-brand">
              {waiting
                ? 'Chưa có kết quả quan sát'
                : `${getTaskStatusLabel(primaryTask)} · ${primaryTask.code}`}
            </h2>
            <p className="text-h3 text-ink">
              {waiting
                ? `${primaryTask.code} · Người phụ trách đã xác nhận hoàn tất`
                : `${primaryTask.title} · ${getPersonaName(primaryTask.assigneeId)} · ${primaryTask.branchLabel}`}
            </p>
            <p className="text-ui text-ink-muted">
              {waiting
                ? 'Nguồn bán hàng đang chờ cập nhật · Lần kiểm tra kế tiếp 08:00.'
                : 'Mục tiêu và kết quả quan sát được theo dõi riêng. Chưa xác nhận hoàn tất.'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Button
                variant="ghost"
                className="bg-subtle text-ink hover:bg-brand-tint hover:text-brand"
                onClick={() => navigate(`/actions/${primaryTask.code}`)}
              >
                Xem chi tiết
              </Button>
              {waiting && (
                <Button
                  variant="secondary"
                  onClick={() =>
                    openOverlay({
                      type: 'evidence',
                      evidenceId: primaryTask.evidenceId,
                    })
                  }
                >
                  Xem nguồn theo dõi
                </Button>
              )}
            </div>
          </div>
        </Card>
      );
    }

    const prop = isHung ? hungPrimaryProposal : tuanPrimaryProposal;
    if (!prop) {
      return (
        <EmptyState
          kind="empty"
          title="Chưa có hành động"
          description="Không có mục nào trong phạm vi hiện tại. Có thể xem rủi ro và quyết định có cần đề xuất hay không."
          primaryAction={{
            label: 'Xem bản tin',
            onClick: () =>
              activeUser.id === 'tuan'
                ? navigate('/briefing')
                : openOverlay({ type: 'info-modal', preset: 'no-sample-generic' }),
          }}
        />
      );
    }

    const headlinePrefix =
      prop.status === 'pending'
        ? 'Đã ghi nhận'
        : getProposalStatusLabel(prop);

    return (
      <Card padding="lg">
        <div className="space-y-2">
          <h2 className="text-h2 text-brand">
            {headlinePrefix} · {prop.id}
          </h2>
          <p className="text-h3 text-ink">
            {prop.id === 'PLAN-204'
              ? 'Xả 3 mã hàng đọng · 480 cái · Tuấn Fashion'
              : `${prop.title} · ${prop.branchLabel}`}
          </p>
          <p className="text-ui text-ink-muted">
            Mục tiêu và kết quả quan sát được theo dõi riêng. Chưa xác nhận hoàn tất.
          </p>
          <div className="pt-2">
            <Button
              variant="ghost"
              className="bg-subtle text-ink hover:bg-brand-tint hover:text-brand"
              onClick={() => navigate(`/actions/${prop.id}`)}
            >
              Xem chi tiết
            </Button>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Theo dõi hành động"
        actions={
          isHung || isKhanh || isMaiOrLan ? (
            <Button
              variant="secondary"
              iconLeft={<CheckSquare className="h-4 w-4" />}
              onClick={() => navigate('/tasks')}
            >
              Việc của tôi & Chờ duyệt
            </Button>
          ) : undefined
        }
      />

      {renderHighlightCard()}

      {rows.length > 0 && (
        <Card title="Mục tiêu và kết quả">
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            onRowClick={(row) => navigate(row.to)}
          />
        </Card>
      )}
    </div>
  );
}
