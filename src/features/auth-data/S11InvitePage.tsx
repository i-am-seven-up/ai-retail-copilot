import { useNavigate, useParams } from 'react-router';
import {
  AlertTriangle,
  Check,
  MinusCircle,
  ShieldCheck,
  Sparkles,
  Store,
} from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { ZaloIcon } from '../../components/ZaloIcon';
import { useDemo } from '../../store/useDemo';

export function S11InvitePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const invitations = useDemo((s) => s.invitations);
  const members = useDemo((s) => s.members);
  const acceptInvitationViaZalo = useDemo((s) => s.acceptInvitationViaZalo);
  const openOverlay = useDemo((s) => s.openOverlay);
  const pushToast = useDemo((s) => s.pushToast);

  const invitation = invitations.find((inv) => inv.id === id);
  const linkedRevoked = invitation
    ? members.some(
        (m) => m.inviteId === invitation.id && m.status === 'revoked'
      )
    : false;
  const effectiveStatus = linkedRevoked ? 'revoked' : invitation?.status;
  const isExpiredOrRevoked = !invitation || effectiveStatus !== 'valid';

  const handleJoinZalo = (targetRoute: '/home' | '/shifts/current') => {
    if (!invitation || effectiveStatus !== 'valid') return;
    const ok = acceptInvitationViaZalo(invitation.id);
    if (ok) {
      navigate(targetRoute);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center px-4 py-10">
      {/* Brand header */}
      <div className="flex items-center gap-2.5 mb-8">
        <Sparkles className="h-6 w-6 text-sidebar shrink-0" />
        <div>
          <div className="text-[18px] leading-6 font-bold text-sidebar">
            AI Retail Copilot
          </div>
          <div className="text-[12px] leading-4 text-ink-muted">
            Nền tảng Dữ liệu Bán lẻ
          </div>
        </div>
      </div>

      {isExpiredOrRevoked ? (
        <div className="w-full max-w-[540px] rounded-[12px] border border-border bg-surface p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-2">
            <Badge
              tone={effectiveStatus === 'revoked' ? 'danger' : 'warning'}
              icon={<AlertTriangle className="h-3.5 w-3.5" />}
            >
              {!invitation
                ? 'Lời mời không hợp lệ'
                : effectiveStatus === 'revoked'
                  ? 'Lời mời đã bị thu hồi'
                  : 'Lời mời đã hết hạn'}
            </Badge>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-h1 text-ink">
              {invitation?.workspaceName ?? 'Lời mời không tồn tại'}
            </h1>
            <p className="text-ui text-ink-muted">
              {!invitation
                ? 'Liên kết lời mời không tồn tại hoặc đã bị gỡ bỏ. Chưa có quyền truy cập nào được cấp.'
                : effectiveStatus === 'revoked'
                  ? `Lời mời vào ${invitation.workspaceName} (${invitation.branchLabel}) đã bị quản trị viên thu hồi. Chưa có quyền truy cập nào được cấp.`
                  : `Lời mời vào ${invitation.workspaceName} đã hết hạn ngày ${invitation.expiresAt}. Bạn cần lời mời mới từ quản trị viên.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant="primary"
              onClick={() => {
                if (
                  invitation &&
                  (invitation.id === 'expired' || invitation.id === 'revoked')
                ) {
                  openOverlay({
                    type: 'info-modal',
                    preset: 'request-invite-annhien',
                  });
                } else {
                  pushToast(
                    'Đã ghi nhận yêu cầu gửi lại lời mời tới quản trị viên (mô phỏng)',
                    'brand'
                  );
                }
              }}
            >
              Yêu cầu lời mời mới
            </Button>
            <Button variant="secondary" onClick={() => navigate('/login')}>
              Về đăng nhập
            </Button>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-[960px] grid grid-cols-1 md:grid-cols-[1.45fr_1fr] gap-6 items-start">
          {/* Left invitation card */}
          <div className="rounded-[12px] border border-border bg-surface p-8 shadow-sm space-y-5">
            <div className="space-y-2">
              <div className="text-label text-brand uppercase tracking-wide">
                LỜI MỜI THAM GIA
              </div>
              <h1 className="text-h1 text-ink">
                {invitation.inviterName} mời{' '}
                {invitation.recipientName ?? 'bạn'} vào{' '}
                {invitation.workspaceName}
              </h1>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="inline-flex items-center gap-1.5 text-ui text-ink-muted">
                  <Store className="h-4 w-4 text-ink-muted" />
                  <span>Cửa hàng: {invitation.branchLabel}</span>
                </span>
                <Badge
                  tone="brand"
                  icon={<ShieldCheck className="h-3.5 w-3.5" />}
                >
                  {invitation.roleLabel}
                </Badge>
                {invitation.recipientPhone && (
                  <span className="text-ui text-ink-muted num">
                    Người nhận: {invitation.recipientPhone}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-h3 text-ink">Bạn sẽ làm được</div>
              <ul className="space-y-1.5 text-ui text-ink">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-brand shrink-0" />
                  <span>Tạo và gửi báo cáo ca</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-brand shrink-0" />
                  <span>Xem hàng sắp hết, sắp hết hạn</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-brand shrink-0" />
                  <span>Nhận việc được giao</span>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="text-h3 text-ink">Bạn sẽ không thấy</div>
              <ul className="space-y-1.5 text-ui text-ink-muted">
                <li className="flex items-center gap-2">
                  <MinusCircle className="h-4 w-4 text-ink-muted shrink-0" />
                  <span>Lãi lỗ và giá vốn của cửa hàng</span>
                </li>
                <li className="flex items-center gap-2">
                  <MinusCircle className="h-4 w-4 text-ink-muted shrink-0" />
                  <span>Dữ liệu cửa hàng khác</span>
                </li>
              </ul>
            </div>

            <p className="text-[12px] leading-4 text-ink-muted num">
              Hiệu lực đến {invitation.expiresAt} · gửi bởi{' '}
              {invitation.inviterName} ({invitation.inviterPhone})
            </p>

            <div className="space-y-3 pt-1">
              <div>
                <Button
                  variant="primary"
                  iconLeft={<ZaloIcon size={18} />}
                  onClick={() => handleJoinZalo('/home')}
                >
                  Vào bằng Zalo
                </Button>
              </div>
              <div>
                <Button
                  variant="secondary"
                  onClick={() =>
                    navigate(`/login?invite=${encodeURIComponent(invitation.id)}`)
                  }
                >
                  Nhận mã qua số điện thoại
                </Button>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/login?mode=wrong-account&invite=${encodeURIComponent(invitation.id)}`
                    )
                  }
                  className="text-ui font-medium text-brand hover:underline cursor-pointer"
                >
                  Không phải bạn? Dùng tài khoản khác
                </button>
              </div>
            </div>
          </div>

          {/* Right preview column */}
          <div className="space-y-3">
            <div className="text-label text-ink-muted uppercase tracking-wide">
              SAU KHI VÀO
            </div>
            <div className="rounded-[12px] border border-border bg-surface p-6 shadow-sm space-y-3">
              {invitation.workspaceId === 'ws-binh-an' ? (
                <>
                  <div className="text-h3 text-ink num">
                    Ca 1 hôm nay · 06:00–14:00
                  </div>
                  <div className="text-kpi text-ink num">••• ₫</div>
                  <p className="text-ui text-ink-muted">
                    Số liệu ca chỉ mở sau xác minh
                  </p>
                  <Button
                    variant="accent"
                    onClick={() => handleJoinZalo('/shifts/current')}
                  >
                    Tổng hợp Ca 1 (1 chạm)
                  </Button>
                </>
              ) : (
                <>
                  <div className="text-h3 text-ink">
                    {invitation.workspaceName}
                  </div>
                  <div className="text-ui text-ink-muted">
                    {invitation.branchLabel} · {invitation.roleLabel}
                  </div>
                  <Button
                    variant="accent"
                    onClick={() => handleJoinZalo('/home')}
                  >
                    Mở không gian làm việc
                  </Button>
                </>
              )}
            </div>
            <p className="text-ui text-ink-muted">
              Vai trò và cửa hàng đã có sẵn trong lời mời — không cần cài đặt.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
