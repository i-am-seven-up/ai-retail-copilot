import { useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  FileText,
  Link2,
  Search,
  Users,
} from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Dialog } from '../../components/Dialog';
import { PageHeader } from '../../components/PageHeader';
import { DEMO_SHORT_TIME } from '../../data/constants';
import {
  selectActiveUser,
  selectActiveWorkspace,
  selectIsShopeeDegraded,
} from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

interface HelpArticle {
  id: 'data' | 'sku' | 'shift' | 'account';
  categoryLabel: string;
  title: string;
  steps: { text: string; linkTo?: string }[];
  keywords: string;
}

const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'data',
    categoryLabel: 'Kết nối dữ liệu',
    title: 'Cách kết nối lại Shopee khi phiên hết hạn',
    keywords: 'ket noi du lieu shopee phien het han kiotviet dong bo suc khoe',
    steps: [
      {
        text: 'Mở Quản lý dữ liệu → Sức khỏe kết nối.',
        linkTo: '/settings/health',
      },
      { text: 'Bấm “Kết nối lại Shopee” và đăng nhập Shopee Seller.' },
      { text: 'Bấm “Đồng ý” để cấp quyền chỉ đọc.' },
      { text: 'Chờ bước Kiểm tra dữ liệu hoàn tất (khoảng 2–5 phút).' },
    ],
  },
  {
    id: 'sku',
    categoryLabel: 'Khớp mã hàng',
    title: 'Cách gộp mã SKU trùng giữa KiotViet và Shopee',
    keywords: 'khop ma hang gop sku kiotviet shopee thu cong hoan tac',
    steps: [
      {
        text: 'Mở Quản lý dữ liệu → Khớp mã hàng.',
        linkTo: '/sync/sku-mapper',
      },
      {
        text: 'Chọn các cặp có độ tin cậy Cao hoặc Cần xem để xem trước thay đổi.',
      },
      { text: 'Bấm “Xác nhận gộp”; nếu cần có thể bấm “Hoàn tác” ngay sau đó.' },
      {
        text: 'Với mã có độ tin cậy Thấp, bấm “Chọn thủ công” để chọn đúng biến thể.',
      },
    ],
  },
  {
    id: 'shift',
    categoryLabel: 'Báo cáo ca',
    title: 'Cách tổng hợp ca và nhận bàn giao ca trước',
    keywords: 'bao cao ca ban giao zalo lich su ca mai hoa',
    steps: [
      {
        text: 'Mở Ca làm việc để kiểm tra số đơn và doanh thu ca tự động từ KiotViet POS.',
        linkTo: '/shifts/current',
      },
      { text: 'Bấm “Gửi Báo cáo Ca đã xác thực lên Nhóm Zalo Quản lý”.' },
      {
        text: 'Vào Lịch sử ca để xem và bấm “Nhận bàn giao” nếu ca trước còn việc chưa kiểm.',
        linkTo: '/shifts/history',
      },
      { text: 'Mọi việc bàn giao vẫn giữ trạng thái chưa kiểm cho đến khi xác nhận thực tế.' },
    ],
  },
  {
    id: 'account',
    categoryLabel: 'Tài khoản và quyền',
    title: 'Cách đặt ngưỡng cảnh báo và mời thành viên cửa hàng',
    keywords: 'tai khoan quyen nguong canh bao sap het hang ton cham thanh vien moi',
    steps: [
      {
        text: 'Mở Cài đặt doanh nghiệp để chỉnh ngưỡng cảnh báo sắp hết hàng (tối thiểu 1 ngày bán).',
        linkTo: '/settings/business',
      },
      {
        text: 'Kiểm tra cột “Tác động của thay đổi” trước khi bấm “Lưu thay đổi”.',
      },
      {
        text: 'Vào Thành viên và quyền để gửi lời mời qua số điện thoại hoặc Zalo.',
        linkTo: '/settings/members',
      },
      {
        text: 'Quản lý cửa hàng chỉ xem được tồn kho và báo cáo ca, không thấy lãi lỗ hay giá vốn.',
      },
    ],
  },
];

