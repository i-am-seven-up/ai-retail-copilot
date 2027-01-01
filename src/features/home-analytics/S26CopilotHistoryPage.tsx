import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ShieldCheck } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import {
  selectActiveUser,
  selectActiveWorkspace,
  selectScopedCopilotThreads,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

export function S26CopilotHistoryPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const threads = selectScopedCopilotThreads(state);
  const deleteCopilotThread = state.deleteCopilotThread;

  const [filter, setFilter] = useState<'all' | 'inventory'>('all');
  const [accessOpen, setAccessOpen] = useState(false);

  if (!user.permissions.canViewFinance) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="GIỚI HẠN QUYỀN TRUY CẬP"
        title="Giới hạn quyền truy cập"
        description="Lịch sử hội thoại AI Copilot chỉ mở cho vai trò được cấp quyền phân tích kinh doanh."
        primaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    );
  }

  const visibleThreads =
    filter === 'inventory'
      ? threads.filter(
          (t) =>
            t.title.toLowerCase().includes('tồn') ||
            t.preview.toLowerCase().includes('tồn') ||
            t.preview.toLowerCase().includes('mã hàng')
        )
      : threads;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="TRỢ LÝ AI COPILOT"
        title="Lịch sử hội thoại"
        subtitle="Mở lại câu hỏi và phân tích trong phạm vi bạn có quyền xem."
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <Button variant="ghost" onClick={() => navigate('/copilot')}>
          Hội thoại hiện tại
        </Button>
        <span
          aria-current="page"
          className="inline-flex items-center justify-center h-11 px-4 rounded-[8px] border border-brand bg-surface text-ui font-medium text-brand"
        >
          Lịch sử hội thoại
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant={filter === 'inventory' ? 'primary' : 'secondary'}
          size="sm"
          aria-pressed={filter === 'inventory'}
          onClick={() => setFilter('inventory')}
        >
          Tìm nhanh: Tồn kho
        </Button>
        <Button
          variant={filter === 'all' ? 'primary' : 'secondary'}
          size="sm"
          aria-pressed={filter === 'all'}
          onClick={() => setFilter('all')}
        >
          Tất cả hội thoại
        </Button>
      </div>

      <Card padding="lg" className="space-y-4">
        <div className="text-label text-brand uppercase tracking-wide">
          HỘI THOẠI GẦN ĐÂY
        </div>

        {visibleThreads.length === 0 ? (
          <EmptyState
            kind="empty"
            title="Chưa có hội thoại nào phù hợp"
            description="Hãy đặt câu hỏi mới trong AI Copilot hoặc chuyển sang bộ lọc Tất cả hội thoại."
            primaryAction={{
              label: 'Mở AI Copilot',
              onClick: () => navigate('/copilot'),
            }}
          />
        ) : (
          <div className="space-y-3">
            {visibleThreads.map((thread) => (
              <div
                key={thread.id}
                className="rounded-[12px] border border-border bg-surface p-5 space-y-3"
              >
                <Badge
                  tone="brand"
                  pill
                  icon={<ShieldCheck className="h-3.5 w-3.5" />}
                >
                  Đã xác thực lúc {thread.updatedAt}
                </Badge>
                <h2 className="text-h2 text-ink">{thread.title}</h2>
                <p className="text-ui text-ink-muted">“{thread.preview}”</p>
                <div className="text-label text-ink-muted font-normal num">
                  03/12 · {workspace.name} · {user.name} / {user.roleLabel}
                </div>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Button
                    variant="primary"
                    onClick={() =>
                      navigate(`/copilot?thread=${encodeURIComponent(thread.id)}`)
                    }
                  >
                    Mở hội thoại
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => deleteCopilotThread(thread.id)}
                  >
                    Xóa khỏi lịch sử cá nhân
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-[12px] border border-border bg-surface p-5 space-y-2.5">
          <div className="text-label text-brand uppercase tracking-wide">
            TRƯỚC ĐÓ
          </div>
          <h3 className="text-h3 text-ink">Hội thoại không còn quyền truy cập</h3>
          <p className="text-ui text-ink-muted">
            Tiêu đề, thời gian và nội dung được ẩn vì phạm vi truy cập đã thay
            đổi.
          </p>
          <div className="pt-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAccessOpen(true)}
            >
              Xem quyền truy cập
            </Button>
          </div>
        </div>
      </Card>

      <p className="text-label text-ink-muted font-normal">
        Chỉ hiển thị hội thoại thuộc phạm vi bạn được cấp quyền.
      </p>

      <Dialog
        open={accessOpen}
        onOpenChange={setAccessOpen}
        eyebrow="PHẠM VI TRUY CẬP"
        title={`Quyền xem lịch sử của ${user.name}`}
        description={`Bạn đang truy cập dữ liệu của ${workspace.name} với vai trò ${user.roleLabel}. Các hội thoại ngoài cửa hàng này hoặc thuộc nhóm tài chính đã thu hồi quyền sẽ bị ẩn.`}
        footer={
          <Button variant="secondary" onClick={() => setAccessOpen(false)}>
            Đóng
          </Button>
        }
      />
    </div>
  );
}
