import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Sparkles } from 'lucide-react';
import { Button } from '../../components/Button';
import { FormField } from '../../components/FormField';
import { useDemo } from '../../store/useDemo';

export function S15CreateWorkspacePage() {
  const navigate = useNavigate();
  const createOnboardingWorkspace = useDemo(
    (s) => s.createOnboardingWorkspace
  );
  const openOverlay = useDemo((s) => s.openOverlay);

  const [businessName, setBusinessName] = useState('Tuấn Fashion');
  const [industry, setIndustry] = useState('Thời trang');
  const [branchName, setBranchName] = useState('CH Quận 1');
  const [address, setAddress] = useState('123 Lê Lợi, P. Bến Thành, Q.1, TP.HCM');
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) {
      setError('Vui lòng nhập tên doanh nghiệp');
      return;
    }
    if (!branchName.trim()) {
      setError('Vui lòng nhập tên cửa hàng đầu tiên');
      return;
    }
    setError(null);

    const outcome = createOnboardingWorkspace(businessName);
    if (outcome === 'duplicate') {
      openOverlay({ type: 'info-modal', preset: 'duplicate-workspace' });
      return;
    }

    setCreating(true);
    timerRef.current = window.setTimeout(() => {
      navigate('/onboarding/sources');
    }, 300);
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

      <div className="w-full max-w-[540px] rounded-[12px] border border-border bg-surface p-8 shadow-sm space-y-6">
        {/* Stepper */}
        <div className="flex flex-wrap items-center gap-3 text-[12px] leading-4">
          <div className="inline-flex items-center gap-1.5 font-semibold text-brand">
            <span className="h-5 w-5 rounded-full bg-brand text-white inline-flex items-center justify-center text-[11px] font-bold">
              1
            </span>
            <span>Tạo không gian</span>
          </div>
          <div className="h-px w-6 bg-border" />
          <div className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="h-5 w-5 rounded-full bg-subtle text-ink-muted inline-flex items-center justify-center text-[11px] font-semibold">
              2
            </span>
            <span>Kết nối dữ liệu</span>
          </div>
          <div className="h-px w-6 bg-border" />
          <div className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="h-5 w-5 rounded-full bg-subtle text-ink-muted inline-flex items-center justify-center text-[11px] font-semibold">
              3
            </span>
            <span>Nhận kết quả đầu tiên</span>
          </div>
        </div>

        <div>
          <h1 className="text-h1 text-ink">Tạo không gian làm việc</h1>
          <p className="text-ui text-ink-muted mt-1">
            Mất khoảng 1 phút. Bạn có thể đổi tên sau trong Cài đặt.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-3">
            <div className="text-label text-ink-muted uppercase tracking-wide">
              DOANH NGHIỆP
            </div>
            <FormField
              label="Tên doanh nghiệp"
              htmlFor="ws-business-name"
              required
              error={error ?? undefined}
            >
              <input
                id="ws-business-name"
                type="text"
                value={businessName}
                onChange={(e) => {
                  setBusinessName(e.target.value);
                  setError(null);
                }}
                disabled={creating}
                className="w-full h-11 px-3 rounded-[8px] border border-border bg-surface text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </FormField>

            <FormField label="Ngành hàng" htmlFor="ws-industry">
              <input
                id="ws-industry"
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                disabled={creating}
                className="w-full h-11 px-3 rounded-[8px] border border-border bg-surface text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </FormField>
          </div>

          <div className="space-y-3 pt-1">
            <div className="text-label text-ink-muted uppercase tracking-wide">
              CỬA HÀNG ĐẦU TIÊN
            </div>
            <FormField
              label="Tên cửa hàng"
              htmlFor="ws-branch-name"
              required
            >
              <input
                id="ws-branch-name"
                type="text"
                value={branchName}
                onChange={(e) => {
                  setBranchName(e.target.value);
                  setError(null);
                }}
                disabled={creating}
                className="w-full h-11 px-3 rounded-[8px] border border-border bg-surface text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </FormField>

            <FormField label="Địa chỉ" htmlFor="ws-branch-address">
              <input
                id="ws-branch-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                disabled={creating}
                className="w-full h-11 px-3 rounded-[8px] border border-border bg-surface text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </FormField>
          </div>

          <div className="rounded-[8px] bg-subtle p-4 space-y-1">
            <div className="text-h3 text-ink">Sẽ tạo</div>
            <p className="text-ui text-ink-muted">
              1 không gian · 1 cửa hàng · Bạn là Chủ sở hữu
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/login')}
            >
              Quay lại
            </Button>
            <Button type="submit" variant="primary" loading={creating}>
              {creating ? 'Đang tạo…' : 'Tạo không gian'}
            </Button>
          </div>

          {creating && (
            <p className="text-[12px] text-brand font-medium">
              Đang tạo không gian… nút đã khóa để tránh tạo trùng.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