function stripAccents(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function S38HelpPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const shopeeDegraded = selectIsShopeeDegraded(state);
  const pushToast = useDemo((s) => s.pushToast);

  const defaultArticleId: HelpArticle['id'] =
    user.id === 'lan' || user.id === 'tuan'
      ? 'account'
      : user.id === 'mai'
      ? 'shift'
      : 'data';

  const [selectedId, setSelectedId] = useState<HelpArticle['id']>(defaultArticleId);
  const [searchQuery, setSearchQuery] = useState('');
  const [helpfulVote, setHelpfulVote] = useState<'yes' | 'no' | null>(null);

  const [issueText, setIssueText] = useState(
    user.id === 'khanh'
      ? 'Đã thử kết nối lại 2 lần nhưng Shopee báo bảo trì…'
      : ''
  );
  const [includeScreen, setIncludeScreen] = useState(true);
  const [includeStatus, setIncludeStatus] = useState(true);
  const [includeScreenshot, setIncludeScreenshot] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(false);

  const normQuery = stripAccents(searchQuery.trim());
  const matchingArticles = normQuery
    ? HELP_ARTICLES.filter(
        (a) =>
          stripAccents(a.title).includes(normQuery) ||
          stripAccents(a.categoryLabel).includes(normQuery) ||
          a.keywords.includes(normQuery) ||
          a.steps.some((st) => stripAccents(st.text).includes(normQuery))
      )
    : HELP_ARTICLES;

  const activeArticle =
    matchingArticles.find((a) => a.id === selectedId) ??
    matchingArticles[0] ??
    HELP_ARTICLES[0];

  const originLabel =
    user.id === 'khanh' && shopeeDegraded
      ? 'Bạn đến từ: Sức khỏe kết nối · Shopee mất kết nối'
      : user.id === 'lan'
      ? `Bạn đến từ: ${workspace.name} · Cài đặt doanh nghiệp`
      : `Bạn đến từ: ${workspace.name} · ${user.roleLabel}`;

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else if (user.id === 'lan') {
      navigate('/settings/business');
    } else {
      navigate('/home');
    }
  };

  const handleSubmitTicket = () => {
    setSubmittedTicket(true);
    pushToast(
      `Đã gửi yêu cầu #HT-20261203-018 lúc ${DEMO_SHORT_TIME} · phản hồi trong 4 giờ làm việc`,
      'success'
    );
  };

  const CATEGORY_ICONS: Record<HelpArticle['id'], ComponentType<{ className?: string }>> = {
    data: Database,
    sku: Link2,
    shift: FileText,
    account: Users,
  };

  return (
    <div className="space-y-5">
      {/* Top Origin Banner */}
      <Card className="flex flex-wrap items-center justify-between gap-3 py-3 px-4">
        <button
          type="button"
          onClick={handleGoBack}
          className="inline-flex items-center gap-2 text-ui font-medium text-brand hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>{originLabel}</span>
        </button>

        <Button variant="secondary" size="sm" onClick={handleGoBack}>
          Quay lại công việc
        </Button>
      </Card>

      <PageHeader title="Trợ giúp" />

      {/* Search Bar */}
      <div className="relative">
        <Search className="h-5 w-5 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm hướng dẫn, ví dụ: kết nối lại Shopee"
          aria-label="Tìm hướng dẫn"
          className="h-12 w-full rounded-[10px] border border-border bg-surface pl-12 pr-4 text-body-lg text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
        />
      </div>

      {/* 4 Category Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {HELP_ARTICLES.map((article) => {
          const Icon = CATEGORY_ICONS[article.id];
          const active = activeArticle.id === article.id;
          return (
            <button
              key={article.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setSelectedId(article.id);
                setHelpfulVote(null);
              }}
              className={clsx(
                'rounded-[12px] border p-4 text-left transition-colors cursor-pointer space-y-2',
                active
                  ? 'border-brand bg-brand-faint'
                  : 'border-border bg-surface hover:border-brand/50'
              )}
            >
              <Icon className="h-5 w-5 text-brand" />
              <div className="text-h3 text-ink">{article.categoryLabel}</div>
            </button>
          );
        })}
      </div>

      {/* Two-Column Guide + Contact Support */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5 items-start">
        <Card className="space-y-4">
          <div className="space-y-1">
            <div className="text-label text-ink-muted uppercase tracking-wide">
              HƯỚNG DẪN CHO MÀN HÌNH NÀY
            </div>
            <h2 className="text-h2 text-ink">{activeArticle.title}</h2>
          </div>

          <ol className="space-y-3 list-none pl-0">
            {activeArticle.steps.map((step, index) => (
              <li key={step.text} className="flex items-start gap-3">
                <span className="text-h3 text-brand font-semibold num shrink-0 w-4">
                  {index + 1}
                </span>
                {step.linkTo &&
                (step.linkTo !== '/settings/health' || user.id === 'khanh') &&
                (step.linkTo !== '/sync/sku-mapper' || user.permissions.canManageData) &&
                (!step.linkTo.startsWith('/shifts') || user.permissions.canManageShifts) &&
                ((!step.linkTo.startsWith('/settings/members') &&
                  !step.linkTo.startsWith('/settings/business')) ||
                  user.permissions.canAdminWorkspace) ? (
                  <button
                    type="button"
                    onClick={() => navigate(step.linkTo!)}
                    className="text-left text-ui text-brand hover:underline cursor-pointer"
                  >
                    {step.text}
                  </button>
                ) : (
                  <span className="text-ui text-ink">{step.text}</span>
                )}
              </li>
            ))}
          </ol>

          <div className="pt-3 border-t border-border/60 flex flex-wrap items-center gap-3">
            <span className="text-label text-ink-muted font-normal">
              Bài viết này có hữu ích không?
            </span>
            <Button
              variant={helpfulVote === 'yes' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => {
                setHelpfulVote('yes');
                pushToast('Cảm ơn phản hồi của bạn', 'success');
              }}
            >
              Có
            </Button>
            <Button
              variant={helpfulVote === 'no' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => {
                setHelpfulVote('no');
                pushToast('Đã ghi nhận góp ý để cải thiện hướng dẫn', 'brand');
              }}
            >
              Không
            </Button>
          </div>
        </Card>

        {/* Contact Support Form */}
        <Card title="Liên hệ hỗ trợ" className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="support-issue"
              className="text-ui font-semibold text-ink block"
            >
              Mô tả vấn đề
            </label>
            <textarea
              id="support-issue"
              rows={3}
              value={issueText}
              onChange={(e) => setIssueText(e.target.value)}
              placeholder="Mô tả ngắn gọn vấn đề bạn đang gặp…"
              className="w-full rounded-[8px] border border-border bg-surface p-3 text-ui text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>

          <div className="space-y-2">
            <div className="text-ui font-semibold text-ink">
              Thông tin sẽ gửi kèm
            </div>

            <label className="flex items-start gap-2.5 text-ui text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={includeScreen}
                onChange={(e) => setIncludeScreen(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border accent-brand"
              />
              <span className="num">
                Tên màn hình và thời điểm lỗi (03/12 {DEMO_SHORT_TIME})
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-ui text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={includeStatus}
                onChange={(e) => setIncludeStatus(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border accent-brand"
              />
              <span>
                Trạng thái kết nối dữ liệu (không gồm dữ liệu đơn hàng)
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-ui text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={includeScreenshot}
                onChange={(e) => setIncludeScreenshot(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border accent-brand"
              />
              <span>Ảnh chụp màn hình</span>
            </label>

            <p className="text-label text-ink-muted font-normal">
              Số tiền, tên khách hàng và số điện thoại được ẩn tự động.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" onClick={() => setPreviewOpen(true)}>
              Xem trước nội dung gửi
            </Button>
            <Button variant="primary" onClick={handleSubmitTicket}>
              Gửi yêu cầu
            </Button>
          </div>

          {submittedTicket ? (
            <div className="rounded-[8px] border border-[#A7F3D0] bg-[#ECFDF5] p-3 flex items-start gap-2 text-label text-[#065F46] num">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Đã gửi yêu cầu #HT-20261203-018 lúc {DEMO_SHORT_TIME} · phản hồi
                trong 4 giờ làm việc.
              </span>
            </div>
          ) : (
            <p className="text-label text-ink-muted font-normal num">
              Sau khi gửi: “Đã gửi yêu cầu #HT-20261203-018 lúc {DEMO_SHORT_TIME}{' '}
              · phản hồi trong 4 giờ làm việc”.
            </p>
          )}
        </Card>
      </div>

      {/* Preview Support Payload Modal */}
      <Dialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        eyebrow="XEM TRƯỚC NỘI DUNG HỖ TRỢ"
        title="Dữ liệu sẽ gửi cho bộ phận kỹ thuật"
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPreviewOpen(false)}>
              Đóng
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setPreviewOpen(false);
                handleSubmitTicket();
              }}
            >
              Xác nhận gửi
            </Button>
          </>
        }
      >
        <div className="rounded-[10px] bg-subtle/70 border border-border p-3.5 space-y-2 text-ui text-ink">
          <div>
            <strong>Không gian làm việc:</strong> {workspace.name} (
            {user.roleLabel})
          </div>
          <div>
            <strong>Mô tả:</strong>{' '}
            {issueText.trim() || '(Chưa nhập mô tả chi tiết)'}
          </div>
          <div>
            <strong>Đính kèm:</strong>{' '}
            {[
              includeScreen && `Thời điểm 03/12 ${DEMO_SHORT_TIME}`,
              includeStatus && 'Trạng thái kết nối',
              includeScreenshot && 'Ảnh chụp màn hình',
            ]
              .filter(Boolean)
              .join(' · ') || 'Không đính kèm'}
          </div>
          <div className="text-label text-ink-muted font-normal">
            Dữ liệu doanh thu, giá vốn, tên khách hàng và số điện thoại đã được
            ẩn tự động.
          </div>
        </div>
      </Dialog>
    </div>
  );
}
