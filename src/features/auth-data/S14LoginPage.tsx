import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  AlertTriangle,
  HelpCircle,
  Info,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../components/Button';
import { ZaloIcon } from '../../components/ZaloIcon';
import { selectActiveUser, selectActiveWorkspace } from '../../data/selectors';
import { useDemo } from '../../store/useDemo';

const DEFAULT_OTP = ['4', '8', '1', '2', '0', '7'];

export function S14LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const state = useDemo();
  const activeUser = selectActiveUser(state);
  const activeWorkspace = selectActiveWorkspace(state);
  const loginWithRole = useDemo((s) => s.loginWithRole);
  const acceptInvitationViaZalo = useDemo((s) => s.acceptInvitationViaZalo);
  const reauthenticate = useDemo((s) => s.reauthenticate);
  const pushToast = useDemo((s) => s.pushToast);

  const paramMode = searchParams.get('mode');
  const inviteId = searchParams.get('invite');
  const invitation = inviteId
    ? state.invitations.find((inv) => inv.id === inviteId)
    : undefined;
  const linkedRevoked = invitation
    ? state.members.some(
        (m) => m.inviteId === invitation.id && m.status === 'revoked'
      )
    : false;
  const hasValidInvite = Boolean(
    invitation && invitation.status === 'valid' && !linkedRevoked
  );
  const isReauth =
    !inviteId && (paramMode === 'reauth' || state.authStage === 'expired');
  const initialView: 'login' | 'picker' =
    paramMode === 'wrong-account' || paramMode === 'picker'
      ? 'picker'
      : 'login';

  const [viewMode, setViewMode] = useState<'login' | 'picker'>(initialView);
  const [phone, setPhone] = useState(
    isReauth
      ? activeUser.maskedPhone
      : invitation?.recipientPhone ??
          (invitation?.id === 'inv-binh-an' ? '0912 ••• 455' : '0903 ••• 218')
  );
  const [otp, setOtp] = useState<string[]>(DEFAULT_OTP);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState('00:42');

  const handleOtpChange = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (digits.length > 1) {
      const next = [...otp];
      for (let i = 0; i < 6; i += 1) {
        next[i] = digits[i] ?? '';
      }
      setOtp(next);
      setOtpError(null);
      return;
    }
    const next = [...otp];
    next[index] = digits.slice(-1);
    setOtp(next);
    setOtpError(null);
  };

  const handleResend = () => {
    setResendTimer('00:59');
    pushToast('Đã gửi lại mã xác thực tới số điện thoại của bạn', 'brand');
  };

  const handleZaloLogin = () => {
    if (inviteId) {
      const ok = acceptInvitationViaZalo(inviteId);
      navigate(ok ? '/home' : `/invite/${encodeURIComponent(inviteId)}`);
      return;
    }
    if (isReauth) {
      reauthenticate();
      navigate(state.returnToPath ?? '/account/preferences');
      return;
    }
    loginWithRole('tuan');
    navigate('/home');
  };

  const handleConfirmOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('').trim();
    if (code.length < 6) {
      setOtpError('Vui lòng nhập đủ 6 chữ số xác thực');
      return;
    }
    if (inviteId) {
      const ok = acceptInvitationViaZalo(inviteId);
      navigate(ok ? '/home' : `/invite/${encodeURIComponent(inviteId)}`);
      return;
    }
    if (isReauth) {
      reauthenticate();
      navigate(state.returnToPath ?? '/account/preferences');
      return;
    }
    navigate('/onboarding/workspace');
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center px-4 py-10">
      {/* Brand header */}
      <div className="flex items-center gap-2.5 mb-7">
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

      {/* Main Card */}
      <div className="w-full max-w-[460px] rounded-[12px] border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-h1 text-ink">Đăng nhập</h1>

        {viewMode === 'picker' ? (
          <div className="mt-5 space-y-5">
            <div className="rounded-[8px] border border-warn/40 bg-warn-bg p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-warn-ink shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-h3 text-warn-ink">Sai tài khoản</div>
                <p className="text-ui text-warn-ink">
                  {paramMode === 'wrong-account'
                    ? `Bạn đang đăng nhập là ${activeUser.name} (${activeUser.maskedPhone}). Liên kết này dành cho tài khoản khác. Chưa có dữ liệu cửa hàng nào được mở.`
                    : 'Bạn đang đăng nhập là Mai (0912 ••• 455). Liên kết này dành cho tài khoản khác. Chưa có dữ liệu cửa hàng nào được mở.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                onClick={() => {
                  loginWithRole('mai');
                  navigate('/home');
                }}
              >
                Tiếp tục là Mai
              </Button>
              <Button
                variant="primary"
                onClick={() => setViewMode('login')}
              >
                Chuyển tài khoản
              </Button>
            </div>

            <p className="text-[12px] leading-4 text-ink-muted">
              Chuyển tài khoản sẽ đăng xuất{' '}
              {paramMode === 'wrong-account' ? activeUser.name : 'Mai'} trên thiết bị này.
            </p>

            {paramMode === 'wrong-account' && (
              <button
                type="button"
                onClick={() => navigate(`/invite/${inviteId ?? 'inv-binh-an'}`)}
                className="text-ui font-medium text-brand hover:underline cursor-pointer"
              >
                Không phải bạn? Dùng tài khoản khác
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleConfirmOtp} className="mt-1.5 space-y-5">
            <p className="text-ui text-ink-muted">
              {isReauth
                ? `Tiếp tục tới: ${
                    state.returnToPath === '/account/preferences' ||
                    activeUser.id === 'mai'
                      ? 'Hồ sơ và tùy chọn · Mẹ & Bé Bình An'
                      : `${activeWorkspace.name}`
                  }`
                : hasValidInvite && invitation
                  ? `Tiếp tục tới: ${invitation.workspaceName} · ${invitation.roleLabel}`
                  : 'Tiếp tục tới: Hôm nay · Tuấn Fashion'}
            </p>

            {isReauth && (
              <div className="rounded-[8px] border border-brand/25 bg-brand-faint p-4 flex items-start gap-3">
                <Info className="h-5 w-5 text-brand shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-h3 text-brand">
                    Phiên làm việc đã hết hạn
                  </div>
                  <p className="text-ui text-ink">
                    Để bảo vệ dữ liệu, bạn cần đăng nhập lại. Chúng tôi sẽ mở lại đúng trang bạn đang xem.
                  </p>
                </div>
              </div>
            )}

            <div>
              <Button
                type="button"
                variant="primary"
                iconLeft={<ZaloIcon size={18} />}
                onClick={handleZaloLogin}
              >
                Tiếp tục với Zalo
              </Button>
            </div>

            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-border" />
              <span className="px-3 text-[12px] text-ink-muted">hoặc</span>
              <div className="flex-1 border-t border-border" />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="login-phone"
                className="block text-ui font-medium text-ink"
              >
                Số điện thoại
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <MessageCircle className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-phone"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 pl-9 pr-3 rounded-[8px] border border-border bg-surface text-ui text-ink num focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleResend}
                >
                  Gửi lại mã
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-ui font-medium text-ink">
                Mã xác thực
              </span>
              <div className="grid grid-cols-6 gap-2">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    aria-label={`Số xác thực thứ ${idx + 1}`}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    className="h-12 w-full rounded-[8px] border border-border bg-surface text-center text-[18px] font-semibold text-ink num focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
                  />
                ))}
              </div>
              {otpError && (
                <p role="alert" className="text-label text-danger">
                  {otpError}
                </p>
              )}
              <p className="text-[12px] leading-4 text-ink-muted num">
                Đã gửi tới {phone} · Gửi lại sau {resendTimer} · Có thể dán cả 6 số
              </p>
            </div>

            <div>
              <Button type="submit" variant="primary">
                Xác nhận và đăng nhập
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => setViewMode('picker')}
                className="text-ui font-medium text-brand hover:underline cursor-pointer"
              >
                Không phải bạn? Dùng tài khoản khác
              </button>
              <button
                type="button"
                onClick={() => navigate('/help')}
                className="inline-flex items-center gap-1.5 text-ui font-medium text-brand hover:underline cursor-pointer"
              >
                <HelpCircle className="h-4 w-4" />
                <span>Cần trợ giúp?</span>
              </button>
            </div>
          </form>
        )}
      </div>

      <p className="mt-6 text-[12px] leading-4 text-ink-muted text-center max-w-[460px]">
        Chúng tôi không bao giờ yêu cầu mật khẩu chung hay đọc mã qua điện thoại.
      </p>
    </div>
  );
}
