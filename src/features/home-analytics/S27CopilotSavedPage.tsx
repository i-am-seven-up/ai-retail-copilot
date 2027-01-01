import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import {
  selectActiveUser,
  selectActiveWorkspace,
  selectScopedSavedInsights,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

type SavedFilter = 'all' | 'q7' | 'copilot' | 'branch';

export function S27CopilotSavedPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const insights = selectScopedSavedInsights(state);
  const toggleSavedInsight = state.toggleSavedInsight;
  const pushToast = state.pushToast;

  const [filter, setFilter] = useState<SavedFilter>('all');
  const [accessOpen, setAccessOpen] = useState(false);

  if (!user.permissions.canViewFinance) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="GIỚI HẠN QUYỀN TRUY CẬP"
        title="Giới hạn quyền truy cập"
        description="Thông tin đã lưu chỉ mở cho vai trò có quyền xem phân tích và chỉ số kinh doanh."
        primaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    );
  }

  const filtered = insights.filter((item) => {
    if (filter === 'all') return true;
    const hay = `${item.title} ${item.summary}`.toLowerCase();
    if (filter === 'q7') return hay.includes('quận 7') || hay.includes('biên hòa');
    if (filter === 'copilot') return hay.includes('ai copilot') || item.originTo === '/copilot';
    if (filter === 'branch') return hay.includes('quận 7') || hay.includes('chi nhánh');
    return true;
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI & PHÂN TÍCH"
        title="Thông tin đã lưu"
        subtitle="Tìm lại phát hiện, đối chiếu ảnh chụp tại thời điểm lưu với dữ liệu gốc."
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant={filter === 'q7' ? 'primary' : 'secondary'}
          size="sm"
          aria-pressed={filter === 'q7'}
          onClick={() => setFilter('q7')}
        >
          {workspace.id === 'ws-hung' ? 'Tìm nhanh: Biên Hòa' : 'Tìm nhanh: Quận 7'}
        </Button>
        <Button
          variant={filter === 'all' ? 'primary' : 'secondary'}
          size="sm"
          aria-pressed={filter === 'all'}
          onClick={() => setFilter('all')}
        >
          Tất cả
        </Button>
        <Button
          variant={filter === 'copilot' ? 'primary' : 'secondary'}
          size="sm"
          aria-pressed={filter === 'copilot'}
          onClick={() => setFilter('copilot')}
        >
          Từ AI Copilot
        </Button>
        <Button
          variant={filter === 'branch' ? 'primary' : 'secondary'}
          size="sm"
          aria-pressed={filter === 'branch'}
          onClick={() => setFilter('branch')}
        >
          {workspace.id === 'ws-hung' ? 'Chi nhánh trọng điểm' : 'Cửa hàng Quận 7'}
        </Button>
      </div>

      <div className="rounded-[12px] border border-brand/25 bg-brand-faint px-5 py-4 space-y-1">
        <div className="text-label text-brand uppercase tracking-wide">
          ẢNH CHỤP ĐÃ LƯU
        </div>
        <p className="text-ui text-brand">
          Số liệu dưới đây thuộc kỳ đã lưu, không phải số liệu hiện tại. Mở nguồn
          gốc trước khi quyết định.
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          kind="empty"
          title="Chưa có thông tin đã lưu phù hợp"
          description="Bạn có thể lưu câu trả lời từ AI Copilot hoặc chuyển sang bộ lọc Tất cả."
          primaryAction={{
            label: 'Xem tất cả',
            onClick: () => setFilter('all'),
          }}
        />
      ) : (
        <Card padding="none" className="divide-y divide-border overflow-hidden">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="px-5 py-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <h2 className="text-h3 text-ink">{item.title}</h2>
                <p className="text-label text-ink-muted font-normal num">
                  {item.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <div className="text-right min-w-[84px]">
                  <div className="text-ui font-semibold text-brand num">
                    {item.valueLabel}
                  </div>
                  <div className="text-label text-ink-muted font-normal">
                    {item.sourceLabel}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(item.originTo)}
                  >
                    Mở gốc
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      pushToast(
                        `Đã đối chiếu "${item.title}" với dữ liệu gốc lúc 08:15`,
                        'brand'
                      )
                    }
                  >
                    Làm mới
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleSavedInsight(item.id)}
                  >
                    Bỏ lưu
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </Card>
      )}

      <div className="space-y-2 pt-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setAccessOpen(true)}
        >
          Kiểm tra quyền truy cập
        </Button>
        <p className="text-label text-ink-muted font-normal">
          Bỏ lưu chỉ xóa dấu trang cá nhân. Dữ liệu kinh doanh gốc không thay
          đổi.
        </p>
      </div>

      <Dialog
        open={accessOpen}
        onOpenChange={setAccessOpen}
        eyebrow="PHẠM VI DỮ LIỆU"
        title={`Quyền truy cập của ${user.name}`}
        description={`Thông tin đã lưu được lọc theo không gian ${workspace.name}. Bạn luôn có thể mở trực tiếp nguồn gốc khi vai trò hiện tại có quyền xem màn hình đích.`}
        footer={
          <Button variant="secondary" onClick={() => setAccessOpen(false)}>
            Đóng
          </Button>
        }
      />
    </div>
  );
}
